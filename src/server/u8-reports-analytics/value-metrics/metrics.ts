// U12 hero calculations (BR88.2-BR88.5, performance-design.md sections 1 and 3). Pure and
// synchronous: `now` is passed in (ESLint forbids the clock here) and the U4 arrays are only
// read, never copied or sorted. One pass over the runs and one over the events fills eight
// week cells per number; the hero values are built from those cells.
import {
  HERO_WEEK_COUNT,
  type DecisionEvent,
  type HeroMetric,
  type HeroMetricsData,
  type StageRun,
} from '../../../shared/contracts/index.ts';
import {
  humanWaitIntervals,
  MS_PER_HOUR,
  runSpan,
  splitByWeeks,
} from '../../../shared/time-rules/index.ts';
import { isHumanDecision } from '../../u4-decisions-time/index.ts';
import { usdOf } from '../calc/inputs.ts';
import { weekIndexOf, type HeroWeekWindow } from './weeks.ts';

/** The per-week cells of the three rates (index = week). */
export interface WeekCounts {
  /** Elapsed milliseconds of the counted runs (BR88.2 denominator). */
  readonly elapsedMs: number[];
  /** Human-wait milliseconds of the counted runs (BR88.2 numerator). */
  readonly waitMs: number[];
  /** Human decisions (BR88.3 denominator). */
  readonly human: number[];
  /** Human decisions with a personId (BR88.3 numerator). */
  readonly traced: number[];
  /** Automatic gate approvals (BR88.4 numerator). */
  readonly auto: number[];
  /** Automatic + human gate approvals (BR88.4 denominator). */
  readonly approvals: number[];
}

/** What one computation reads: the runs, their events by run, and the events to count. */
export interface HeroInputs {
  readonly runs: readonly StageRun[];
  /** Events of each run by stageRunId (question waits need the run's earlier events too). */
  readonly runEvents: ReadonlyMap<string, readonly DecisionEvent[]>;
  /** Events placed in a week by their occurredAt. */
  readonly events: readonly DecisionEvent[];
}

/** Week indices [from, to) a computation fills (the rest stays 0). */
export interface WeekRange {
  readonly from: number;
  readonly to: number;
}

export const ALL_WEEKS: WeekRange = { from: 0, to: HERO_WEEK_COUNT };
export const LAST_WEEK: WeekRange = { from: HERO_WEEK_COUNT - 1, to: HERO_WEEK_COUNT };

const zeros = (): number[] => new Array<number>(HERO_WEEK_COUNT).fill(0);

export function emptyCounts(): WeekCounts {
  return {
    elapsedMs: zeros(),
    waitMs: zeros(),
    human: zeros(),
    traced: zeros(),
    auto: zeros(),
    approvals: zeros(),
  };
}

/** BR88.2: approved runs and unfinished runs that are not skipped (as periodIntentTotal). */
export const isCountedRun = (run: StageRun): boolean =>
  run.outcome === 'approved' || (run.completedAt === null && run.outcome !== 'skipped');

/** BR88.4: a stage-gate approval (plan approval and summary confirmation are left out). */
const isGateApproval = (e: DecisionEvent): boolean =>
  e.kind === 'approved' && e.letter === 'A' && (e.subkind === 'gate' || e.subkind === 'autonomous');

/** Adds a non-negative, finite value (NFR6.21: a broken span never makes a cell negative). */
const addTo = (cells: number[], i: number, value: number): void => {
  if (Number.isFinite(value) && value > 0) cells[i] = (cells[i] as number) + value;
};

/** Events grouped by stageRunId (events without a run are left out). */
export function groupByRun(events: readonly DecisionEvent[]): Map<string, DecisionEvent[]> {
  const out = new Map<string, DecisionEvent[]>();
  for (const e of events) {
    if (e.stageRunId === null) continue;
    const list = out.get(e.stageRunId);
    if (list) list.push(e);
    else out.set(e.stageRunId, [e]);
  }
  return out;
}

const NO_EVENTS: readonly DecisionEvent[] = Object.freeze([]);

function addRuns(
  into: WeekCounts,
  inputs: HeroInputs,
  weeks: readonly HeroWeekWindow[],
  now: number,
  range: WeekRange,
): void {
  const part = weeks.slice(range.from, range.to);
  const endMs = (weeks[range.to - 1] as HeroWeekWindow).endMs;
  for (const run of inputs.runs) {
    if (!isCountedRun(run)) continue;
    const elapsed = splitByWeeks([runSpan(run, now)], part, endMs);
    // BR88.2: merged per run (approval waits and question waits overlap once), so wait <= elapsed.
    const waits = humanWaitIntervals([run], inputs.runEvents.get(run.stageRunId) ?? NO_EVENTS, now);
    const waited = waits.length > 0 ? splitByWeeks(waits, part, endMs) : null;
    for (let j = 0; j < part.length; j += 1) {
      addTo(into.elapsedMs, range.from + j, elapsed[j] as number);
      if (waited) addTo(into.waitMs, range.from + j, waited[j] as number);
    }
  }
}

function addEvents(
  into: WeekCounts,
  events: readonly DecisionEvent[],
  weeks: readonly HeroWeekWindow[],
  range: WeekRange,
): void {
  const first = (weeks[range.from] as HeroWeekWindow).startMs;
  for (const e of events) {
    const t = Date.parse(e.occurredAt);
    if (!(t >= first)) continue;
    const i = weekIndexOf(weeks, t);
    if (i < range.from || i >= range.to) continue;
    if (isHumanDecision(e)) {
      into.human[i] = (into.human[i] as number) + 1;
      // Q1 A: linked through the mapping table or a commit author, not an unresolved person.
      if (e.personId !== null && e.personId !== '') into.traced[i] = (into.traced[i] as number) + 1;
    }
    if (!isGateApproval(e)) continue;
    if (e.subkind === 'autonomous') {
      into.auto[i] = (into.auto[i] as number) + 1;
      into.approvals[i] = (into.approvals[i] as number) + 1;
    } else if (isHumanDecision(e)) {
      into.approvals[i] = (into.approvals[i] as number) + 1;
    }
  }
}

/**
 * BR88.1-BR88.4: the week cells of `range` from the given runs and events (nothing before the
 * first week or at/after `now` counts). Time spans are cut at the week boundaries.
 */
export function computeWeeks(
  inputs: HeroInputs,
  weeks: readonly HeroWeekWindow[],
  now: number,
  range: WeekRange = ALL_WEEKS,
): WeekCounts {
  const counts = emptyCounts();
  if (weeks.length !== HERO_WEEK_COUNT || !(range.to > range.from)) return counts;
  addRuns(counts, inputs, weeks, now, range);
  addEvents(counts, inputs.events, weeks, range);
  return counts;
}

/** The part of the inputs that can still change the last week (performance-design.md 3). */
export interface LastWeekInputs extends HeroInputs {
  readonly runEvents: Map<string, readonly DecisionEvent[]>;
}

/**
 * BR88.6: the counted runs whose span reaches the last week (open runs included), their
 * events, and the events at or after the last week's start (a decision written with a later
 * time enters the last week once `now` passes it). References only, no copies.
 */
export function lastWeekInputs(
  inputs: HeroInputs,
  weeks: readonly HeroWeekWindow[],
  now: number,
): LastWeekInputs {
  const start = (weeks[weeks.length - 1] as HeroWeekWindow).startMs;
  const runs: StageRun[] = [];
  const runEvents = new Map<string, readonly DecisionEvent[]>();
  for (const run of inputs.runs) {
    if (!isCountedRun(run)) continue;
    // An open run's span ends at now, so it always reaches the last week.
    const [, end] = runSpan(run, now);
    if (!(end >= start)) continue;
    runs.push(run);
    const own = inputs.runEvents.get(run.stageRunId);
    if (own) runEvents.set(run.stageRunId, own);
  }
  const events = inputs.events.filter((e) => Date.parse(e.occurredAt) >= start);
  return { runs, runEvents, events };
}

/** Cells of `a` with the cells of `b` in range copied over (a stays unchanged). */
export function withWeeks(a: WeekCounts, b: WeekCounts, range: WeekRange): WeekCounts {
  const merge = (x: number[], y: number[]): number[] =>
    x.map((v, i) => (i >= range.from && i < range.to ? (y[i] as number) : v));
  return {
    elapsedMs: merge(a.elapsedMs, b.elapsedMs),
    waitMs: merge(a.waitMs, b.waitMs),
    human: merge(a.human, b.human),
    traced: merge(a.traced, b.traced),
    auto: merge(a.auto, b.auto),
    approvals: merge(a.approvals, b.approvals),
  };
}

/** The cost cells: hasCostEver and the known cents of each week (C20 weekly). */
export interface CostCells {
  readonly hasCostEver: boolean;
  readonly cents: readonly number[];
}

const sum = (cells: readonly number[]): number => cells.reduce((n, v) => n + v, 0);

function rate(
  kind: HeroMetric['kind'],
  numerators: readonly number[],
  denominators: readonly number[],
  emptyReason: NonNullable<HeroMetric['emptyReason']>,
  unit = 1,
): HeroMetric {
  const n = sum(numerators);
  const d = sum(denominators);
  return {
    kind,
    value: d > 0 ? n / d : null,
    numerator: n / unit,
    denominator: d / unit,
    points: denominators.map((den, i) => (den > 0 ? (numerators[i] as number) / den : null)),
    emptyReason: d > 0 ? null : emptyReason,
  };
}

function costMetric(cost: CostCells): HeroMetric {
  return {
    kind: 'cost',
    value: cost.hasCostEver ? usdOf(sum(cost.cents)) : null,
    numerator: null,
    denominator: null,
    points: cost.cents.map((c) => (cost.hasCostEver ? usdOf(c) : null)),
    emptyReason: cost.hasCostEver ? null : 'no-cost-ever',
    isEstimate: true,
  };
}

/**
 * BR88.2-BR88.5: the four hero numbers in display order. Rates are Σ numerator ÷ Σ denominator
 * over the eight weeks (not an average of the weekly rates); human-share numbers are hours.
 */
export function toHeroMetrics(
  counts: WeekCounts,
  cost: CostCells,
  weeks: readonly HeroWeekWindow[],
): HeroMetricsData {
  return {
    weeks: weeks.map((w) => ({ weekStart: w.weekStart, partial: w.partial })),
    metrics: [
      rate('human-share', counts.waitMs, counts.elapsedMs, 'no-runs', MS_PER_HOUR),
      costMetric(cost),
      rate('trace-rate', counts.traced, counts.human, 'no-human-decisions'),
      rate('automation-rate', counts.auto, counts.approvals, 'no-approvals'),
    ],
  };
}
