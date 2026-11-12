// U4 event index (performance-design.md NFR1.35-NFR1.39, NFR1.44; reliability-design.md
// NFR6.35). One slot keyed (snapshotId, mapping version) holds every intent's timeline in one
// Map. Each request:
//   1. awaits C11 peopleView() (U3's people state: key + synchronous resolver);
//   2. checks that the U2 snapshot is still the one that state was built from (else retries);
//   3. looks the key up; on a miss a new, empty slot is made for that key;
//   4. builds what it needs synchronously with the slot's own resolver.
// Nothing awaits between 2 and 4, and a slot only ever builds with the resolver of its own key,
// so an old key never holds new names (and the other way round). A detail request builds only
// its intent; the first search or totals request fills the same Map with every intent and adds
// the newest-first point list, the search texts and the per-intent sums. A new key drops the
// old slot whole. U12 (C20) adds scopeRuns / scopeEvents: every intent's runs and events joined
// once per slot for the dashboard hero numbers (nothing else changes).
import {
  HUMAN_DECISION_LETTERS,
  UNRESOLVED_PERSON_PREFIX,
  type DecisionEvent,
  type DecisionLetter,
  type StageRun,
  type Totals,
} from '../../shared/contracts/index.ts';
import { intentTotal } from '../../shared/time-rules/index.ts';
import { CLAUDE_HARNESS_DIR } from '../record-reader/index.ts';
import { RETRY, withStableSnapshot, type Snapshot, type SnapshotStore } from '../snapshot/index.ts';
import type { DirectoryQuery, PeopleView } from '../u3-hierarchy-people/directory.ts';
import { buildTimeline } from './timeline/build.ts';
import type { Timeline, TimelineIntent, TimelineLogger } from './timeline/types.ts';

// U8 (performance-design.md NFR1.63): the timeline type, for units that read IndexSlot.timeline().
export type { Timeline } from './timeline/types.ts';

/** NFKC + lower case (BR32.1): search compares with includes on these texts only. */
export const normalizeText = (text: string): string => text.normalize('NFKC').toLowerCase();

/** YYYY-MM-DD of an instant in a time zone (en-CA formats dates that way, NFR8.4). */
function localDateFormatter(timeZone: string): (iso: string) => string {
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return (iso) => format.format(Date.parse(iso));
}

export interface IntentAggregate {
  readonly elapsedHours: number;
  readonly waitHours: number;
  readonly humanDecisions: number;
  readonly aiReviews: number;
  readonly participants: ReadonlySet<string>;
}

export interface FullIndex {
  /** Point events (a letter), newest first, ties by eventId (BR32.1). */
  readonly points: readonly DecisionEvent[];
  /** Normalized search text of each point (same positions). */
  readonly searchTexts: readonly string[];
  /** Local date (YYYY-MM-DD) of each point (same positions). */
  readonly localDates: readonly string[];
  readonly aggregates: ReadonlyMap<string, IntentAggregate>;
}

/** BR33.2: human decisions are the person's A, R and a points (autonomous ones excluded). */
export const isHumanDecision = (e: DecisionEvent): boolean =>
  e.actorKind === 'human' &&
  e.letter !== null &&
  HUMAN_DECISION_LETTERS.includes(e.letter) &&
  e.subkind !== 'autonomous';

export function aggregateOf(timeline: Timeline, now: number): IntentAggregate {
  const total = intentTotal(timeline.runs, now);
  let humanDecisions = 0;
  let aiReviews = 0;
  const participants = new Set<string>();
  for (const e of timeline.events) {
    if (isHumanDecision(e)) humanDecisions += 1;
    if (e.letter === 'RV') aiReviews += 1;
    if (e.actorKind === 'human' && e.letter !== null) participants.add(e.personKey);
  }
  return { ...total, humanDecisions, aiReviews, participants };
}

/** BR33.1: totals of a set of intents (participants are counted once across the set). */
export function sumAggregates(
  aggregates: ReadonlyMap<string, IntentAggregate>,
  intentKeys: Iterable<string>,
): Totals {
  let elapsedHours = 0;
  let waitHours = 0;
  let humanDecisions = 0;
  let aiReviews = 0;
  const people = new Set<string>();
  for (const key of intentKeys) {
    const a = aggregates.get(key);
    if (!a) continue;
    elapsedHours += a.elapsedHours;
    waitHours += a.waitHours;
    humanDecisions += a.humanDecisions;
    aiReviews += a.aiReviews;
    for (const p of a.participants) people.add(p);
  }
  let unresolved = 0;
  for (const p of people) if (p.startsWith(UNRESOLVED_PERSON_PREFIX)) unresolved += 1;
  return {
    elapsedHours,
    waitHours,
    humanDecisions,
    aiReviews,
    participants: people.size,
    unresolvedParticipants: unresolved,
  };
}

function searchTextOf(e: DecisionEvent): string {
  const parts = [e.questionText, e.answerText, e.feedback, e.reviewer, e.displayName];
  for (const d of e.findingDispositions) parts.push(d.status, d.note);
  return normalizeText(parts.filter((p): p is string => p !== null && p !== '').join('\n'));
}

/** Snapshot intents by key (C2 key shapes: projectKey/space/folder). */
export function intentsOf(snapshot: Snapshot): Map<string, TimelineIntent> {
  const out = new Map<string, TimelineIntent>();
  for (const ws of snapshot.workspaces) {
    // U17 (BR129.1): the plugin stage nodes come from the `.claude` harness record of THIS
    // workspace - the one already in hand - and no other clone or harness is consulted. No
    // record, no nodes field or an unreadable graph (U15 gives no nodes then) = no attribution.
    const claude = ws.harnesses?.find((h) => h.harnessDir === CLAUDE_HARNESS_DIR);
    const pluginNodes = claude?.pluginStageNodes ?? [];
    for (const space of ws.spaces) {
      for (const record of space.intents) {
        const intentKey = `${ws.projectKey}/${space.name}/${record.dirName}`;
        out.set(intentKey, {
          intentKey,
          projectKey: ws.projectKey,
          record,
          rootPath: ws.rootPath,
          pluginNodes,
        });
      }
    }
  }
  return out;
}

export class IndexSlot {
  readonly snapshot: Snapshot;
  readonly mappingVersion: number;
  private readonly people: PeopleView;
  private readonly intents: Map<string, TimelineIntent>;
  private readonly timelines = new Map<string, Timeline>();
  private fullIndex: FullIndex | null = null;
  private allRuns: readonly StageRun[] | null = null;
  private allEvents: readonly DecisionEvent[] | null = null;
  private readonly options: DecisionIndexOptions;
  /** How many timelines were built (cache tests). */
  builds = 0;

  constructor(snapshot: Snapshot, people: PeopleView, options: DecisionIndexOptions) {
    this.snapshot = snapshot;
    this.mappingVersion = people.mappingVersion;
    this.people = people;
    this.options = options;
    this.intents = intentsOf(snapshot);
  }

  get snapshotId(): string {
    return this.snapshot.snapshotId;
  }

  hasIntent(intentKey: string): boolean {
    return this.intents.has(intentKey);
  }

  /** The intent's timeline (built on first use, synchronously); null for unknown keys. */
  timeline(intentKey: string): Timeline | null {
    const cached = this.timelines.get(intentKey);
    if (cached) return cached;
    const intent = this.intents.get(intentKey);
    if (!intent) return null;
    const built = buildTimeline(intent, this.people.resolve, {
      ...(this.options.logger ? { logger: this.options.logger } : {}),
    });
    this.builds += 1;
    this.timelines.set(intentKey, built);
    return built;
  }

  /** The whole index: every timeline (same Map), points, search texts and sums. */
  full(): FullIndex {
    if (this.fullIndex) return this.fullIndex;
    const now = this.options.now?.() ?? Date.now();
    const toLocal = localDateFormatter(
      this.options.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
    const points: DecisionEvent[] = [];
    const aggregates = new Map<string, IntentAggregate>();
    for (const key of this.intents.keys()) {
      const timeline = this.timeline(key);
      if (!timeline) continue;
      for (const e of timeline.events) if (e.letter !== null) points.push(e);
      aggregates.set(key, aggregateOf(timeline, now));
    }
    points.sort((a, b) =>
      a.occurredAt !== b.occurredAt
        ? a.occurredAt < b.occurredAt
          ? 1
          : -1
        : a.eventId < b.eventId
          ? -1
          : a.eventId > b.eventId
            ? 1
            : 0,
    );
    this.fullIndex = {
      points,
      searchTexts: points.map(searchTextOf),
      localDates: points.map((p) => toLocal(p.occurredAt)),
      aggregates,
    };
    return this.fullIndex;
  }

  /** The intent's sums (built from its own timeline when the full index is not made yet). */
  aggregate(intentKey: string): IntentAggregate | null {
    const known = this.fullIndex?.aggregates.get(intentKey);
    if (known) return known;
    const timeline = this.timeline(intentKey);
    return timeline ? aggregateOf(timeline, this.options.now?.() ?? Date.now()) : null;
  }

  /**
   * U12 (C20, performance-design.md section 2): every stage run of the given intents (unknown
   * keys are skipped), in snapshot intent order. Without keys: every intent of the slot, built
   * once and kept on the slot, so each call gives the same array. With keys: a new array that
   * is not kept. The run objects are the timelines' own (not copied).
   */
  scopeRuns(intentKeys?: Iterable<string>): readonly StageRun[] {
    if (intentKeys === undefined) {
      this.allRuns ??= this.collect(this.intents.keys(), (t) => t.runs);
      return this.allRuns;
    }
    return this.collect(intentKeys, (t) => t.runs);
  }

  /** U12 (C20): every decision event of the given intents, kept the same way as scopeRuns. */
  scopeEvents(intentKeys?: Iterable<string>): readonly DecisionEvent[] {
    if (intentKeys === undefined) {
      this.allEvents ??= this.collect(this.intents.keys(), (t) => t.events);
      return this.allEvents;
    }
    return this.collect(intentKeys, (t) => t.events);
  }

  private collect<T>(keys: Iterable<string>, pick: (t: Timeline) => readonly T[]): readonly T[] {
    const out: T[] = [];
    for (const key of keys) {
      const timeline = this.timeline(key);
      if (!timeline) continue;
      for (const item of pick(timeline)) out.push(item);
    }
    return out;
  }
}

export interface DecisionIndexOptions {
  readonly store: SnapshotStore;
  readonly directory: Pick<DirectoryQuery, 'peopleView'>;
  readonly logger?: TimelineLogger;
  /** Time zone of the search dates (tests); default this computer's (NFR8.4). */
  readonly timeZone?: string;
  /** Clock for open-run totals (tests); default Date.now. */
  readonly now?: () => number;
}

export class DecisionIndex {
  private slot: IndexSlot | null = null;
  readonly options: DecisionIndexOptions;
  /** How many slots were made (cache tests). */
  slots = 0;

  constructor(options: DecisionIndexOptions) {
    this.options = options;
  }

  /** Steps 1-3 of the request order above. Use the returned slot without awaiting first. */
  async view(): Promise<IndexSlot> {
    return withStableSnapshot(
      async () => {
        const people = await this.options.directory.peopleView();
        // From here to the return there is no await.
        const snapshot = this.options.store.get();
        if (snapshot.snapshotId !== people.snapshotId) return RETRY;
        const slot = this.slot;
        if (
          slot &&
          slot.snapshotId === snapshot.snapshotId &&
          slot.mappingVersion === people.mappingVersion
        ) {
          return slot;
        }
        const fresh = new IndexSlot(snapshot, people, this.options);
        this.slot = fresh;
        this.slots += 1;
        return fresh;
      },
      {
        exhausted: () =>
          new Error('the snapshot kept changing while the decision index was being built'),
      },
    );
  }
}

export interface SearchFilter {
  /** Normalized search words (NFKC, lower case). */
  readonly q?: string;
  readonly personId?: string;
  /** Intents of the organization / project / team filter (C11); undefined = all. */
  readonly intentKeys?: ReadonlySet<string>;
  readonly stage?: string;
  readonly kind?: DecisionLetter;
  readonly from?: string;
  readonly to?: string;
}

/** BR32.1: every point matching all conditions, newest first. `includes` only, no RegExp. */
export function searchPoints(full: FullIndex, filter: SearchFilter): DecisionEvent[] {
  const out: DecisionEvent[] = [];
  const { points, searchTexts, localDates } = full;
  for (let i = 0; i < points.length; i += 1) {
    const e = points[i]!;
    if (filter.kind !== undefined && e.letter !== filter.kind) continue;
    if (filter.personId !== undefined && e.personId !== filter.personId) continue;
    if (filter.stage !== undefined && e.stage !== filter.stage) continue;
    if (filter.intentKeys !== undefined && !filter.intentKeys.has(e.intentKey)) continue;
    const day = localDates[i]!;
    if (filter.from !== undefined && day < filter.from) continue;
    if (filter.to !== undefined && day > filter.to) continue;
    if (filter.q !== undefined && filter.q !== '' && !searchTexts[i]!.includes(filter.q)) continue;
    out.push(e);
  }
  return out;
}

export interface PageResult<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
}

/** One page of a list (C1 Meta.page). */
export function pageItems<T>(all: readonly T[], page: number, pageSize: number): PageResult<T> {
  const start = (page - 1) * pageSize;
  return { items: all.slice(start, start + pageSize), page, pageSize, total: all.length };
}

/** BR33.4: the latest human decisions (A, R, a). */
export function recentDecisions(full: FullIndex, limit: number): DecisionEvent[] {
  const out: DecisionEvent[] = [];
  for (const e of full.points) {
    if (out.length >= limit) break;
    if (isHumanDecision(e)) out.push(e);
  }
  return out;
}
