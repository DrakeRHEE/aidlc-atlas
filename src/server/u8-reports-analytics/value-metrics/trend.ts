// U13 report trend (C22 GET /reports/trend; BR96.1, BR96.2, performance-design.md section 2).
// Pure and synchronous: `now`, the time zone and every U5 cost answer are passed in by
// value-metrics/index.ts (ESLint forbids the clock here). Every period - the chosen one, the
// previous one of the same day count and the eight weeks - goes through the U8 summarizePeriod
// over the same CalcIntent list, so deltas[].current equals /reports/summary totals of the
// same period. Changes compare plain numbers; the cost is compared in cents.
import {
  addDays,
  dateInZone,
  REPORT_MIN_DATE,
  TREND_METRICS,
  TREND_WEEK_COUNT,
  type DateRange,
  type PeriodDelta,
  type ReportTrend,
  type SummaryMetrics,
  type TrendMetric,
  type TrendWeek,
} from '../../../shared/contracts/index.ts';
import { weekStartsOf } from '../../../shared/time-rules/index.ts';
import type { CalcIntent, CalcOrg } from '../calc/inputs.ts';
import { dayCount } from '../calc/period.ts';
import { summarizePeriod, type CostCents } from '../calc/summary.ts';

/** The U5 org-level cents a span needs (CostSummaryCents has these fields). */
export interface TrendCost extends CostCents {
  readonly hasUnpriced: boolean;
}

/** One span of the trend: its dates and its [startMs, endMs) in the server time zone. */
export interface TrendSpan extends DateRange {
  readonly startMs: number;
  readonly endMs: number;
}

/** One of the eight weeks (weekStartsOf's partial as it is). */
export interface TrendWeekSpan extends TrendSpan {
  readonly weekStart: string;
  readonly partial: boolean;
}

/**
 * BR96.1: the previous period of the same day count, right before `from`; null when it would
 * start before REPORT_MIN_DATE (2000-01-01).
 */
export function previousRange(period: DateRange): DateRange | null {
  const days = dayCount(period.from, period.to);
  const from = addDays(period.from, -days);
  if (from < REPORT_MIN_DATE) return null;
  return { from, to: addDays(period.from, -1) };
}

/**
 * BR96.2: weekStartsOf(min(period end, now), timeZone, 8) with each week's end (the next
 * week's start; the last week ends at that instant) and its dates (the last one cut there).
 * Empty when the end is not a number.
 */
export function trendWeeks(periodEndMs: number, now: number, timeZone: string): TrendWeekSpan[] {
  const end = Math.min(periodEndMs, now);
  const starts = weekStartsOf(end, timeZone, TREND_WEEK_COUNT);
  if (starts.length === 0) return [];
  const lastDay = dateInZone(end - 1, timeZone);
  return starts.map((w, i) => {
    const sunday = addDays(w.weekStart, 6);
    const next = starts[i + 1];
    return {
      weekStart: w.weekStart,
      partial: w.partial,
      from: w.weekStart,
      to: next === undefined && lastDay < sunday ? lastDay : sunday,
      startMs: w.startMs,
      endMs: next === undefined ? end : next.startMs,
    };
  });
}

export interface TrendInput {
  readonly intents: readonly CalcIntent[];
  readonly orgs: readonly CalcOrg[];
  readonly now: number;
  readonly current: TrendSpan & { readonly cost: TrendCost };
  /** null when the previous period starts before REPORT_MIN_DATE (its summary is not asked). */
  readonly previous: (TrendSpan & { readonly cost: TrendCost }) | null;
  readonly weeks: readonly (TrendWeekSpan & { readonly cost: TrendCost })[];
}

const totalsOf = (input: TrendInput, span: TrendSpan & { cost: TrendCost }): SummaryMetrics =>
  summarizePeriod({
    intents: input.intents,
    orgs: input.orgs,
    cost: span.cost,
    startMs: span.startMs,
    endMs: span.endMs,
    now: input.now,
  }).totals;

const valueOf = (totals: SummaryMetrics | null, metric: TrendMetric): number | string | null =>
  totals === null ? null : totals[metric];

/** '12.34' -> 1234 (the U5 money text); other values as numbers; null stays null. */
function comparable(value: number | string | null): number | null {
  if (value === null) return null;
  if (typeof value === 'number') return value;
  const [whole = '0', fraction = ''] = value.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2));
}

/** BR96.1: change and isNew of one number; nothing when the previous period has no data. */
export function deltaOf(
  metric: TrendMetric,
  current: number | string | null,
  previous: number | string | null,
  previousHasData: boolean,
): PeriodDelta {
  const now = comparable(current);
  const before = comparable(previous);
  const usable = previousHasData && now !== null && before !== null;
  return {
    metric,
    current,
    previous,
    change: usable && before !== 0 ? (now - before) / before : null,
    isNew: usable && before === 0 && now > 0,
  };
}

/** The first audit time of any intent (UTC ms), or null when there is none. */
export function firstAuditTime(intents: readonly CalcIntent[]): number | null {
  let first: number | null = null;
  for (const intent of intents) {
    const t = intent.auditTimes[0];
    if (t !== undefined && (first === null || t < first)) first = t;
  }
  return first;
}

/** BR96.1, BR96.2: the C22 data over one consistent input. */
export function buildTrend(input: TrendInput): ReportTrend {
  const current = totalsOf(input, input.current);
  const previous = input.previous === null ? null : totalsOf(input, input.previous);
  const first = firstAuditTime(input.intents);
  // BR96.1: data began before the previous period ended (it is not before the first record).
  const previousHasData = input.previous !== null && first !== null && first < input.previous.endMs;
  const weekly: TrendWeek[] = input.weeks.map((week) => {
    const totals = totalsOf(input, week);
    return {
      weekStart: week.weekStart,
      partial: week.partial,
      metrics: Object.fromEntries(TREND_METRICS.map((m) => [m, totals[m]])) as Record<
        TrendMetric,
        number | string | null
      >,
    };
  });
  return {
    period: { from: input.current.from, to: input.current.to },
    previousPeriod:
      input.previous === null ? null : { from: input.previous.from, to: input.previous.to },
    previousHasData,
    costHasUnpriced: input.current.cost.hasUnpriced || (input.previous?.cost.hasUnpriced ?? false),
    deltas: TREND_METRICS.map((m) =>
      deltaOf(m, valueOf(current, m), valueOf(previous, m), previousHasData),
    ),
    weekly,
  };
}
