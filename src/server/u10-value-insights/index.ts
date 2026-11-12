// U23 ValueInsights (C40, C44; functional-spec.md W1-W2; BR211-BR217). The unit's door: the
// only surface routes.ts uses. It owns the assembly, nothing else:
//   1. read the snapshot id and the data mode;
//   2. read the current mode's baseline (one section read - the NFR1.235 exception); an
//      unknown intent key is 404 before any door is read (BR217.5);
//   3. await the U4 view and build the cache key `snapshotId | mappingVersion | baseline
//      updatedAt | data mode | hero week` (the week for the organization scope, the intent key
//      for an intent scope - BR217.1, review R-01); a hit answers without computing anything;
//   4. call each earlier unit's door exactly ONCE - U4 view, U8 coreMetrics, U5 summary, U3
//      listIntents, U9 list - and compare every answer against the id; a mismatch starts over,
//      five times, then 409 (BR217.2);
//   5. no await after that comparison: the pure files (leverage, scale, lead, assurance,
//      savings) run synchronously over the values in hand;
//   6. keep the result in its slot (one organization slot + an LRU of 20 intent slots).
// Record folders are never read and the snapshot is never read again (NFR1.235). Only numbers,
// enum values and ISO instants travel (BR217.3).
import {
  toStatusGroup,
  type DecisionEvent,
  type FrGauge,
  type NfrGauge,
  type ValueInsightsData,
} from '../../shared/contracts/index.ts';
import { HttpError } from '../http/errors.ts';
import {
  lookupKey,
  RETRY,
  withStableSnapshot,
  type Snapshot,
  type SnapshotStore,
} from '../snapshot/index.ts';
import { isHumanDecision } from '../u4-decisions-time/index.ts';
import type { CoreMetricsDoor, CoreMetricWindow } from '../u8-reports-analytics/index.ts';
import { assuranceOf } from './assurance.ts';
import { baselineData, BaselineStore, type StoredBaseline } from './baseline-store.ts';
import { leadOf, type Fraction } from './lead.ts';
import { leverageOf, type WindowHours } from './leverage.ts';
import { savingsOf, type SavingsScope } from './savings.ts';
import { scaleOf, sumTrace, type ScaleTrace } from './scale.ts';

/** NFR1.240: intent-scope slots kept at most (the least recently used drops first). */
export const INTENT_SLOT_LIMIT = 20;

/** The pino methods this unit uses. */
export interface InsightsLogger {
  debug(obj: object, msg: string): void;
  warn(obj: object, msg: string): void;
}

/** The stage-run fields this unit reads (U4 C5 StageRun has this shape). */
export interface InsightsRun {
  readonly intentKey: string;
  readonly unit: string | null;
  readonly outcome: string;
}

/** The per-intent sums this unit reads (U4 IntentAggregate has this shape). */
export interface InsightsAggregate {
  readonly elapsedHours: number;
  readonly waitHours: number;
  readonly humanDecisions: number;
  readonly participants: ReadonlySet<string>;
}

/** The part of U4's DecisionIndex this unit uses (C44; IndexSlot has this shape). */
export interface InsightsDecisionsDoor {
  view(): Promise<{
    readonly snapshotId: string;
    /** U3's mapping version the slot was built with (a cache key component, BR217.1). */
    readonly mappingVersion: number;
    hasIntent(intentKey: string): boolean;
    aggregate(intentKey: string): InsightsAggregate | null;
    full(): { readonly aggregates: ReadonlyMap<string, InsightsAggregate> };
    scopeRuns(intentKeys?: Iterable<string>): readonly InsightsRun[];
    scopeEvents(intentKeys?: Iterable<string>): readonly DecisionEvent[];
  }>;
}

/** The part of U5's CostLedger this unit uses (C44; the cents of a scope and its caveats). */
export interface InsightsCostDoor {
  summary(query: {
    readonly level: 'org' | 'intent';
    readonly key?: string;
    readonly from?: string;
    readonly to?: string;
  }): Promise<{
    readonly summary: {
      readonly totalCents: number;
      readonly hasCostEver: boolean;
      readonly hasUnpriced: boolean;
      readonly excludedIntentCount: number;
    };
    readonly view: { readonly snapshot: { readonly snapshotId: string } };
  } | null>;
}

/** The part of U3's C11 door this unit uses (C44; the intent statuses of this snapshot). */
export interface InsightsDirectoryDoor {
  listIntents(): Promise<readonly { readonly intentKey: string; readonly status: string }[]>;
}

/** The part of U9's TraceIndex this unit uses (C44; its existing list summary - BR215.4). */
export interface InsightsTraceDoor {
  list(): Promise<{
    readonly rows: readonly {
      readonly intentKey: string;
      readonly hasTrace: boolean;
      readonly topFr?: FrGauge;
      readonly subFr?: FrGauge;
      readonly nfrMet?: NfrGauge;
    }[];
    readonly snapshot: { readonly snapshotId: string };
  }>;
}

export interface ValueInsightsOptions {
  readonly store: SnapshotStore;
  readonly decisions: InsightsDecisionsDoor;
  readonly cost: InsightsCostDoor;
  readonly directory: InsightsDirectoryDoor;
  readonly core: CoreMetricsDoor;
  readonly trace: InsightsTraceDoor;
  readonly baseline: BaselineStore;
  readonly logger?: InsightsLogger;
  /** The clock (tests); default Date.now. */
  readonly now?: () => number;
}

export interface InsightsAnswer {
  readonly data: ValueInsightsData;
  readonly snapshot: Snapshot;
  readonly cached: boolean;
  /** Milliseconds of the synchronous computation (after the last await). */
  readonly computeMs: number;
  readonly intents: number;
}

/** The 409 after five snapshot mismatches (BR217.2, NFR6.233). */
export class InsightsRetryError extends HttpError {
  constructor() {
    super(409, 'READ_IN_PROGRESS');
  }
}

/** The 404 of an intent key this snapshot does not carry (BR217.5, NFR6.236). */
export class InsightsNotFoundError extends HttpError {
  constructor() {
    super(404, 'NOT_FOUND');
  }
}

/**
 * BR217.1 (review R-01): the slot key. Every input that can change an answer without a new
 * snapshot is a component - the U3 mapping version (re-links people), the baseline's
 * updatedAt (the saving), the data mode, and for the organization scope the hero's current
 * week (the 8-week window moves at a week boundary, as the hero cache key's week does).
 */
export function cacheKeyOf(parts: {
  readonly snapshotId: string;
  readonly mappingVersion: number;
  readonly baselineUpdatedAt: string;
  readonly dataMode: string;
  readonly week: string;
  readonly intentKey: string | null;
}): string {
  const scope = parts.intentKey === null ? `org|${parts.week}` : `intent|${parts.intentKey}`;
  return [
    parts.snapshotId,
    parts.mappingVersion,
    parts.baselineUpdatedAt,
    parts.dataMode,
    scope,
  ].join('|');
}

/** A U9 list row that carries gauges (a row without trace records carries none). */
const traceOf = (row: {
  readonly hasTrace: boolean;
  readonly topFr?: FrGauge;
  readonly subFr?: FrGauge;
  readonly nfrMet?: NfrGauge;
}): ScaleTrace | null => {
  if (!row.hasTrace || !row.topFr || !row.subFr || !row.nfrMet) return null;
  return {
    topFr: { met: row.topFr.numerator, total: row.topFr.denominator },
    subFr: { met: row.subFr.numerator, total: row.subFr.denominator },
    nfrMet: row.nfrMet.numerator,
  };
};

/**
 * BR212.1: a unit counts as completed when it has at least one recorded stage run and every
 * one of them was approved - nothing of that unit is still running, revising or waiting. One
 * pass over the runs (NFR1.239).
 */
export function completedUnitsOf(runs: readonly InsightsRun[]): number {
  const done = new Map<string, boolean>();
  for (const run of runs) {
    if (run.unit === null || run.unit === '') continue;
    const key = `${run.intentKey}@${run.unit}`;
    done.set(key, (done.get(key) ?? true) && run.outcome === 'approved');
  }
  let count = 0;
  for (const finished of done.values()) if (finished) count += 1;
  return count;
}

/**
 * BR215.1, BR214.3: the decision trace rate of a scope, with the hero's own predicate for a
 * human decision and the hero's own numerator condition (a person is linked). Used for an
 * intent scope, where the hero has no number of its own; the organization scope reads the
 * hero's 8-week counts instead. One pass (NFR1.239).
 */
export function traceRateOf(events: readonly DecisionEvent[]): Fraction {
  let human = 0;
  let traced = 0;
  for (const e of events) {
    if (!isHumanDecision(e)) continue;
    human += 1;
    if (e.personId !== null && e.personId !== '') traced += 1;
  }
  return { numerator: traced, denominator: human };
}

/** BR214.2: the human people active in a scope (U4 counts a personKey once per intent set). */
function peopleOf(aggregates: Iterable<InsightsAggregate>): number {
  const people = new Set<string>();
  for (const a of aggregates) for (const p of a.participants) people.add(p);
  return people.size;
}

const hours = (window: CoreMetricWindow): WindowHours => ({
  humanHours: window.humanHours,
  totalHours: window.totalHours,
});

const traceFraction = (window: CoreMetricWindow): Fraction => ({
  numerator: window.traced,
  denominator: window.human,
});

/** The FR link gauge of a scope as the requirement-chain rate (BR215.4). */
const chainLinkOf = (trace: ScaleTrace | null): Fraction | null =>
  trace === null ? null : { numerator: trace.topFr.met, denominator: trace.topFr.total };

const NO_COST = { cents: 0, hasCostEver: false, incomplete: false } as const;

type CostFacts = {
  readonly cents: number;
  readonly hasCostEver: boolean;
  readonly incomplete: boolean;
};

/** The saved baseline as the saving calculation wants it, or null while it is unset. */
const storedOf = (data: Awaited<ReturnType<BaselineStore['get']>>): StoredBaseline | null =>
  data.set &&
  data.hourlyRate !== undefined &&
  data.currency !== undefined &&
  data.hoursPerTopFr !== undefined &&
  data.updatedAt !== undefined
    ? {
        hourlyRate: data.hourlyRate,
        currency: data.currency,
        hoursPerTopFr: data.hoursPerTopFr,
        updatedAt: data.updatedAt,
      }
    : null;

/** What one computation has in hand after the consistency comparison. */
interface ComputeInput {
  readonly intentKey: string | null;
  readonly baseline: StoredBaseline | null;
  readonly leverage: { readonly current: WindowHours; readonly previous: WindowHours | null };
  readonly completedIntents: number;
  readonly completedUnits: number;
  readonly trace: ScaleTrace | null;
  readonly people: number | null;
  readonly cost: CostFacts;
  readonly decisions: { readonly count: number; readonly traceRate: Fraction | null };
  readonly events: readonly DecisionEvent[];
  readonly humanHoursCumulative: number;
}

/** W1 step 4-5: the four bundles and the saving, from the values in hand. Synchronous. */
function computeData(input: ComputeInput): ValueInsightsData {
  const scope: SavingsScope = input.intentKey === null ? 'cumulative' : 'intent';
  return {
    leverage: leverageOf(input.leverage),
    scale: scaleOf({
      completedIntents: input.completedIntents,
      completedUnits: input.completedUnits,
      trace: input.trace,
      // U29 (C45) is not adopted, so no snapshot carries test figures; scale leaves the piece
      // out (BR212.3) and the field never appears in the answer.
      testMetrics: null,
    }),
    lead: leadOf({
      people: input.people,
      completedIntents: input.completedIntents,
      involvement: input.leverage.current,
      cost: input.cost,
      decisions: input.decisions,
    }),
    assurance: assuranceOf({
      decisionTrace: input.decisions.traceRate,
      events: input.events,
      chainLink: chainLinkOf(input.trace),
    }),
    savings: savingsOf({
      baseline: input.baseline,
      topFrMet: input.trace?.topFr.met ?? 0,
      humanHours: input.humanHoursCumulative,
      scope,
    }),
  };
}

export class ValueInsights {
  private readonly options: ValueInsightsOptions;
  /** The organization-scope slot (NFR1.240: one). */
  private orgSlot: { readonly key: string; readonly data: ValueInsightsData } | null = null;
  /** Intent-scope slots by cache key; Map insertion order drops the oldest (LRU 20). */
  private intentSlots = new Map<string, ValueInsightsData>();
  /** How many full computations ran (cache tests). */
  builds = 0;

  constructor(options: ValueInsightsOptions) {
    this.options = options;
  }

  /** Slots held now: the organization slot plus the intent slots (memory tests). */
  get slotCount(): number {
    return (this.orgSlot === null ? 0 : 1) + this.intentSlots.size;
  }

  private now(): number {
    return this.options.now?.() ?? Date.now();
  }

  private hit(intentKey: string | null, key: string): ValueInsightsData | null {
    if (intentKey === null) return this.orgSlot?.key === key ? this.orgSlot.data : null;
    const found = this.intentSlots.get(key);
    if (found === undefined) return null;
    // Touch it: the most recently used slot goes last, so the oldest drops first.
    this.intentSlots.delete(key);
    this.intentSlots.set(key, found);
    return found;
  }

  private remember(intentKey: string | null, key: string, data: ValueInsightsData): void {
    this.builds += 1;
    if (intentKey === null) {
      this.orgSlot = { key, data };
      return;
    }
    this.intentSlots.delete(key);
    this.intentSlots.set(key, data);
    while (this.intentSlots.size > INTENT_SLOT_LIMIT) {
      this.intentSlots.delete(this.intentSlots.keys().next().value as string);
    }
  }

  /** Empties every slot (tests). */
  clearSlots(): void {
    this.orgSlot = null;
    this.intentSlots = new Map();
  }

  /** C41 GET and PUT read the baseline of the snapshot's data mode through this unit. */
  get baseline(): BaselineStore {
    return this.options.baseline;
  }

  /** The data mode every baseline call of a request uses (the snapshot's). */
  get dataMode(): Snapshot['dataMode'] {
    return this.options.store.get().dataMode;
  }

  /** The current snapshot, for the answer envelope's meta (NFR6.238). */
  get snapshot(): Snapshot {
    return this.options.store.get();
  }

  /**
   * C40 GET /value/insights. `intentKey` null is the organization scope (the hero's 8-week
   * window for the leverage and the lead sentence, the cumulative figures for the saving);
   * a key is that intent's own scope (BR217.5).
   */
  async insights(intentKey: string | null): Promise<InsightsAnswer> {
    const { store, decisions, cost, directory, core, trace } = this.options;
    const now = this.now();
    return withStableSnapshot(
      async () => {
        const first = store.get();
        const id = first.snapshotId;
        // NFR1.235 exception: one section read per request, because the baseline's updatedAt is
        // part of the cache key (BR217.1).
        const baselineAnswer = await this.options.baseline.get(first.dataMode);
        // BR217.5: an unknown key never becomes an answer full of zeros, and it is refused
        // before any door is read.
        if (intentKey !== null && lookupKey(first.index.intentByKey, intentKey) === undefined) {
          throw new InsightsNotFoundError();
        }
        // The U4 view comes first, because its mappingVersion is part of the key: a person
        // mapping change re-links personId and personBasis without a new snapshot, and the
        // hero's own cache key carries it for that reason (review R-01, BR217.1). The view of an
        // unchanged slot is the slot already held, so a hit stays cheap.
        const slot = await decisions.view();
        const key = cacheKeyOf({
          snapshotId: id,
          mappingVersion: slot.mappingVersion,
          baselineUpdatedAt: baselineAnswer.updatedAt ?? '',
          dataMode: first.dataMode,
          // The organization scope follows the hero's 8-week window, so its key carries the
          // hero's current week the same way; an intent scope spans the intent's whole life.
          week: intentKey === null ? core.currentWeekStart(now) : '',
          intentKey,
        });
        const held = this.hit(intentKey, key);
        if (held !== null) {
          const snapshot = store.get();
          if (snapshot.snapshotId !== id || slot.snapshotId !== id) return RETRY;
          this.log(intentKey, true, 0, snapshot.intents.length, 0);
          return {
            data: held,
            snapshot,
            cached: true,
            computeMs: 0,
            intents: snapshot.intents.length,
          };
        }
        const coreAnswer = intentKey === null ? await core.coreMetrics(now) : null;
        const costAnswer = await cost.summary(
          intentKey === null
            ? { level: 'org', from: coreAnswer!.from, to: coreAnswer!.to }
            : { level: 'intent', key: intentKey },
        );
        const intents = await directory.listIntents();
        const traceAnswer = await trace.list();
        // From here to the return there is no await.
        const snapshot = store.get();
        if (
          snapshot.snapshotId !== id ||
          slot.snapshotId !== id ||
          (coreAnswer !== null && coreAnswer.snapshotId !== id) ||
          (costAnswer !== null && costAnswer.view.snapshot.snapshotId !== id) ||
          traceAnswer.snapshot.snapshotId !== id
        ) {
          return RETRY;
        }
        const started = performance.now();
        const input = this.inputOf({
          intentKey,
          baseline: storedOf(baselineAnswer),
          slot,
          coreAnswer,
          costAnswer,
          intents,
          traceAnswer,
        });
        const data = computeData(input);
        this.remember(intentKey, key, data);
        const computeMs = Math.round(performance.now() - started);
        this.log(intentKey, false, computeMs, snapshot.intents.length, input.events.length);
        return { data, snapshot, cached: false, computeMs, intents: snapshot.intents.length };
      },
      { exhausted: () => new InsightsRetryError() },
    );
  }

  /** The scope rules of W1 and BR217.5 applied to the door answers (synchronous). */
  private inputOf(read: {
    intentKey: string | null;
    baseline: StoredBaseline | null;
    slot: Awaited<ReturnType<InsightsDecisionsDoor['view']>>;
    coreAnswer: Awaited<ReturnType<CoreMetricsDoor['coreMetrics']>> | null;
    costAnswer: Awaited<ReturnType<InsightsCostDoor['summary']>>;
    intents: readonly { readonly intentKey: string; readonly status: string }[];
    traceAnswer: Awaited<ReturnType<InsightsTraceDoor['list']>>;
  }): ComputeInput {
    const { intentKey, slot, coreAnswer, costAnswer, intents, traceAnswer } = read;
    const costFacts: CostFacts =
      costAnswer === null
        ? NO_COST
        : {
            cents: costAnswer.summary.totalCents,
            hasCostEver: costAnswer.summary.hasCostEver,
            incomplete:
              costAnswer.summary.hasUnpriced || costAnswer.summary.excludedIntentCount > 0,
          };
    if (intentKey === null) {
      const core = coreAnswer as NonNullable<typeof coreAnswer>;
      const aggregates = slot.full().aggregates;
      let humanHoursCumulative = 0;
      for (const a of aggregates.values()) humanHoursCumulative += a.waitHours;
      const rows: ScaleTrace[] = [];
      for (const row of traceAnswer.rows) {
        const t = traceOf(row);
        if (t !== null) rows.push(t);
      }
      return {
        intentKey,
        baseline: read.baseline,
        leverage: { current: hours(core.current), previous: hours(core.previous) },
        completedIntents: intents.filter((i) => toStatusGroup(i.status) === 'complete').length,
        completedUnits: completedUnitsOf(slot.scopeRuns()),
        trace: sumTrace(rows),
        people: peopleOf(aggregates.values()),
        cost: costFacts,
        // The lead sentence is the hero's fixed 8-week window (BR214.1), and its trace note is
        // the hero's own rate (BR215.1).
        decisions: { count: core.current.human, traceRate: traceFraction(core.current) },
        events: slot.scopeEvents(),
        humanHoursCumulative,
      };
    }
    const keys = [intentKey];
    const aggregate = slot.aggregate(intentKey);
    const events = slot.scopeEvents(keys);
    const row = traceAnswer.rows.find((r) => r.intentKey === intentKey);
    const trace = row === undefined ? null : traceOf(row);
    const completed = intents.some(
      (i) => i.intentKey === intentKey && toStatusGroup(i.status) === 'complete',
    );
    const waitHours = aggregate?.waitHours ?? 0;
    return {
      intentKey,
      baseline: read.baseline,
      // That intent's whole life, which has no comparable earlier window (BR211.2, BR216.3).
      leverage: {
        current: { humanHours: waitHours, totalHours: aggregate?.elapsedHours ?? 0 },
        previous: null,
      },
      completedIntents: completed ? 1 : 0,
      completedUnits: completedUnitsOf(slot.scopeRuns(keys)),
      trace,
      people: aggregate === null ? null : aggregate.participants.size,
      cost: costFacts,
      decisions: { count: aggregate?.humanDecisions ?? 0, traceRate: traceRateOf(events) },
      events,
      humanHoursCumulative: waitHours,
    };
  }

  /**
   * observability-design.md: counts and times only. No query value, no answer figure and no
   * person reaches the log (NFR2.235, BR217.3).
   */
  private log(
    intentKey: string | null,
    cached: boolean,
    computeMs: number,
    intents: number,
    events: number,
  ): void {
    this.options.logger?.debug(
      {
        event: 'insights-built',
        scope: intentKey === null ? 'org' : 'intent',
        cached,
        computeMs,
        intents,
        events,
      },
      'insights-built',
    );
  }
}

export { baselineData, BaselineStore };
