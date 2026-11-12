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
// U13 (C22, C23, C28 additions) adds trend(query) and activity(query, humanOnly) over the same
// clock, the U8 period rules and the AuditTimeSlot shared with ReportsAnalytics; scope() gains
// auditTimes. Their answers are kept per (snapshotId, from, to[, humanOnly]), the latest 8 of
// each kind, only for periods that ended before today; the hero cache is untouched.
// U25 (C19 extension, C47; BR231.1-BR231.6, BR232.1; performance-design.md section 1): hero()
// also computes the same eight weeks moved 56 days back (comparisonInstant, the server time
// zone's wall clock) with the same week and metric functions, and puts a delta on each metric.
// The comparison window's cost is a second U5 weekly() answer inside the same snapshot check;
// the cache entry gains that window's seven finished weeks and the inputs of its last week,
// which - like the current last week - is computed again on every request up to the
// comparison instant. The cache key is unchanged. trend() puts the good directions on its
// deltas before the answer is cached.
import {
  dateInZone,
  HERO_WEEK_COUNT,
  type ActivityHeatmap,
  type DecisionEvent,
  type HeroMetricsData,
  type ReportTrend,
  type StageRun,
} from '../../../shared/contracts/index.ts';
import { MS_PER_HOUR, weekStartsOf, type WeekWindow } from '../../../shared/time-rules/index.ts';
import { HttpError } from '../../http/errors.ts';
import {
  RETRY,
  withStableSnapshot,
  type Snapshot,
  type SnapshotStore,
} from '../../snapshot/index.ts';
import { AuditTimeSlot, intentsOf, organizationsOf, type TimelineSource } from '../calc/inputs.ts';
import {
  checkPeriodQuery,
  defaultPeriod,
  periodBounds,
  type PeriodQuery,
  type SamplePeriod,
} from '../calc/period.ts';
import {
  ReportInputError,
  ReportRetryError,
  type CoreMetrics,
  type CoreMetricWindow,
  type DirectoryDoor,
  type ReportLogger,
} from '../index.ts';
import { auditActivity, humanActivity } from './activity.ts';
import { withGoodDirections } from './good-direction.ts';
import { beforeInstant, comparisonInstant, withHeroDeltas } from './hero-delta.ts';
import { buildTrend, previousRange, trendWeeks, type TrendCost, type TrendSpan } from './trend.ts';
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

/**
 * U13 (C22, C23): the U4 door of trend() and activity() - one view slot that answers both the
 * U8 report reads (timeline per intent) and the hero reads (scopeEvents). U4's IndexSlot has
 * this shape; U8Options.decisions is this type.
 */
export interface ChartDecisionsDoor {
  view(): Promise<
    TimelineSource & {
      readonly mappingVersion: number;
      scopeRuns(): readonly StageRun[];
      scopeEvents(): readonly DecisionEvent[];
    }
  >;
}

/** U13: the U5 door of trend() (CostLedger.summary for level org; the cents with hasUnpriced). */
export interface ChartCostDoor {
  summary(query: { level: 'org'; from?: string; to?: string }): Promise<{
    readonly summary: TrendCost;
    readonly view: { readonly snapshot: { readonly snapshotId: string } };
  } | null>;
}

/** U13 (performance-design.md section 4): what trend() and activity() read. */
export interface ChartDoors {
  readonly decisions: ChartDecisionsDoor;
  readonly cost: ChartCostDoor;
  readonly directory: DirectoryDoor;
  /** U7 loadReportPeriod(): the sample reference period (the /reports/summary default). */
  readonly reportPeriod: Promise<SamplePeriod | null>;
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
  /** U13: the doors of trend() and activity(); without them those two throw. */
  readonly charts?: ChartDoors;
  /** U13: the audit-time slot shared with ReportsAnalytics (createU8); default one of its own. */
  readonly auditSlot?: AuditTimeSlot;
}

/** C28 scope(): every intent of the current data mode with its runs and events. */
export interface HeroScope {
  readonly intentKeys: readonly string[];
  readonly runs: readonly StageRun[];
  readonly events: readonly DecisionEvent[];
  /** U13 (C28 addition): ascending audit times per intentKey (calc/inputs.ts). */
  readonly auditTimes: ReadonlyMap<string, Float64Array>;
}

/** U13: the C22 answer of trend(). */
export interface TrendAnswer {
  readonly data: ReportTrend;
  readonly snapshot: Snapshot;
  readonly cached: boolean;
  readonly intents: number;
}

/** U13: the C23 answer of activity(). */
export interface ActivityAnswer {
  readonly data: ActivityHeatmap;
  readonly snapshot: Snapshot;
  readonly cached: boolean;
  readonly intents: number;
}

/** U13 (NFR1.41, NFR1.42): trend and activity answers kept each (the oldest drops first). */
export const CHART_CACHE_SIZE = 8;

/** U13: the two cached chart answers. */
export type ChartKind = 'trend' | 'activity';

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
  /** U25: weeks 0-6 of the comparison window (56 days back; week 7 cells are 0). */
  readonly prevPastWeeks: WeekCounts;
  readonly prevPastCents: readonly number[];
  /**
   * U25: the inputs that reach the comparison window's last week, cut to what started or
   * happened before that week's end (the current window's first week start) - fixed for one
   * cache key, while the comparison instant inside that week moves with now.
   */
  readonly prevLastWeek: LastWeekInputs;
}

/** U25: the comparison window of one request (BR231.1). */
interface ComparisonWindow {
  /** The comparison instant (the end of its last week for this request). */
  readonly at: number;
  readonly weeks: readonly HeroWeekWindow[];
  readonly lastDay: string;
}

type CostAnswer = Awaited<ReturnType<HeroCostDoor['weekly']>>;

/** U25: the two U5 weekly() answers of one request - current window, comparison window. */
interface HeroCosts {
  readonly current: CostAnswer;
  readonly previous: CostAnswer;
}

const sumCells = (cells: readonly number[]): number => cells.reduce((n, v) => n + v, 0);

/**
 * U23 (C44): the hero week cells of one window as the core numbers. The hours use the hero's
 * own MS_PER_HOUR conversion and are not rounded (BR211.2).
 */
const windowOf = (counts: WeekCounts): CoreMetricWindow => ({
  humanHours: sumCells(counts.waitMs) / MS_PER_HOUR,
  totalHours: sumCells(counts.elapsedMs) / MS_PER_HOUR,
  traced: sumCells(counts.traced),
  human: sumCells(counts.human),
});

const cacheKey = (snapshotId: string, mappingVersion: number, weekStart: string): string =>
  `${snapshotId}|${mappingVersion}|${weekStart}`;

export class ValueMetrics {
  private readonly options: ValueMetricsOptions;
  private cache: HeroCacheEntry | null = null;
  private readonly auditSlot: AuditTimeSlot;
  /** U13: trend and activity answers of one snapshot, by kind (cleared when it changes). */
  private chartCache: Record<ChartKind, Map<string, ReportTrend | ActivityHeatmap>> = {
    trend: new Map(),
    activity: new Map(),
  };
  private chartSnapshotId: string | null = null;
  /** How many full (uncached) computations ran (cache tests). */
  builds = 0;
  /** U13: how many trend / activity answers were computed (cache tests). */
  chartBuilds = 0;

  constructor(options: ValueMetricsOptions) {
    this.options = options;
    this.auditSlot = options.auditSlot ?? new AuditTimeSlot();
  }

  /** U13 (performance-design.md section 2): empties the trend and activity cache (tests). */
  clearCache(): void {
    this.chartCache = { trend: new Map(), activity: new Map() };
    this.chartSnapshotId = null;
  }

  /** U13: answers of one kind held (cache tests). */
  chartCacheSize(kind: ChartKind): number {
    return this.chartCache[kind].size;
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
    return withStableSnapshot(
      async () => {
        const id = store.get().snapshotId;
        const slot = await decisions.view();
        const snapshot = store.get();
        if (snapshot.snapshotId !== id || slot.snapshotId !== id) return RETRY;
        return {
          intentKeys: snapshot.intents.map((i) => i.intentKey),
          runs: slot.scopeRuns(),
          events: slot.scopeEvents(),
          auditTimes: this.auditSlot.get(snapshot),
        };
      },
      { exhausted: () => new HeroRetryError() },
    );
  }

  /** C28 hero(now): the C19 data at `now` (the clock is read here when not given). */
  async hero(now: number = this.now()): Promise<HeroAnswer> {
    const { store, decisions, cost } = this.options;
    const { weeks, lastDay } = heroWeeks(now, this.options.timeZone);
    if (weeks.length !== HERO_WEEK_COUNT) throw new Error('hero weeks: the clock gave no instant');
    const thisWeek = (weeks[HERO_WEEK_COUNT - 1] as HeroWeekWindow).weekStart;
    const allStarts = weeks.map((w) => w.weekStart);
    const prev = this.comparisonWindow(now, (weeks[0] as HeroWeekWindow).startMs);
    const prevLastStart = (prev.weeks[HERO_WEEK_COUNT - 1] as HeroWeekWindow).weekStart;
    const prevStarts = prev.weeks.map((w) => w.weekStart);
    return withStableSnapshot(
      async () => {
        const id = store.get().snapshotId;
        const slot = await decisions.view();
        const key = cacheKey(slot.snapshotId, slot.mappingVersion, thisWeek);
        // Held for this request: an entry of the same key holds the same values.
        const entry = this.cache?.key === key ? this.cache : null;
        // BR231.6: the comparison window's cost is a second answer of the same snapshot check.
        const [costAnswer, prevCostAnswer] = await Promise.all([
          cost.weekly(entry ? [thisWeek] : allStarts, lastDay),
          cost.weekly(entry ? [prevLastStart] : prevStarts, prev.lastDay),
        ]);
        // From here to the return there is no await.
        const snapshot = store.get();
        if (
          snapshot.snapshotId !== id ||
          slot.snapshotId !== id ||
          costAnswer.snapshotId !== id ||
          prevCostAnswer.snapshotId !== id
        ) {
          return RETRY;
        }
        const started = performance.now();
        const runs = slot.scopeRuns();
        const events = slot.scopeEvents();
        const costs: HeroCosts = { current: costAnswer, previous: prevCostAnswer };
        const data = entry
          ? this.fromCache(entry, weeks, now, prev, costs)
          : this.computeAll(key, id, { runs, events }, { weeks, now, prev }, costs);
        return {
          data,
          snapshot,
          cached: entry !== null,
          computeMs: Math.round(performance.now() - started),
          intents: snapshot.intents.length,
          runs: runs.length,
          events: events.length,
        };
      },
      { exhausted: () => new HeroRetryError() },
    );
  }

  /**
   * U23 (C44, BR211.2, BR215.1, BR216.2): the core numbers of the current 8-week window and of
   * the 8 weeks before it. The request order is hero()'s - read the id, await the U4 view,
   * compare, then compute synchronously - and the computation is metrics.ts over the hero's own
   * week windows, so nothing new judges or converts anything. Five mismatches: 409.
   * The hero cache is neither read nor written here (this answer spans two windows).
   */
  /** U23 (C44): the week component of the hero cache key at `now` (see CoreMetricsDoor). */
  currentWeekStart(now: number): string {
    const { weeks } = heroWeeks(now, this.options.timeZone);
    return weeks.length === HERO_WEEK_COUNT
      ? (weeks[HERO_WEEK_COUNT - 1] as HeroWeekWindow).weekStart
      : '';
  }

  async coreMetrics(now: number = this.now()): Promise<CoreMetrics> {
    const { store, decisions, timeZone } = this.options;
    const { weeks, lastDay } = heroWeeks(now, timeZone);
    if (weeks.length !== HERO_WEEK_COUNT) {
      throw new Error('core metrics: the clock gave no instant');
    }
    const first = (weeks[0] as HeroWeekWindow).startMs;
    // The window before the current one: the same eight-week length, ending one millisecond
    // before the current window starts, so the two never overlap (BR216.2).
    const earlier = heroWeeks(first - 1, timeZone);
    return withStableSnapshot(
      async () => {
        const id = store.get().snapshotId;
        const slot = await decisions.view();
        // From here to the return there is no await.
        if (store.get().snapshotId !== id || slot.snapshotId !== id) return RETRY;
        const events = slot.scopeEvents();
        const inputs = { runs: slot.scopeRuns(), runEvents: groupByRun(events), events };
        const current = computeWeeks(inputs, weeks, now, ALL_WEEKS);
        const previous =
          earlier.weeks.length === HERO_WEEK_COUNT
            ? computeWeeks(inputs, earlier.weeks, first - 1, ALL_WEEKS)
            : emptyCounts();
        return {
          snapshotId: id,
          from: (weeks[0] as HeroWeekWindow).weekStart,
          to: lastDay,
          current: windowOf(current),
          previous: windowOf(previous),
        };
      },
      { exhausted: () => new HeroRetryError() },
    );
  }

  /**
   * U25 (BR231.1): the comparison window of `now` - the hero weeks at the comparison instant
   * (the same wall-clock time 56 days back, never past the current window's start - 1 ms).
   * hero() has checked that `now` gave eight weeks, so the comparison instant is a number and
   * gives eight weeks too.
   */
  private comparisonWindow(now: number, firstWeekStartMs: number): ComparisonWindow {
    const at = comparisonInstant(now, this.options.timeZone, firstWeekStartMs);
    return { at, ...heroWeeks(at, this.options.timeZone) };
  }

  private fromCache(
    entry: HeroCacheEntry,
    weeks: readonly HeroWeekWindow[],
    now: number,
    prev: ComparisonWindow,
    costs: HeroCosts,
  ): HeroMetricsData {
    const last = computeWeeks(entry.lastWeek, weeks, now, LAST_WEEK);
    const counts = withWeeks(entry.pastWeeks, last, LAST_WEEK);
    const cents = [...entry.pastCents, costs.current.weeks[0]?.usdCents ?? 0];
    const current = toHeroMetrics(counts, { hasCostEver: costs.current.hasCostEver, cents }, weeks);
    // BR231.6: the comparison window's last week moves with the instant - computed again.
    const prevLast = computeWeeks(entry.prevLastWeek, prev.weeks, prev.at, LAST_WEEK);
    const prevCounts = withWeeks(entry.prevPastWeeks, prevLast, LAST_WEEK);
    const prevCents = [...entry.prevPastCents, costs.previous.weeks[0]?.usdCents ?? 0];
    const previous = toHeroMetrics(
      prevCounts,
      { hasCostEver: costs.previous.hasCostEver, cents: prevCents },
      prev.weeks,
    );
    return withHeroDeltas(current, previous);
  }

  private computeAll(
    key: string,
    snapshotId: string,
    scope: { runs: readonly StageRun[]; events: readonly DecisionEvent[] },
    windows: {
      readonly weeks: readonly HeroWeekWindow[];
      readonly now: number;
      readonly prev: ComparisonWindow;
    },
    costs: HeroCosts,
  ): HeroMetricsData {
    const { weeks, now, prev } = windows;
    const inputs = { runs: scope.runs, runEvents: groupByRun(scope.events), events: scope.events };
    const counts = computeWeeks(inputs, weeks, now, ALL_WEEKS);
    const cents = weeks.map((_, i) => costs.current.weeks[i]?.usdCents ?? 0);
    const current = toHeroMetrics(counts, { hasCostEver: costs.current.hasCostEver, cents }, weeks);
    const prevCounts = computeWeeks(inputs, prev.weeks, prev.at, ALL_WEEKS);
    const prevCents = prev.weeks.map((_, i) => costs.previous.weeks[i]?.usdCents ?? 0);
    const previous = toHeroMetrics(
      prevCounts,
      { hasCostEver: costs.previous.hasCostEver, cents: prevCents },
      prev.weeks,
    );
    // The comparison window ends where the current one starts (comparisonInstant's bound).
    const prevEnd = (weeks[0] as HeroWeekWindow).startMs;
    const entry: HeroCacheEntry = {
      key,
      snapshotId,
      // The last week's cells are dropped: they are computed again on every request.
      pastWeeks: withWeeks(counts, emptyCounts(), LAST_WEEK),
      pastCents: cents.slice(0, HERO_WEEK_COUNT - 1),
      lastWeek: lastWeekInputs(inputs, weeks, now),
      prevPastWeeks: withWeeks(prevCounts, emptyCounts(), LAST_WEEK),
      prevPastCents: prevCents.slice(0, HERO_WEEK_COUNT - 1),
      prevLastWeek: beforeInstant(lastWeekInputs(inputs, prev.weeks, prev.at), prevEnd),
    };
    this.builds += 1;
    // reliability-design.md 2: built whole first; an older snapshot's entry never goes in.
    if (this.options.store.get().snapshotId === entry.snapshotId) this.cache = entry;
    return withHeroDeltas(current, previous);
  }

  private chartDoors(): ChartDoors {
    const doors = this.options.charts;
    if (!doors) throw new Error('ValueMetrics: trend and activity need the chart doors (createU8)');
    return doors;
  }

  /** A held trend / activity answer of this snapshot, if any. */
  private chartHit(
    kind: ChartKind,
    snapshotId: string,
    key: string,
  ): ReportTrend | ActivityHeatmap | undefined {
    return this.chartSnapshotId === snapshotId ? this.chartCache[kind].get(key) : undefined;
  }

  /**
   * performance-design.md sections 2-3: an answer is kept only when the resolved period ended
   * before today (then nothing in it depends on now), the latest 8, and only for the snapshot
   * that is still current (an older snapshot's answer never goes in, reliability-design.md 2).
   */
  private rememberChart(
    kind: ChartKind,
    snapshotId: string,
    key: string,
    data: ReportTrend | ActivityHeatmap,
  ): void {
    if (this.options.store.get().snapshotId !== snapshotId) return;
    if (this.chartSnapshotId !== snapshotId) {
      this.chartCache = { trend: new Map(), activity: new Map() };
      this.chartSnapshotId = snapshotId;
    }
    const cache = this.chartCache[kind];
    cache.set(key, data);
    while (cache.size > CHART_CACHE_SIZE) cache.delete(cache.keys().next().value as string);
  }

  /** The period of a request: the checked dates, else the /reports/summary default (BR61.1). */
  private resolved(
    checked: { from: string | null; to: string | null },
    sample: SamplePeriod | null,
    now: number,
  ): TrendSpan {
    const { store, timeZone } = this.options;
    const first = defaultPeriod(store.get().dataMode, sample, now, timeZone);
    const from = checked.from ?? first.from;
    const to = checked.to ?? first.to;
    const bounds = periodBounds(from, to, timeZone);
    if (!bounds.ok) throw new ReportInputError(bounds.field);
    return { from, to, startMs: bounds.bounds.startMs, endMs: bounds.bounds.endMs };
  }

  /**
   * U13 C22 trend(query) (BR96.1, BR96.2, reliability-design.md section 1): the period rules of
   * /reports/summary, then one consistent read - U4 view, the U5 org summaries of the period,
   * the previous period and the eight weeks, U3 listProjects - compared against the snapshot
   * id; no await after the comparison. Five mismatches: ReportRetryError (409).
   */
  async trend(query: PeriodQuery, now: number = this.now()): Promise<TrendAnswer> {
    const { store, timeZone } = this.options;
    const doors = this.chartDoors();
    const checked = checkPeriodQuery(query, timeZone, true);
    if (!checked.ok) throw new ReportInputError(checked.field);
    const sample = await doors.reportPeriod;
    const today = dateInZone(now, timeZone);
    return withStableSnapshot(
      async () => {
        const id = store.get().snapshotId;
        const current = this.resolved(checked, sample, now);
        const key = `trend|${id}|${current.from}|${current.to}`;
        const cacheable = current.to < today;
        const hit = cacheable ? this.chartHit('trend', id, key) : undefined;
        if (hit !== undefined) {
          const snapshot = store.get();
          return {
            data: hit as ReportTrend,
            snapshot,
            cached: true,
            intents: snapshot.intents.length,
          };
        }
        const before = previousRange(current);
        const previousBounds = before ? periodBounds(before.from, before.to, timeZone) : null;
        const previous: TrendSpan | null =
          before && previousBounds?.ok ? { ...before, ...previousBounds.bounds } : null;
        const weeks = trendWeeks(current.endMs, now, timeZone);
        const slot = await doors.decisions.view();
        const ask = (span: TrendSpan) =>
          doors.cost.summary({ level: 'org', from: span.from, to: span.to });
        const [currentCost, previousCost, ...weekCosts] = await Promise.all([
          ask(current),
          previous ? ask(previous) : Promise.resolve(null),
          ...weeks.map(ask),
        ]);
        const projects = await doors.directory.listProjects();
        // From here to the return there is no await.
        const snapshot = store.get();
        const costs = [currentCost, ...(previous ? [previousCost] : []), ...weekCosts];
        if (
          snapshot.snapshotId !== id ||
          slot.snapshotId !== id ||
          costs.some((c) => c === null || c === undefined || c.view.snapshot.snapshotId !== id)
        ) {
          return RETRY;
        }
        const { orgs, orgOfProject } = organizationsOf(projects);
        const intents = intentsOf(snapshot, slot, orgOfProject, this.auditSlot.get(snapshot));
        // Every answer was checked above (none null, all of snapshot id).
        const costOf = (c: (typeof costs)[number] | undefined): TrendCost =>
          (c as NonNullable<typeof c>).summary;
        // U25 (C47, BR232.1): the good directions go on before the answer is cached.
        const data = withGoodDirections(
          buildTrend({
            intents,
            orgs,
            now,
            current: { ...current, cost: costOf(currentCost) },
            previous: previous ? { ...previous, cost: costOf(previousCost) } : null,
            weeks: weeks.map((w, i) => ({ ...w, cost: costOf(weekCosts[i]) })),
          }),
        );
        this.chartBuilds += 1;
        if (cacheable) this.rememberChart('trend', id, key, data);
        return { data, snapshot, cached: false, intents: intents.length };
      },
      { exhausted: () => new ReportRetryError() },
    );
  }

  /**
   * U13 C23 activity(query, humanOnly) (BR97.1): the period rules of /reports/summary; audit
   * entries from the shared AuditTimeSlot, or (humanOnly) the human decision points of one U4
   * view compared against the snapshot id. Five mismatches: ReportRetryError (409).
   */
  async activity(
    query: PeriodQuery,
    humanOnly: boolean,
    now: number = this.now(),
  ): Promise<ActivityAnswer> {
    const { store, timeZone } = this.options;
    const doors = this.chartDoors();
    const checked = checkPeriodQuery(query, timeZone, true);
    if (!checked.ok) throw new ReportInputError(checked.field);
    const sample = await doors.reportPeriod;
    const today = dateInZone(now, timeZone);
    return withStableSnapshot(
      async () => {
        const id = store.get().snapshotId;
        const span = this.resolved(checked, sample, now);
        const key = `activity|${id}|${span.from}|${span.to}|${humanOnly}`;
        const cacheable = span.to < today;
        const hit = cacheable ? this.chartHit('activity', id, key) : undefined;
        if (hit !== undefined) {
          const snapshot = store.get();
          return {
            data: hit as ActivityHeatmap,
            snapshot,
            cached: true,
            intents: snapshot.intents.length,
          };
        }
        const slot = humanOnly ? await doors.decisions.view() : null;
        // From here to the return there is no await.
        const snapshot = store.get();
        if (snapshot.snapshotId !== id || (slot !== null && slot.snapshotId !== id)) return RETRY;
        const input = {
          period: { from: span.from, to: span.to },
          startMs: span.startMs,
          endMs: span.endMs,
          timeZone,
        };
        const data =
          slot !== null
            ? humanActivity(slot.scopeEvents(), input)
            : auditActivity(this.auditSlot.get(snapshot).values(), input);
        this.chartBuilds += 1;
        if (cacheable) this.rememberChart('activity', id, key, data);
        return { data, snapshot, cached: false, intents: snapshot.intents.length };
      },
      { exhausted: () => new ReportRetryError() },
    );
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
