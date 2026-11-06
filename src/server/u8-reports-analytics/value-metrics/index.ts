// U12 ValueMetrics (C28, C19 GET /metrics/hero; BR88.1-BR88.7; performance-design.md 1-3,
// reliability-design.md 1-2, observability-design.md). A module of its own beside U8's
// ReportsAnalytics (whose answers and cache it never touches). It reads the clock once per
// request here and passes `now` to the pure weeks.ts / metrics.ts. Request order (like U8
// summary()):
//   weeks and lastDay from now -> id = store.get().snapshotId -> await U4 view() -> await U5
//   weekly() -> store, U4 and U5 ids all equal id? -> no await after that: compute.
// A mismatch starts over, at most 5 times, then HeroRetryError (409 READ_IN_PROGRESS).
// One cache entry keyed (snapshotId, mapping version, this week's Monday) keeps the seven
// finished weeks and references to what can still change the last week; the last week is
// computed again on every request up to `now` (BR88.6).
import {
  HERO_WEEK_COUNT,
  type DecisionEvent,
  type HeroMetricsData,
  type StageRun,
} from '../../../shared/contracts/index.ts';
import { weekStartsOf, type WeekWindow } from '../../../shared/time-rules/index.ts';
import { HttpError } from '../../http/errors.ts';
import type { Snapshot, SnapshotStore } from '../../snapshot/index.ts';
import type { ReportLogger } from '../index.ts';
import {
  ALL_WEEKS,
  computeWeeks,
  emptyCounts,
  groupByRun,
  LAST_WEEK,
  lastWeekInputs,
  toHeroMetrics,
  withWeeks,
  type LastWeekInputs,
  type WeekCounts,
} from './metrics.ts';
import { heroWeeks, type HeroWeekWindow } from './weeks.ts';

const MAX_ATTEMPTS = 5;
/** observability-design.md: a computation share slower than this logs hero-slow (warn). */
export const SLOW_HERO_MS = 500;

/** The part of U4's DecisionIndex ValueMetrics uses (C20; IndexSlot has this shape). */
export interface HeroDecisionsDoor {
  view(): Promise<{
    readonly snapshotId: string;
    readonly mappingVersion: number;
    scopeRuns(): readonly StageRun[];
    scopeEvents(): readonly DecisionEvent[];
  }>;
}

/** The part of U5's CostLedger ValueMetrics uses (C20). */
export interface HeroCostDoor {
  weekly(
    weekStarts: readonly string[],
    lastDay: string,
  ): Promise<{
    readonly snapshotId: string;
    readonly hasCostEver: boolean;
    readonly weeks: readonly {
      readonly weekStart: string;
      readonly usdCents: number;
      readonly knownCount: number;
      readonly unknownCount: number;
    }[];
  }>;
}

export interface ValueMetricsOptions {
  readonly store: SnapshotStore;
  readonly decisions: HeroDecisionsDoor;
  readonly cost: HeroCostDoor;
  /** The server's time zone (U5 CostLedger.timeZone). */
  readonly timeZone: string;
  readonly logger?: ReportLogger;
  /** The clock (tests); default Date.now. */
  readonly now?: () => number;
  /** hero-slow limit of the computation share (tests); default 500 ms. */
  readonly slowMs?: number;
}

/** C28 scope(): every intent of the current data mode with its runs and events. */
export interface HeroScope {
  readonly intentKeys: readonly string[];
  readonly runs: readonly StageRun[];
  readonly events: readonly DecisionEvent[];
}

export interface HeroAnswer {
  readonly data: HeroMetricsData;
  readonly snapshot: Snapshot;
  /** The seven finished weeks came from the cache. */
  readonly cached: boolean;
  /** Milliseconds of the synchronous computation (after the last await). */
  readonly computeMs: number;
  readonly intents: number;
  readonly runs: number;
  readonly events: number;
}

/** The 409 after five snapshot mismatches (the route logs hero-retry-exhausted). */
export class HeroRetryError extends HttpError {
  constructor() {
    super(409, 'READ_IN_PROGRESS');
  }
}

/** The one cache entry (entities.md HeroCacheEntry). */
interface HeroCacheEntry {
  readonly key: string;
  readonly snapshotId: string;
  /** Weeks 0-6 (week 7 cells are 0 and never read). */
  readonly pastWeeks: WeekCounts;
  readonly pastCents: readonly number[];
  readonly lastWeek: LastWeekInputs;
}

const cacheKey = (snapshotId: string, mappingVersion: number, weekStart: string): string =>
  `${snapshotId}|${mappingVersion}|${weekStart}`;

export class ValueMetrics {
  private readonly options: ValueMetricsOptions;
  private cache: HeroCacheEntry | null = null;
  /** How many full (uncached) computations ran (cache tests). */
  builds = 0;

  constructor(options: ValueMetricsOptions) {
    this.options = options;
  }

  get timeZone(): string {
    return this.options.timeZone;
  }

  /** Cache entries held: 0 or 1 (NFR1.26). */
  get cacheSize(): number {
    return this.cache === null ? 0 : 1;
  }

  private now(): number {
    return this.options.now?.() ?? Date.now();
  }

  /** C28 weekWindow(endInstant): weekStartsOf(endInstant, server time zone, 8). */
  weekWindow(endInstant: number): WeekWindow[] {
    return weekStartsOf(endInstant, this.options.timeZone, HERO_WEEK_COUNT);
  }

  /** C28 scope(): one consistent U4 read of the whole current data mode. */
  async scope(): Promise<HeroScope> {
    const { store, decisions } = this.options;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const id = store.get().snapshotId;
      const slot = await decisions.view();
      const snapshot = store.get();
      if (snapshot.snapshotId !== id || slot.snapshotId !== id) continue;
      return {
        intentKeys: snapshot.intents.map((i) => i.intentKey),
        runs: slot.scopeRuns(),
        events: slot.scopeEvents(),
      };
    }
    throw new HeroRetryError();
  }

  /** C28 hero(now): the C19 data at `now` (the clock is read here when not given). */
  async hero(now: number = this.now()): Promise<HeroAnswer> {
    const { store, decisions, cost } = this.options;
    const { weeks, lastDay } = heroWeeks(now, this.options.timeZone);
    if (weeks.length !== HERO_WEEK_COUNT) throw new Error('hero weeks: the clock gave no instant');
    const thisWeek = (weeks[HERO_WEEK_COUNT - 1] as HeroWeekWindow).weekStart;
    const allStarts = weeks.map((w) => w.weekStart);
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const id = store.get().snapshotId;
      const slot = await decisions.view();
      const key = cacheKey(slot.snapshotId, slot.mappingVersion, thisWeek);
      // Held for this request: an entry of the same key holds the same values.
      const entry = this.cache?.key === key ? this.cache : null;
      const costAnswer = await cost.weekly(entry ? [thisWeek] : allStarts, lastDay);
      // From here to the return there is no await.
      const snapshot = store.get();
      if (snapshot.snapshotId !== id || slot.snapshotId !== id || costAnswer.snapshotId !== id) {
        continue;
      }
      const started = performance.now();
      const runs = slot.scopeRuns();
      const events = slot.scopeEvents();
      const data = entry
        ? this.fromCache(entry, weeks, now, costAnswer)
        : this.computeAll(key, id, { runs, events }, weeks, now, costAnswer);
      return {
        data,
        snapshot,
        cached: entry !== null,
        computeMs: Math.round(performance.now() - started),
        intents: snapshot.intents.length,
        runs: runs.length,
        events: events.length,
      };
    }
    throw new HeroRetryError();
  }

  private fromCache(
    entry: HeroCacheEntry,
    weeks: readonly HeroWeekWindow[],
    now: number,
    costAnswer: Awaited<ReturnType<HeroCostDoor['weekly']>>,
  ): HeroMetricsData {
    const last = computeWeeks(entry.lastWeek, weeks, now, LAST_WEEK);
    const counts = withWeeks(entry.pastWeeks, last, LAST_WEEK);
    const cents = [...entry.pastCents, costAnswer.weeks[0]?.usdCents ?? 0];
    return toHeroMetrics(counts, { hasCostEver: costAnswer.hasCostEver, cents }, weeks);
  }

  private computeAll(
    key: string,
    snapshotId: string,
    scope: { runs: readonly StageRun[]; events: readonly DecisionEvent[] },
    weeks: readonly HeroWeekWindow[],
    now: number,
    costAnswer: Awaited<ReturnType<HeroCostDoor['weekly']>>,
  ): HeroMetricsData {
    const inputs = { runs: scope.runs, runEvents: groupByRun(scope.events), events: scope.events };
    const counts = computeWeeks(inputs, weeks, now, ALL_WEEKS);
    const cents = weeks.map((_, i) => costAnswer.weeks[i]?.usdCents ?? 0);
    const data = toHeroMetrics(counts, { hasCostEver: costAnswer.hasCostEver, cents }, weeks);
    const entry: HeroCacheEntry = {
      key,
      snapshotId,
      // The last week's cells are dropped: they are computed again on every request.
      pastWeeks: withWeeks(counts, emptyCounts(), LAST_WEEK),
      pastCents: cents.slice(0, HERO_WEEK_COUNT - 1),
      lastWeek: lastWeekInputs(inputs, weeks, now),
    };
    this.builds += 1;
    // reliability-design.md 2: built whole first; an older snapshot's entry never goes in.
    if (this.options.store.get().snapshotId === entry.snapshotId) this.cache = entry;
    return data;
  }

  /**
   * observability-design.md: hero-built (debug) for every answer, hero-slow (warn) when the
   * computation share passed slowMs. Counts and times only - no names, values or amounts.
   */
  logAnswer(answer: HeroAnswer, routeMs: number): void {
    const line = {
      ms: routeMs,
      computeMs: answer.computeMs,
      cached: answer.cached,
      intents: answer.intents,
      runs: answer.runs,
      events: answer.events,
    };
    const { logger } = this.options;
    logger?.debug({ event: 'hero-built', ...line }, 'hero-built');
    if (answer.computeMs > (this.options.slowMs ?? SLOW_HERO_MS)) {
      logger?.warn({ event: 'hero-slow', ...line }, 'hero-slow');
    }
  }
}
