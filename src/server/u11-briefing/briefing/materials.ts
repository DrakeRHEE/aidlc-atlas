// U33 material gathering (performance-design.md section 3; rules.md BR331.2-BR331.4;
// security-design.md SC-2; nfr-design logical-components.md LC8). The doors are structural types
// (the U32 AnomaliesDecisionsDoor way): main.ts passes the earlier units' objects, so this folder
// imports no U6 or U10 file. One attempt reads every door, checks that every answer belongs to
// the first snapshot (else RETRY - the service runs it inside withStableSnapshot) and from the
// last comparison builds the pack input with no await.
//   - Time values are recomputed at the reference instant floored to the UTC hour (asOfHour):
//     U4 aggregateOf(timeline, asOfHour) for elapsed and wait, runTotal of the current stage's
//     open run for the dwell; anomalies are judged at asOfHour (U32 `{ asOf }`).
//   - The space rows are the 15 longest-waiting in-flight intents, picked with a size-15 heap.
//   - Values are copied field by field; no door answer is spread into the input (SC-2).
// U34 (rules.md BR344.1, BR346.1, BR349; nfr-design/logical-components.md LC3):
//   - the people door (U3 through main.ts, people-door.ts) is read with the other doors and its
//     snapshot id joins the comparison (else RETRY);
//   - human decisions are counted by person key over the scope's timelines (isHumanDecision; AI
//     reviewers and agents are no people, each unresolved clone is one person), and the lane names
//     of the scope's people ('미확인' left out) make the scope name index; the base index of the U3
//     people and Git authors comes from the service's memo (baseMatcher);
//   - a stale source of the scope's project (U31 freshness, through the snapshot's workspaces)
//     gives staleAsOf (the earliest lastGoodAt), and the reference instant is the earlier of the
//     given instant and staleAsOf, floored to the hour (BR349.2), so time values stop growing.
// U44 (rules.md BR442.1-BR442.3, BR442.8; performance-design.md PD-2, PD-3; logical-components.md
// LC-6): the org scope reads every intent of the directory. One attempt reads the doors together,
// then the organization anomalies and the team status (the anomaly door's `spaceStatuses`) at the
// same reference hour - one judgement, one memo slot - and both answers join the snapshot
// comparison. The input is the totals over every intent (the space totals' computation), and per
// space in the team status order its counts, its blocked count, the longest wait of its
// in-progress intents (the same timeFactsOf values) and its cost total; no intent rows. The people
// door is read for the name indexes only (no person facts). A door without `spaceStatuses` is a
// coding error (BriefingDoorMissingError, a 500); the space and intent scopes never call it. The
// stale reference is the earliest lastGoodAt of every stale source.
import {
  toStatusGroup,
  UNRESOLVED_PERSON_PREFIX,
  type AnomalyList,
  type DecisionEvent,
  type FactUnit,
  type SpaceStatusList,
  type StageRun,
} from '../../../shared/contracts/index.ts';
import { runTotal } from '../../../shared/time-rules/index.ts';
import {
  lookupKey,
  RETRY,
  staleAsOfBySource,
  type AttemptResult,
  type Snapshot,
} from '../../snapshot/index.ts';
import { aggregateOf, isHumanDecision, type Timeline } from '../../u4-decisions-time/index.ts';
import type { AnomalyQueryOptions, AnomalyScopeQuery } from '../anomalies/service.ts';
import type { TotalsInput } from './fact-drafts.ts';
import type {
  AnomalyPackInput,
  CostInput,
  FactPackInput,
  IntentPackInput,
  SpaceIntentRowInput,
} from './fact-pack.ts';
import { ORG_LABEL, type OrgSpaceInput } from './org-pack.ts';
import type { BriefingPeopleAnswer, BriefingPeopleDoor } from './people-door.ts';
import {
  buildNameMatcher,
  peopleIdentities,
  UNRESOLVED_LANE_NAME,
  type KnownIdentity,
  type NameMatcher,
  type PeopleInput,
} from './privacy.ts';

/** BR331.3: the space rows and the anomalies a pack carries at most. */
export const SPACE_ROWS = 15;
export const ANOMALIES_PER_PACK = 20;
const HOUR_MS = 3_600_000;

/** One listed intent (U3 C11 IntentSummary, the fields used). */
export interface ListedIntent {
  readonly intentKey: string;
  readonly spaceKey: string;
  readonly projectKey: string;
  readonly label: string;
  readonly status: string;
  readonly currentStage: string | null;
}

export interface BriefingDirectoryDoor {
  listIntents(): Promise<readonly ListedIntent[]>;
}

/** U4 IndexSlot, the part used (C63). */
export interface BriefingDecisionsDoor {
  view(): Promise<{
    readonly snapshotId: string;
    timeline(intentKey: string): Pick<Timeline, 'runs' | 'events'> | null;
  }>;
}

/** U3 C29 progress rows of the given keys (main.ts passes the pure U3 function). */
export type BriefingProgressDoor = (
  snapshot: Snapshot,
  keys: readonly string[],
) => readonly {
  readonly intentKey: string;
  readonly doneStages: number;
  readonly totalStages: number;
}[];

export interface BriefingCostDoor {
  intentCosts(keys: readonly string[]): Promise<{
    readonly items: readonly {
      readonly intentKey: string;
      readonly cents: number | null;
      readonly hasUnpriced: boolean;
      readonly noInfoReason: string | null;
    }[];
    readonly view: { readonly snapshot: { readonly snapshotId: string } };
  }>;
}

/** U6 Governance, the part used (structural: this folder never imports U6). */
export interface BriefingGovernanceDoor {
  projectVersions(projectKey: string): Promise<{
    readonly data: readonly { readonly isOlder: boolean }[];
    readonly snapshot: { readonly snapshotId: string };
  } | null>;
  documents(filter: { spaceKey?: string; intentKey?: string }): Promise<{
    readonly data: readonly { readonly unresolvedLinks: number }[];
    readonly snapshot: { readonly snapshotId: string };
  } | null>;
}

export interface BriefingTraceDoor {
  list(): Promise<{
    readonly rows: readonly {
      readonly intentKey: string;
      readonly hasTrace: boolean;
      readonly brokenCount: number;
      readonly traceState?: string;
      readonly topFr?: { readonly numerator: number; readonly denominator: number };
    }[];
    readonly snapshot: { readonly snapshotId: string };
  }>;
}

/** U10 ValueInsights, the part used (structural: this folder never imports U10). */
export interface BriefingValueDoor {
  insights(intentKey: string): Promise<{
    readonly data: {
      readonly leverage: {
        readonly available: boolean;
        readonly humanHours?: number;
        readonly totalHours?: number;
        readonly multiplier?: number;
      };
      readonly assurance: {
        readonly items: readonly { readonly available: boolean; readonly pct?: number }[];
      };
    };
    readonly snapshot: { readonly snapshotId: string };
  }>;
}

/** U32 AnomalyService with the U33 `{ asOf }` option. */
export interface BriefingAnomalyDoor {
  anomalies(
    scope: AnomalyScopeQuery,
    options?: AnomalyQueryOptions,
  ): Promise<{ readonly data: AnomalyList; readonly snapshot: { readonly snapshotId: string } }>;
  /**
   * U44 (PD-2): the U43 team status at the given reference hour (optional, so the earlier test
   * doors stay as they are; only the org scope calls it).
   */
  spaceStatuses?(options?: AnomalyQueryOptions): Promise<{
    readonly data: SpaceStatusList;
    readonly snapshot: { readonly snapshotId: string };
  }>;
}

/** U44 (PD-2): the org scope's anomaly door has no `spaceStatuses` (a coding error, a 500). */
export class BriefingDoorMissingError extends Error {
  constructor() {
    super('briefing anomaly door has no spaceStatuses');
    this.name = 'BriefingDoorMissingError';
  }
}

export interface BriefingDoors {
  readonly directory: BriefingDirectoryDoor;
  readonly decisions: BriefingDecisionsDoor;
  readonly progress: BriefingProgressDoor;
  readonly cost: BriefingCostDoor;
  readonly governance: BriefingGovernanceDoor;
  readonly trace: BriefingTraceDoor;
  readonly value: BriefingValueDoor;
  readonly anomalies: BriefingAnomalyDoor;
  /** U34 (BR346.1): the U3 people through guardPeopleDoor (main.ts). */
  readonly people: BriefingPeopleDoor;
}

export type BriefingScope =
  | { readonly kind: 'org'; readonly key: string; readonly label: string }
  | { readonly kind: 'space'; readonly key: string; readonly label: string }
  | { readonly kind: 'intent'; readonly key: string; readonly label: string };

/** BR331.4: the reference instant floored to the UTC hour, as an ISO text. */
export function asOfHourOf(instant: string): string {
  const ms = Date.parse(instant);
  return new Date(Math.floor(ms / HOUR_MS) * HOUR_MS).toISOString();
}

type View = Awaited<ReturnType<BriefingDecisionsDoor['view']>>;
type CostItem = Awaited<ReturnType<BriefingCostDoor['intentCosts']>>['items'][number];
type TraceRow = Awaited<ReturnType<BriefingTraceDoor['list']>>['rows'][number];

interface TimeFacts {
  readonly elapsedHours: number;
  readonly waitHours: number;
  readonly stageDwellHours: number | null;
  readonly humanDecisions: number;
  readonly aiReviews: number;
  readonly changesRequested: number;
}

/** The newest open run of the intent's current stage (its dwell), or null. */
function currentOpenRun(runs: readonly StageRun[], stage: string | null): StageRun | null {
  let found: StageRun | null = null;
  for (const run of runs) {
    if (run.completedAt !== null || (stage !== null && run.stage !== stage)) continue;
    if (found === null || run.startedAt > found.startedAt) found = run;
  }
  return found;
}

const changesOf = (events: readonly DecisionEvent[]): number =>
  events.filter((e) => isHumanDecision(e) && e.letter === 'R').length;

/** BR331.4: one intent's time values at asOfHour. */
function timeFactsOf(view: View, intent: ListedIntent, asOfMs: number): TimeFacts {
  const timeline = view.timeline(intent.intentKey);
  if (timeline === null) {
    return {
      elapsedHours: 0,
      waitHours: 0,
      stageDwellHours: null,
      humanDecisions: 0,
      aiReviews: 0,
      changesRequested: 0,
    };
  }
  const aggregate = aggregateOf(timeline as Timeline, asOfMs);
  const open = currentOpenRun(timeline.runs, intent.currentStage);
  return {
    elapsedHours: aggregate.elapsedHours,
    waitHours: aggregate.waitHours,
    stageDwellHours: open === null ? null : runTotal(open, asOfMs).elapsedHours,
    humanDecisions: aggregate.humanDecisions,
    aiReviews: aggregate.aiReviews,
    changesRequested: changesOf(timeline.events),
  };
}

const costOf = (item: CostItem | undefined): CostInput => ({
  cents: item?.cents ?? null,
  hasUnpriced: item?.hasUnpriced ?? false,
  noInfoReason: item === undefined || item.cents !== null ? null : item.noInfoReason,
});

const ANOMALY_UNITS: ReadonlySet<string> = new Set([
  'hours',
  'days',
  'cents',
  'count',
  'pct',
  'ratio',
  'multiplier',
]);

/** The pack's anomalies: kind, severity, target and evidence values, highest first. */
function anomaliesOf(list: AnomalyList): AnomalyPackInput[] {
  return list.items.slice(0, ANOMALIES_PER_PACK).map((a) => ({
    kind: a.kind,
    severity: a.severity,
    target: { kind: a.target.kind === 'person' ? 'intent' : a.target.kind, label: a.target.label },
    evidence: a.evidence
      .filter((e) => ANOMALY_UNITS.has(e.unit))
      .map((e) => ({ value: e.value, unit: e.unit as FactUnit })),
  }));
}

/** Size-15 min-heap pick of the longest waits (O(n log 15)); ties by label for one order. */
export function longestWaits<T extends { readonly waitHours: number; readonly label: string }>(
  rows: readonly T[],
  limit: number,
): T[] {
  const less = (a: T, b: T): boolean =>
    a.waitHours < b.waitHours || (a.waitHours === b.waitHours && a.label > b.label);
  const heap: T[] = [];
  const up = (i: number): void => {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!less(heap[i]!, heap[p]!)) return;
      [heap[i], heap[p]] = [heap[p]!, heap[i]!];
      i = p;
    }
  };
  const down = (i: number): void => {
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let m = i;
      if (l < heap.length && less(heap[l]!, heap[m]!)) m = l;
      if (r < heap.length && less(heap[r]!, heap[m]!)) m = r;
      if (m === i) return;
      [heap[i], heap[m]] = [heap[m]!, heap[i]!];
      i = m;
    }
  };
  for (const row of rows) {
    if (heap.length < limit) {
      heap.push(row);
      up(heap.length - 1);
    } else if (limit > 0 && less(heap[0]!, row)) {
      heap[0] = row;
      down(0);
    }
  }
  return heap.sort((a, b) => (less(a, b) ? 1 : less(b, a) ? -1 : 0));
}

const sumOf = (values: readonly number[]): number => values.reduce((n, v) => n + v, 0);

const ids = (...answers: ({ readonly snapshot: { readonly snapshotId: string } } | null)[]) =>
  answers.flatMap((a) => (a === null ? [] : [a.snapshot.snapshotId]));

export interface MaterialRequest {
  readonly scope: BriefingScope;
  /** The unfloored reference instant (sample instant or readAt). */
  readonly asOf: string;
  /** U34: the base name index of a people answer (the service's memo); built here if absent. */
  readonly baseMatcher?: (answer: BriefingPeopleAnswer) => NameMatcher;
}

const freshMatcher = (answer: BriefingPeopleAnswer): NameMatcher =>
  buildNameMatcher(peopleIdentities(answer));

/**
 * U34 (BR349.1): the earliest lastGoodAt of the stale sources whose workspace gives the scope's
 * project in this snapshot (the U32 staleAsOfByProject judgement), or undefined when all are fresh.
 */
export function scopeStaleAsOf(snapshot: Snapshot, scope: BriefingScope): string | undefined {
  // U44 (BR442.8): the organization is every project's, so every stale source counts.
  const place =
    scope.kind === 'org'
      ? null
      : scope.kind === 'space'
        ? lookupKey(snapshot.index.spaceByKey, scope.key)
        : lookupKey(snapshot.index.intentByKey, scope.key);
  if (place === undefined) return undefined;
  const bySource = staleAsOfBySource(snapshot.freshness ?? []);
  let earliest: number | null = null;
  for (const ws of snapshot.workspaces) {
    const mine = place === null || ws.projectKey === place.projectKey;
    const at = mine ? bySource.get(ws.sourceId) : undefined;
    if (at !== undefined && (earliest === null || Date.parse(at) < earliest)) {
      earliest = Date.parse(at);
    }
  }
  return earliest === null ? undefined : new Date(earliest).toISOString();
}

/** BR349.2: the earlier of the given instant and the stale data's lastGoodAt. */
const referenceOf = (asOf: string, staleAsOf: string | undefined): string =>
  staleAsOf !== undefined && Date.parse(staleAsOf) < Date.parse(asOf) ? staleAsOf : asOf;

/** BR346.1: a lane name that names a person ('미확인' and unresolved clones do not). */
const namesPerson = (e: DecisionEvent): boolean =>
  !e.personKey.startsWith(UNRESOLVED_PERSON_PREFIX) && e.displayName !== UNRESOLVED_LANE_NAME;

/** BR344.1, BR346.1: the scope's human decisions by person and its two name indexes. */
function peopleInputOf(parts: {
  readonly view: View;
  readonly inScope: readonly ListedIntent[];
  readonly answer: BriefingPeopleAnswer;
  readonly baseMatcher: (answer: BriefingPeopleAnswer) => NameMatcher;
}): PeopleInput {
  const counts = new Map<string, { displayName: string; humanDecisions: number }>();
  const lanes = new Map<string, KnownIdentity>();
  for (const intent of parts.inScope) {
    for (const e of parts.view.timeline(intent.intentKey)?.events ?? []) {
      if (e.actorKind !== 'human') continue;
      const lane = `${e.personKey}\n${e.displayName}`;
      if (namesPerson(e) && !lanes.has(lane)) {
        lanes.set(lane, {
          text: e.displayName,
          personKey: e.personKey,
          displayName: e.displayName,
        });
      }
      if (!isHumanDecision(e)) continue;
      const known = counts.get(e.personKey);
      if (known !== undefined) known.humanDecisions += 1;
      else counts.set(e.personKey, { displayName: e.displayName, humanDecisions: 1 });
    }
  }
  return {
    decisions: [...counts].map(([personKey, c]) => ({
      personKey,
      displayName: c.displayName,
      humanDecisions: c.humanDecisions,
    })),
    matchers: [parts.baseMatcher(parts.answer), buildNameMatcher([...lanes.values()])],
  };
}

/** One attempt: the pack input of the scope, or RETRY when an answer is of another snapshot. */
export async function gatherMaterials(
  doors: BriefingDoors,
  store: { get(): Snapshot },
  request: MaterialRequest,
): Promise<AttemptResult<FactPackInput>> {
  if (request.scope.kind === 'org') return gatherOrgMaterials(doors, store, request);
  const first = store.get();
  const id = first.snapshotId;
  const staleAsOf = scopeStaleAsOf(first, request.scope);
  const asOfHour = asOfHourOf(referenceOf(request.asOf, staleAsOf));
  const asOfMs = Date.parse(asOfHour);
  const { scope } = request;
  const view = await doors.decisions.view();
  const listed = await doors.directory.listIntents();
  const inScope = listed.filter((i) =>
    scope.kind === 'space' ? i.spaceKey === scope.key : i.intentKey === scope.key,
  );
  const keys = inScope.map((i) => i.intentKey);
  const costs = await doors.cost.intentCosts(keys);
  const traced = await doors.trace.list();
  const anomalyAnswer = await doors.anomalies.anomalies(
    scope.kind === 'space' ? { kind: 'space', key: scope.key } : { kind: 'intent', key: scope.key },
    { asOf: asOfHour },
  );
  const docs = await doors.governance.documents(
    scope.kind === 'space' ? { spaceKey: scope.key } : { intentKey: scope.key },
  );
  const intent = scope.kind === 'intent' ? inScope[0] : undefined;
  const versions =
    intent === undefined ? null : await doors.governance.projectVersions(intent.projectKey);
  const complete = intent !== undefined && toStatusGroup(intent.status) === 'complete';
  const value = intent === undefined ? null : await doors.value.insights(intent.intentKey);
  const peopleAnswer = await doors.people();
  // From here to the return there is no await.
  const snapshot = store.get();
  const answered = [
    view.snapshotId,
    costs.view.snapshot.snapshotId,
    peopleAnswer.snapshotId,
    ...ids(traced, anomalyAnswer, docs, versions, value),
  ];
  if (snapshot.snapshotId !== id || answered.some((other) => other !== id)) return RETRY;
  const costByKey = new Map(costs.items.map((c) => [c.intentKey, c]));
  const traceByKey = new Map(traced.rows.map((r) => [r.intentKey, r]));
  const anomalies = anomaliesOf(anomalyAnswer.data);
  const unresolvedLinks = docs === null ? null : sumOf(docs.data.map((d) => d.unresolvedLinks));
  const privacy = {
    people: peopleInputOf({
      view,
      inScope,
      answer: peopleAnswer,
      baseMatcher: request.baseMatcher ?? freshMatcher,
    }),
    ...(staleAsOf === undefined ? {} : { staleAsOf }),
  };
  if (intent !== undefined) {
    const progress = doors.progress(snapshot, [intent.intentKey])[0];
    const pack: FactPackInput = {
      ...privacy,
      scope: { kind: 'intent', label: scope.label },
      asOfHour,
      intent: intentInputOf({
        intent,
        time: timeFactsOf(view, intent, asOfMs),
        progress,
        cost: costByKey.get(intent.intentKey),
        trace: traceByKey.get(intent.intentKey),
        versionOlder: versions === null ? null : versions.data.some((v) => v.isOlder),
        unresolvedLinks,
        value: value?.data ?? null,
        complete,
      }),
      anomalies,
    };
    return pack;
  }
  return {
    ...privacy,
    ...spaceInputOf({
      scope,
      asOfHour,
      view,
      asOfMs,
      inScope,
      costByKey,
      traceByKey,
      unresolvedLinks,
      anomalies,
    }),
  };
}

type ValueData = Awaited<ReturnType<BriefingValueDoor['insights']>>['data'];

/** The intent scope's input, field by field. */
function intentInputOf(parts: {
  readonly intent: ListedIntent;
  readonly time: TimeFacts;
  readonly progress: { readonly doneStages: number; readonly totalStages: number } | undefined;
  readonly cost: CostItem | undefined;
  readonly trace: TraceRow | undefined;
  readonly versionOlder: boolean | null;
  readonly unresolvedLinks: number | null;
  readonly value: ValueData | null;
  readonly complete: boolean;
}): IntentPackInput {
  const { intent, time, trace, value } = parts;
  const leverage = value?.leverage;
  const timeValues = parts.complete && leverage?.available === true;
  return {
    statusGroup: toStatusGroup(intent.status),
    currentStage: intent.currentStage,
    doneStages: parts.progress?.doneStages ?? null,
    totalStages: parts.progress?.totalStages ?? null,
    elapsedHours: time.elapsedHours,
    waitHours: time.waitHours,
    stageDwellHours: time.stageDwellHours,
    humanDecisions: time.humanDecisions,
    aiReviews: time.aiReviews,
    changesRequested: time.changesRequested,
    cost: costOf(parts.cost),
    versionOlder: parts.versionOlder,
    unresolvedLinks: parts.unresolvedLinks,
    trace: {
      state: trace?.traceState ?? null,
      frMet: trace?.topFr?.numerator ?? null,
      frTotal: trace?.topFr?.denominator ?? null,
      brokenCount: trace?.brokenCount ?? 0,
    },
    value:
      value === null
        ? null
        : {
            leverage: timeValues ? (leverage?.multiplier ?? null) : null,
            humanHours: timeValues ? (leverage?.humanHours ?? null) : null,
            totalHours: timeValues ? (leverage?.totalHours ?? null) : null,
            assurancePcts: value.assurance.items.flatMap((a) =>
              a.available && a.pct !== undefined ? [a.pct] : [],
            ),
          },
  };
}

/** What the totals pass reads (the space scope's intents, or every intent of the org). */
interface TotalsParts {
  readonly view: View;
  readonly asOfMs: number;
  readonly inScope: readonly ListedIntent[];
  readonly costByKey: ReadonlyMap<string, CostItem>;
  readonly traceByKey: ReadonlyMap<string, TraceRow>;
  readonly unresolvedLinks: number | null;
}

/**
 * The totals over the given intents in one pass; `each` sees every intent with its status group,
 * time values and cost item (the space rows, U44's per-space values).
 */
function totalsOf(
  parts: TotalsParts,
  each: (intent: ListedIntent, group: string, time: TimeFacts, cost: CostItem | undefined) => void,
): TotalsInput {
  let inProgress = 0;
  let complete = 0;
  let elapsed = 0;
  let wait = 0;
  let human = 0;
  let ai = 0;
  let changes = 0;
  let cents = 0;
  let unpriced = false;
  const states = new Map<string, number>();
  for (const intent of parts.inScope) {
    const group = toStatusGroup(intent.status);
    if (group === 'in-progress') inProgress += 1;
    if (group === 'complete') complete += 1;
    const time = timeFactsOf(parts.view, intent, parts.asOfMs);
    elapsed += time.elapsedHours;
    wait += time.waitHours;
    human += time.humanDecisions;
    ai += time.aiReviews;
    changes += time.changesRequested;
    const cost = parts.costByKey.get(intent.intentKey);
    cents += cost?.cents ?? 0;
    unpriced ||= cost?.hasUnpriced ?? false;
    const state = parts.traceByKey.get(intent.intentKey)?.traceState;
    if (state !== undefined) states.set(state, (states.get(state) ?? 0) + 1);
    each(intent, group, time, cost);
  }
  return {
    inProgress,
    complete,
    elapsedHours: elapsed,
    waitHours: wait,
    humanDecisions: human,
    aiReviews: ai,
    changesRequested: changes,
    totalCents: cents,
    hasUnpriced: unpriced,
    traceStates: [...states].map(([state, count]) => ({ state, count })),
    unresolvedLinks: parts.unresolvedLinks,
  };
}

/** The space scope's input: totals over its intents and the 15 longest-waiting rows. */
function spaceInputOf(
  parts: TotalsParts & {
    readonly scope: BriefingScope;
    readonly asOfHour: string;
    readonly anomalies: readonly AnomalyPackInput[];
  },
): FactPackInput {
  const rows: SpaceIntentRowInput[] = [];
  const totals = totalsOf(parts, (intent, group, time, cost) => {
    if (group !== 'in-progress') return;
    rows.push({
      label: intent.label,
      statusGroup: group,
      currentStage: intent.currentStage,
      waitHours: time.waitHours,
      stageDwellHours: time.stageDwellHours,
      cost: costOf(cost),
    });
  });
  return {
    scope: { kind: 'space', label: parts.scope.label },
    asOfHour: parts.asOfHour,
    space: { ...totals, rows: longestWaits(rows, SPACE_ROWS) },
    anomalies: parts.anomalies,
  };
}

/** U44: one space's longest in-progress wait and its cost total while the totals pass runs. */
interface SpaceTally {
  waitMax: number | null;
  cents: number | null;
  noInfoReason: string | null;
}

/**
 * BR442.4: the project NAME of a space (the snapshot's project summary). Never the project key:
 * a project without a remote has the key `path:<absolute folder>`, which would send a local path
 * (and the machine's user folder) outside and make the pack differ per machine. Code review
 * R-02: without a summary there is no project part at all (null) - never a piece of the key,
 * which can be a local folder name.
 */
function projectNameOf(snapshot: Snapshot, spaceKey: string): string | null {
  const space = lookupKey(snapshot.index.spaceByKey, spaceKey);
  const project = space && lookupKey(snapshot.index.projectByKey, space.projectKey);
  return project ? project.name : null;
}

/** BR442.3: the space summaries in the team status order (its counts, the pass's tallies). */
function orgSpacesOf(
  statuses: SpaceStatusList,
  tallies: ReadonlyMap<string, SpaceTally>,
  snapshot: Snapshot,
): OrgSpaceInput[] {
  return statuses.items.map((s) => {
    const tally = tallies.get(s.spaceKey);
    return {
      spaceKey: s.spaceKey,
      name: s.label,
      project: projectNameOf(snapshot, s.spaceKey),
      inProgress: s.counts.inProgress,
      complete: s.counts.completed,
      blocked: s.counts.blocked,
      waitMaxHours: tally?.waitMax ?? null,
      // A space without intents costs nothing; one whose intents have no known cost says why.
      cost: {
        cents: tally === undefined ? 0 : tally.cents,
        hasUnpriced: false,
        noInfoReason: tally === undefined || tally.cents !== null ? null : tally.noInfoReason,
      },
    };
  });
}

/** U44 one attempt of the org scope (PD-2, PD-3): RETRY when an answer is of another snapshot. */
async function gatherOrgMaterials(
  doors: BriefingDoors,
  store: { get(): Snapshot },
  request: MaterialRequest,
): Promise<AttemptResult<FactPackInput>> {
  const anomalyDoor = doors.anomalies;
  if (anomalyDoor.spaceStatuses === undefined) throw new BriefingDoorMissingError();
  const first = store.get();
  const id = first.snapshotId;
  const staleAsOf = scopeStaleAsOf(first, request.scope);
  const asOfHour = asOfHourOf(referenceOf(request.asOf, staleAsOf));
  // PD-4 (2): the doors that need nothing from each other are awaited together.
  const [view, listed, traced, docs, peopleAnswer] = await Promise.all([
    doors.decisions.view(),
    doors.directory.listIntents(),
    doors.trace.list(),
    doors.governance.documents({}),
    doors.people(),
  ]);
  const [costs, anomalyAnswer, statuses] = await Promise.all([
    doors.cost.intentCosts(listed.map((i) => i.intentKey)),
    anomalyDoor.anomalies({ kind: 'org' }, { asOf: asOfHour }),
    anomalyDoor.spaceStatuses({ asOf: asOfHour }),
  ]);
  // From here to the return there is no await.
  const snapshot = store.get();
  const answered = [
    view.snapshotId,
    costs.view.snapshot.snapshotId,
    peopleAnswer.snapshotId,
    ...ids(traced, anomalyAnswer, statuses, docs),
  ];
  if (snapshot.snapshotId !== id || answered.some((other) => other !== id)) return RETRY;
  const tallies = new Map<string, SpaceTally>();
  const totals = totalsOf(
    {
      view,
      asOfMs: Date.parse(asOfHour),
      inScope: listed,
      costByKey: new Map(costs.items.map((c) => [c.intentKey, c])),
      traceByKey: new Map(traced.rows.map((r) => [r.intentKey, r])),
      unresolvedLinks: docs === null ? null : sumOf(docs.data.map((d) => d.unresolvedLinks)),
    },
    (intent, group, time, cost) => {
      const tally = tallies.get(intent.spaceKey) ?? {
        waitMax: null,
        cents: null,
        noInfoReason: null,
      };
      tallies.set(intent.spaceKey, tally);
      if (group === 'in-progress') tally.waitMax = Math.max(tally.waitMax ?? 0, time.waitHours);
      const cents = cost?.cents ?? null;
      if (cents !== null) tally.cents = (tally.cents ?? 0) + cents;
      else tally.noInfoReason ??= cost?.noInfoReason ?? null;
    },
  );
  return {
    people: peopleInputOf({
      view,
      inScope: listed,
      answer: peopleAnswer,
      baseMatcher: request.baseMatcher ?? freshMatcher,
    }),
    ...(staleAsOf === undefined ? {} : { staleAsOf }),
    scope: { kind: 'org', label: ORG_LABEL },
    asOfHour,
    org: { totals, spaces: orgSpacesOf(statuses.data, tallies, snapshot) },
    anomalies: anomaliesOf(anomalyAnswer.data),
  };
}
