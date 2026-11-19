// U32 AnomalyService (C48, C63; functional-spec.md section 1; performance-design.md sections
// 1-3, reliability-design.md sections 3-4, observability-design.md, security-design.md SC-5).
// The unit's door: the only surface routes.ts uses. One attempt inside withStableSnapshot:
//   1. read the snapshot; an unknown scope key is 404 before any door is read (lookupKey);
//   2. await the U4 view first - its mappingVersion is part of the list key
//      `snapshotId|mappingVersion|dataMode|asOf` (a person mapping change re-links personBasis
//      without a new snapshot, the U23 key reason);
//   3. a held list of that key answers after one more id comparison (the warm path);
//   4. otherwise await U3 listIntents, U5 intentCosts (the in-flight keys) and U9 list, compare
//      every answer's snapshot id with the first one (a mismatch is RETRY, five times, then
//      409), and from there to the return there is no await: the input is built, the pure
//      detectAnomalies runs once for the whole organization, the scope index is built, and the
//      list is kept only while the snapshot is still the same one (never an older one).
// The fixed sample instant comes from main.ts as a Promise (U7 loadAnomalyAsOf); this folder
// never imports U7. Logs carry fixed event names, numbers and the read-state value only.
// U43 (C49; performance-design.md PD-1, reliability-design.md RD-1, RD-2): the held list also
// keeps the per-space status counts and the in-progress keys counted from the same directory
// list, and the team status items once worked out; a computation running for a key is shared
// by every request of that key (`pending`), so GET /anomalies and GET /anomalies/spaces at the
// same time judge once. spaceStatuses() runs inside withStableSnapshot like anomalies().
import {
  toStatusGroup,
  type AnomalyList,
  type AnomalyReadState,
  type AnomalyScopeRef,
  type DecisionEvent,
  type SpaceStatus,
  type SpaceStatusList,
  type StageChecklistItem,
  type StageRun,
} from '../../../shared/contracts/index.ts';
import { HttpError } from '../../http/errors.ts';
import {
  lookupKey,
  RETRY,
  staleAsOfBySource,
  withStableSnapshot,
  type Snapshot,
  type SnapshotStore,
} from '../../snapshot/index.ts';
import { isHumanDecision } from '../../u4-decisions-time/index.ts';
import {
  detectAnomalies,
  type AnomalyInput,
  type DetectedAnomaly,
  type FindingFacts,
  type IntentFacts,
  type RunFacts,
  type SpaceFacts,
  type StageCount,
} from './detect.ts';
import {
  answerOf,
  filterScope,
  indexOf,
  readStateOf,
  type IssueFacts,
  type ScopeIndex,
  type ScopeKey,
  type ScopePlace,
  type SourceFacts,
} from './scope.ts';
import { spaceStatusesOf, type SpaceCount, type SpaceRef } from './space-status.ts';

/** The pino methods this unit uses (U23 InsightsLogger shape). */
export interface AnomaliesLogger {
  debug(obj: object, msg: string): void;
  warn(obj: object, msg: string): void;
}

/** SC-5: the only log objects; no field can hold a record text. */
export type AnomaliesLog =
  | {
      readonly event: 'anomalies-computed';
      readonly intents: number;
      readonly items: number;
      readonly high: number;
      readonly ms: number;
      readonly readState: AnomalyReadState;
    }
  | { readonly event: 'anomalies-retry-exhausted'; readonly attempts: number }
  | { readonly event: 'anomalies-asof-fallback' };

/** The part of U4's DecisionIndex this unit uses (C63; IndexSlot has this shape). */
export interface AnomaliesDecisionsDoor {
  view(): Promise<{
    readonly snapshotId: string;
    readonly mappingVersion: number;
    scopeRuns(intentKeys?: Iterable<string>): readonly StageRun[];
    scopeEvents(intentKeys?: Iterable<string>): readonly DecisionEvent[];
    timeline(intentKey: string): { readonly checklist: readonly StageChecklistItem[] } | null;
  }>;
}

/** The part of U3's C11 door this unit uses. */
export interface AnomaliesDirectoryDoor {
  listIntents(): Promise<
    readonly {
      readonly intentKey: string;
      readonly spaceKey: string;
      readonly spaceName: string;
      readonly label: string;
      readonly status: string;
    }[]
  >;
}

/** The part of U5's CostLedger this unit uses (whole-life cents of the listed intents). */
export interface AnomaliesCostDoor {
  intentCosts(keys: readonly string[]): Promise<{
    readonly items: readonly {
      readonly intentKey: string;
      readonly cents: number | null;
      readonly hasUnpriced: boolean;
    }[];
    readonly view: { readonly snapshot: { readonly snapshotId: string } };
  }>;
}

/** The part of U9's TraceIndex this unit uses (its list summary). */
export interface AnomaliesTraceDoor {
  list(): Promise<{
    readonly rows: readonly {
      readonly intentKey: string;
      readonly hasTrace: boolean;
      readonly brokenCount: number;
      readonly traceState?: string;
    }[];
    readonly snapshot: { readonly snapshotId: string };
  }>;
}

export interface AnomalyServiceOptions {
  readonly store: SnapshotStore;
  readonly directory: AnomaliesDirectoryDoor;
  readonly decisions: AnomaliesDecisionsDoor;
  readonly cost: AnomaliesCostDoor;
  readonly trace: AnomaliesTraceDoor;
  /** demo-guide.json anomalyAsOf (U7 loadAnomalyAsOf through main.ts); null = none. */
  readonly sampleAsOf: Promise<string | null>;
  readonly logger?: AnomaliesLogger;
}

export interface AnomaliesAnswer {
  readonly data: AnomalyList;
  readonly snapshot: Snapshot;
}

/** NFR6.323: the 409 after five snapshot mismatches. */
export class AnomaliesRetryError extends HttpError {
  constructor() {
    super(409, 'READ_IN_PROGRESS');
  }
}

/** A scope key this snapshot does not carry (404, before any door is read). */
export class AnomaliesNotFoundError extends HttpError {
  constructor() {
    super(404, 'NOT_FOUND');
  }
}

/** The C48 scope parameter: none (organization), a space key or an intent key. */
export type AnomalyScopeQuery =
  | { readonly kind: 'org' }
  | { readonly kind: 'space'; readonly key: string }
  | { readonly kind: 'intent'; readonly key: string };

const RETRY_ATTEMPTS = 5;
const PLUGIN_KINDS: ReadonlySet<string> = new Set(['plugin-folder', 'demo-plugin-folder']);
/** Issues that are not a failed read (BR322.3 counts the read problems only). */
const NOT_READ_PROBLEMS: ReadonlySet<string> = new Set(['duplicate-project', 'duplicate-intent']);

/** performance-design.md section 2: the one list key. */
export const memoKeyOf = (
  snapshotId: string,
  mappingVersion: number,
  dataMode: string,
  asOf: string,
): string => [snapshotId, mappingVersion, dataMode, asOf].join('|');

/**
 * U33 (performance-design.md section 2): the instant in one form before it goes into the key -
 * its milliseconds - so `...T00:00:00Z` and `...T00:00:00.000Z` are one key. An unreadable value
 * stays as it is.
 */
export const asOfKeyOf = (asOf: string): string => {
  const ms = Date.parse(asOf);
  return Number.isNaN(ms) ? asOf : String(ms);
};

/** U33: lists held at once - the same snapshot at two reference instants. */
export const MEMO_SLOTS = 2;

/** U33 (BR331.4): the briefing passes its reference instant (asOfHour). */
export interface AnomalyQueryOptions {
  readonly asOf?: string;
}

interface Memo {
  readonly key: string;
  readonly snapshotId: string;
  readonly index: ScopeIndex;
  /** U43 (BR432.1, PD-1): the status group counts per space, from the same directory list. */
  readonly spaceCounts: ReadonlyMap<string, SpaceCount>;
  /** U43 (BR431.1): the intents in the status group in-progress. */
  readonly inProgressKeys: ReadonlySet<string>;
  /** U43 (PD-1): the C49 items of this list, worked out on the first /anomalies/spaces. */
  statuses: readonly SpaceStatus[] | null;
}

/** U43 (C49): the team status answer and the snapshot it was made from. */
export interface SpaceStatusesAnswer {
  readonly data: SpaceStatusList;
  readonly snapshot: Snapshot;
}

/** The list of one attempt with the snapshot it belongs to (both checked to be current). */
interface Held {
  readonly memo: Memo;
  readonly snapshot: Snapshot;
}

type View = Awaited<ReturnType<AnomaliesDecisionsDoor['view']>>;
type Listed = Awaited<ReturnType<AnomaliesDirectoryDoor['listIntents']>>[number];

function groupBy<T extends { readonly intentKey: string }>(items: readonly T[]): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const item of items) {
    const bucket = out.get(item.intentKey);
    if (bucket === undefined) out.set(item.intentKey, [item]);
    else bucket.push(item);
  }
  return out;
}

/** BR321.1/321.2/321.8 facts of the runs of one intent. */
function runFactsOf(runs: readonly StageRun[], waitingStages: ReadonlySet<string>): RunFacts[] {
  return runs.map((r) => {
    const open = r.completedAt === null;
    return {
      stage: r.stage,
      unit: r.unit,
      startedAt: r.startedAt,
      completedAt: r.completedAt,
      awaitingApproval: open && (r.outcome === 'awaiting-approval' || waitingStages.has(r.stage)),
      awaitingSince: r.awaitingApprovalAt,
      closedWaits: r.waitIntervals.flatMap((w) =>
        w.end === null ? [] : [{ start: w.start, end: w.end }],
      ),
    };
  });
}

/** BR321.3, BR321.6, BR321.7 facts of the events of one intent (one pass). */
function eventFactsOf(events: readonly DecisionEvent[]) {
  const changes = new Map<string, StageCount>();
  let unnamedApprovals = 0;
  const findings: FindingFacts[] = [];
  for (const e of events) {
    if (isHumanDecision(e) && e.letter === 'R') {
      const key = `${e.stage}@${e.unit ?? ''}`;
      const held = changes.get(key);
      changes.set(key, { stage: e.stage, unit: e.unit, count: (held?.count ?? 0) + 1 });
    }
    if (isHumanDecision(e) && e.letter === 'A' && e.personBasis === 'unresolved')
      unnamedApprovals += 1;
    if (e.kind !== 'approved') continue;
    const base = { stage: e.stage, unit: e.unit, occurredAt: e.occurredAt, eventId: e.eventId };
    for (const d of e.findingDispositions) {
      findings.push({ ...base, findingId: d.findingId, status: d.status, severity: d.severity });
    }
    if (e.dispositionsRaw !== null && e.findingDispositions.length === 0) {
      findings.push({ ...base, findingId: `raw:${e.eventId}`, status: null, severity: null });
    }
  }
  return { changeRequests: [...changes.values()], unnamedApprovals, findings };
}

/** The SC-5 log line (one place, one type). */
function logLine(logger: AnomaliesLogger | undefined, line: AnomaliesLog): void {
  if (line.event === 'anomalies-computed') logger?.debug(line, line.event);
  else logger?.warn(line, line.event);
}

export class AnomalyService {
  private readonly options: AnomalyServiceOptions;
  /**
   * U33 (performance-design.md section 2): up to two held lists by key, the most recently used
   * last (Map insertion order). Both always belong to one snapshot: a list of another snapshot
   * id is dropped before a new one goes in.
   */
  private readonly memos = new Map<string, Memo>();
  /**
   * U43 (performance-design.md PD-1): the computation running for a list key. A request that
   * finds no held list but a running computation of the same key waits for it instead of
   * starting another, so /anomalies and /anomalies/spaces at once judge once (one build, one
   * log line, one door read each). Removed when it ends, only while it is still that entry.
   */
  private readonly pending = new Map<string, Promise<Memo | typeof RETRY>>();
  /** How many organization lists were computed (cache and perf tests). */
  builds = 0;

  constructor(options: AnomalyServiceOptions) {
    this.options = options;
  }

  /** The most recently used held list. */
  private get latest(): Memo | null {
    let last: Memo | null = null;
    for (const memo of this.memos.values()) last = memo;
    return last;
  }

  /** The snapshot id of the held list, or null (tests: never an older snapshot's list). */
  get memoSnapshotId(): string | null {
    return this.latest?.snapshotId ?? null;
  }

  /** The held organization list, before the answer limit (perf tests count its kinds). */
  get memoList(): readonly DetectedAnomaly[] {
    return (this.latest?.index.all ?? []) as readonly DetectedAnomaly[];
  }

  /** U33: how many lists are held (at most MEMO_SLOTS). */
  get memoCount(): number {
    return this.memos.size;
  }

  /** Drops the held lists (cold-path tests). */
  clearMemo(): void {
    this.memos.clear();
  }

  /** The current snapshot, for the answer envelope's meta. */
  get snapshot(): Snapshot {
    return this.options.store.get();
  }

  /** Marks a held list as the most recently used one. */
  private touch(memo: Memo): void {
    this.memos.delete(memo.key);
    this.memos.set(memo.key, memo);
  }

  /** Keeps a new list: other snapshots' lists out, then the least recently used beyond two. */
  private keep(memo: Memo): void {
    for (const [key, held] of this.memos) {
      if (held.snapshotId !== memo.snapshotId) this.memos.delete(key);
    }
    this.touch(memo);
    while (this.memos.size > MEMO_SLOTS) this.memos.delete(this.memos.keys().next().value!);
  }

  /**
   * C48 GET /anomalies for one scope. U33 (BR331.4): `options.asOf` judges as of that instant
   * (the briefing's asOfHour); without it the reference instant is the sample one or readAt.
   */
  async anomalies(
    scope: AnomalyScopeQuery,
    options: AnomalyQueryOptions = {},
  ): Promise<AnomaliesAnswer> {
    const sampleAsOf = await this.options.sampleAsOf;
    return this.stable(() => this.attempt(scope, sampleAsOf, options.asOf));
  }

  /**
   * U43 C49 GET /anomalies/spaces (BR431-BR435.3, RD-1): every space of the snapshot with its
   * counts, its first anomaly and its stale flag, from the same held list as GET /anomalies (the
   * reference instant of the organization list). The items are worked out once per held list.
   * U44 (performance-design.md PD-2, BR442.3): `options.asOf` works them out at that instant (the
   * org briefing's asOfHour) from that instant's held list - the one GET /anomalies with the same
   * `asOf` uses, so the two judge once; without it nothing changes.
   */
  async spaceStatuses(options: AnomalyQueryOptions = {}): Promise<SpaceStatusesAnswer> {
    const sampleAsOf = await this.options.sampleAsOf;
    return this.stable(async () => {
      const held = await this.held(this.options.store.get(), sampleAsOf, options.asOf);
      if (held === RETRY) return RETRY;
      const { memo, snapshot } = held;
      memo.statuses ??= spaceStatusesOf({
        spaces: spaceRefsOf(snapshot),
        spaceCounts: memo.spaceCounts,
        index: memo.index,
        inProgressKeys: memo.inProgressKeys,
        staleProjects: new Set(staleAsOfByProject(snapshot).keys()),
      });
      return { data: { items: memo.statuses }, snapshot };
    });
  }

  /** NFR6.323: five attempts, then the logged 409 (both routes). */
  private stable<T>(attempt: () => Promise<T | typeof RETRY>): Promise<T> {
    return withStableSnapshot(attempt, {
      maxAttempts: RETRY_ATTEMPTS,
      exhausted: () => {
        logLine(this.options.logger, {
          event: 'anomalies-retry-exhausted',
          attempts: RETRY_ATTEMPTS,
        });
        return new AnomaliesRetryError();
      },
    });
  }

  private async attempt(
    scope: AnomalyScopeQuery,
    sampleAsOf: string | null,
    given: string | undefined,
  ) {
    const first = this.options.store.get();
    // A scope key this snapshot does not carry is 404 before any door is read.
    const place = placeOf(first, scope);
    const held = await this.held(first, sampleAsOf, given);
    if (held === RETRY) return RETRY;
    return this.answer(held.memo.index, scope, place, held.snapshot);
  }

  /**
   * The held list of the key of `first` - kept, being computed by another request (U43 PD-1:
   * waited for, not started again) or computed here - checked against the current snapshot after
   * the wait: a list of another snapshot id is RETRY, so a waiter checks too.
   */
  private async held(
    first: Snapshot,
    sampleAsOf: string | null,
    given: string | undefined,
  ): Promise<Held | typeof RETRY> {
    const id = first.snapshotId;
    const view = await this.options.decisions.view();
    const asOf =
      given ?? (first.dataMode === 'demo' && sampleAsOf !== null ? sampleAsOf : first.readAt);
    const key = memoKeyOf(id, view.mappingVersion, first.dataMode, asOfKeyOf(asOf));
    let memo: Memo | typeof RETRY;
    const kept = this.memos.get(key);
    if (kept !== undefined) {
      this.touch(kept);
      memo = kept;
    } else {
      const fellBack = given === undefined && first.dataMode === 'demo' && sampleAsOf === null;
      memo = await this.shared(key, () => this.compute({ key, id, view, asOf, fellBack }));
    }
    const snapshot = this.options.store.get();
    if (memo === RETRY || memo.snapshotId !== id) return RETRY;
    if (snapshot.snapshotId !== id || view.snapshotId !== id) return RETRY;
    return { memo, snapshot };
  }

  /** U43 (PD-1): one running computation per key; the entry goes when it ends (still that one). */
  private async shared(
    key: string,
    start: () => Promise<Memo | typeof RETRY>,
  ): Promise<Memo | typeof RETRY> {
    const running = this.pending.get(key);
    if (running !== undefined) return running;
    const work = start();
    this.pending.set(key, work);
    try {
      return await work;
    } finally {
      if (this.pending.get(key) === work) this.pending.delete(key);
    }
  }

  /** The organization list of one key: the doors, the pure judgement, the index (one build). */
  private async compute(read: {
    readonly key: string;
    readonly id: string;
    readonly view: View;
    readonly asOf: string;
    readonly fellBack: boolean;
  }): Promise<Memo | typeof RETRY> {
    const { store, directory, cost, trace } = this.options;
    const { key, id, view, asOf } = read;
    const listed = await directory.listIntents();
    const inFlight = listed.filter((i) => {
      const group = toStatusGroup(i.status);
      return group !== 'complete' && group !== 'archived';
    });
    const costs = await cost.intentCosts(inFlight.map((i) => i.intentKey));
    const traced = await trace.list();
    // From here to the return there is no await.
    const snapshot = store.get();
    if (
      snapshot.snapshotId !== id ||
      view.snapshotId !== id ||
      costs.view.snapshot.snapshotId !== id ||
      traced.snapshot.snapshotId !== id
    ) {
      return RETRY;
    }
    if (read.fellBack) logLine(this.options.logger, { event: 'anomalies-asof-fallback' });
    const started = performance.now();
    const input = inputOf({ snapshot, asOf, view, inFlight, costs, traced });
    const all = detectAnomalies(input);
    const index = indexOf(all, new Map(inFlight.map((i) => [i.intentKey, i.spaceKey])));
    this.builds += 1;
    const memo: Memo = { key, snapshotId: id, index, ...spaceCountsOf(listed), statuses: null };
    // NFR1.327: only the current snapshot's list is kept.
    if (store.get().snapshotId === id) this.keep(memo);
    const orgState = readStateOf(
      { kind: 'org' },
      sourcesOf(snapshot),
      issuesOf(snapshot),
      stillReadingOf(snapshot),
    );
    let high = 0;
    for (const a of all) if (a.severity === 'high') high += 1;
    logLine(this.options.logger, {
      event: 'anomalies-computed',
      intents: inFlight.length,
      items: all.length,
      high,
      ms: Math.round(performance.now() - started),
      readState: orgState,
    });
    return memo;
  }

  private answer(
    index: ScopeIndex,
    scope: AnomalyScopeQuery,
    place: { readonly ref: AnomalyScopeRef; readonly place: ScopePlace },
    snapshot: Snapshot,
  ): AnomaliesAnswer {
    const readState = readStateOf(
      place.place,
      sourcesOf(snapshot),
      issuesOf(snapshot),
      stillReadingOf(snapshot),
    );
    const key: ScopeKey = scope;
    return { data: answerOf(place.ref, filterScope(index, key), readState), snapshot };
  }
}

/** The scope's label and where its records are; unknown keys throw 404 (lookupKey). */
function placeOf(
  snapshot: Snapshot,
  scope: AnomalyScopeQuery,
): { readonly ref: AnomalyScopeRef; readonly place: ScopePlace } {
  if (scope.kind === 'org') return { ref: { kind: 'org' }, place: { kind: 'org' } };
  if (scope.kind === 'space') {
    const space = lookupKey(snapshot.index.spaceByKey, scope.key);
    if (space === undefined) throw new AnomaliesNotFoundError();
    return {
      ref: { kind: 'space', key: space.spaceKey, label: space.name },
      place: { kind: 'space', projectKey: space.projectKey, spaceName: space.name },
    };
  }
  const intent = lookupKey(snapshot.index.intentByKey, scope.key);
  if (intent === undefined) throw new AnomaliesNotFoundError();
  return {
    ref: { kind: 'intent', key: intent.intentKey, label: intent.label },
    place: {
      kind: 'intent',
      projectKey: intent.projectKey,
      spaceName: intent.spaceName,
      dirName: intent.intentKey.slice(intent.spaceKey.length + 1),
    },
  };
}

/** The workspace sources of the snapshot (plugin folders hold no intents). */
function sourcesOf(snapshot: Snapshot): SourceFacts[] {
  return snapshot.sources
    .filter((s) => !PLUGIN_KINDS.has(s.kind))
    .map((s) => ({ sourceId: s.sourceId, status: s.status, projectKey: s.projectKey }));
}

/** U31: some source is still being read with no data in the snapshot yet (first real read). */
function stillReadingOf(snapshot: Snapshot): boolean {
  return (snapshot.readingWithoutData ?? []).length > 0;
}

/** The read problems of the workspace sources (BR322.3). */
function issuesOf(snapshot: Snapshot): IssueFacts[] {
  const workspaceSources = new Set(sourcesOf(snapshot).map((s) => s.sourceId));
  return snapshot.issues.filter(
    (i) => workspaceSources.has(i.sourceId) && !NOT_READ_PROBLEMS.has(i.reason),
  );
}

/**
 * U31 (BR316.1, BR316.2): the lastGoodAt of every stale project, through the source whose
 * workspace gives that project's records in the snapshot (the snapshot's freshness rows).
 */
function staleAsOfByProject(snapshot: Snapshot): Map<string, string> {
  const bySource = staleAsOfBySource(snapshot.freshness ?? []);
  const out = new Map<string, string>();
  for (const ws of snapshot.workspaces) {
    const at = bySource.get(ws.sourceId);
    if (at !== undefined) out.set(ws.projectKey, at);
  }
  return out;
}

const staleField = (at: string | undefined): { staleAsOf?: string } =>
  at === undefined ? {} : { staleAsOf: at };

/** The spaces of the snapshot with their deferred-backlog rows (C60). */
function spacesOf(snapshot: Snapshot): SpaceFacts[] {
  const stale = staleAsOfByProject(snapshot);
  const out: SpaceFacts[] = [];
  for (const ws of snapshot.workspaces) {
    for (const space of ws.spaces) {
      const spaceKey = `${ws.projectKey}/${space.name}`;
      if (lookupKey(snapshot.index.spaceByKey, spaceKey) === undefined) continue;
      out.push({
        spaceKey,
        label: space.name,
        decisionRows: space.decisionRows ?? [],
        ...staleField(stale.get(ws.projectKey)),
      });
    }
  }
  return out;
}

/**
 * U43 (BR432.1, BR431.1): the in-progress and complete counts per space and the in-progress
 * intent keys, from the whole directory list the judgement read (archived and other in neither).
 */
function spaceCountsOf(listed: readonly Listed[]): {
  spaceCounts: Map<string, SpaceCount>;
  inProgressKeys: Set<string>;
} {
  const spaceCounts = new Map<string, SpaceCount>();
  const inProgressKeys = new Set<string>();
  for (const i of listed) {
    const group = toStatusGroup(i.status);
    if (group !== 'in-progress' && group !== 'complete') continue;
    const held = spaceCounts.get(i.spaceKey) ?? { inProgress: 0, completed: 0 };
    if (group === 'in-progress') inProgressKeys.add(i.intentKey);
    spaceCounts.set(i.spaceKey, {
      inProgress: held.inProgress + (group === 'in-progress' ? 1 : 0),
      completed: held.completed + (group === 'complete' ? 1 : 0),
    });
  }
  return { spaceCounts, inProgressKeys };
}

/** U43 (BR434.1, PD-1): every space of the snapshot, intents or not, with its project. */
function spaceRefsOf(snapshot: Snapshot): SpaceRef[] {
  const out: SpaceRef[] = [];
  const seen = new Set<string>();
  for (const ws of snapshot.workspaces) {
    for (const space of ws.spaces) {
      const spaceKey = `${ws.projectKey}/${space.name}`;
      // One card per space key (a duplicate project's second copy adds none). A space the U3
      // directory list (snapshot.index.spaceByKey) does not hold has no team page (U3 answers
      // 404), so it gets no card: the same guard as spacesOf (C60). Both lists come from one
      // read, so this only stops a card linking to a missing page (code review Minor 4).
      if (seen.has(spaceKey) || lookupKey(snapshot.index.spaceByKey, spaceKey) === undefined) {
        continue;
      }
      seen.add(spaceKey);
      out.push({ spaceKey, label: space.name, projectKey: ws.projectKey });
    }
  }
  return out;
}

/** The checklist stages waiting for approval (`?`) of one intent. */
function waitingStagesOf(view: View, intentKey: string): Set<string> {
  const checklist = view.timeline(intentKey)?.checklist ?? [];
  return new Set(checklist.filter((c) => c.mark === '?').map((c) => c.stage));
}

/** Builds the pure judgement's input from the door answers (synchronous). */
function inputOf(read: {
  readonly snapshot: Snapshot;
  readonly asOf: string;
  readonly view: View;
  readonly inFlight: readonly Listed[];
  readonly costs: Awaited<ReturnType<AnomaliesCostDoor['intentCosts']>>;
  readonly traced: Awaited<ReturnType<AnomaliesTraceDoor['list']>>;
}): AnomalyInput {
  const { view, inFlight } = read;
  const keys = inFlight.map((i) => i.intentKey);
  const runs = groupBy(view.scopeRuns(keys));
  const events = groupBy(view.scopeEvents(keys));
  const costs = new Map(read.costs.items.map((c) => [c.intentKey, c]));
  const traces = new Map(read.traced.rows.map((r) => [r.intentKey, r]));
  const stale = staleAsOfByProject(read.snapshot);
  const projectOf = (spaceKey: string): string | undefined =>
    lookupKey(read.snapshot.index.spaceByKey, spaceKey)?.projectKey;
  const intents: IntentFacts[] = inFlight.map((i) => {
    const dirName = i.intentKey.slice(i.spaceKey.length + 1);
    const cost = costs.get(i.intentKey);
    const row = traces.get(i.intentKey);
    const noTrace =
      row === undefined ||
      !row.hasTrace ||
      row.traceState === 'none' ||
      row.traceState === 'not-yet';
    return {
      intentKey: i.intentKey,
      spaceKey: i.spaceKey,
      label: i.label,
      stateLocation: `aidlc/spaces/${i.spaceName}/intents/${dirName}/aidlc-state.md`,
      runs: runFactsOf(runs.get(i.intentKey) ?? [], waitingStagesOf(view, i.intentKey)),
      ...eventFactsOf(events.get(i.intentKey) ?? []),
      costCents: cost?.cents ?? null,
      costHasUnpriced: cost?.hasUnpriced ?? false,
      brokenTraceLinks: noTrace ? null : row.brokenCount,
      // U31 (BR316.1): a stale source's intents are judged as of its last good read.
      ...staleField(stale.get(projectOf(i.spaceKey) ?? '')),
    };
  });
  return { asOf: read.asOf, intents, spaces: spacesOf(read.snapshot) };
}
