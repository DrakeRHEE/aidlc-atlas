// U13 cost and report charts (C21 GET /api/v1/cost/daily, C22 GET /api/v1/reports/trend, C23
// GET /api/v1/reports/activity; entities.md DailyCostPoint, PeriodDelta, TrendWeek,
// ActivityHeatmap). Dates, counts and money texts only: no person's, model's or agent's name
// travels in these answers (NFR2.42). Shared by the server and the web UI; no runtime
// dependencies.
import type { CostLevel } from './cost.ts';

/** BR95.1: the most days one /cost/daily answer carries. */
export const DAILY_MAX_DAYS = 366;

/** C21 points[]: one day of the chosen period (server time zone). */
export interface DailyCostPoint {
  /** YYYY-MM-DD; every day of the range is present (dense). */
  readonly date: string;
  /** Known cents of the day as dollars ("12.34"); "0.00" on a day without cost. */
  readonly usd: string;
  /** Stage costs of the day with a known amount. */
  readonly knownCount: number;
  /** Stage costs of the day whose amount is unknown (added as nothing, BR95.1). */
  readonly unknownCount: number;
}

/** C21 data: the daily cost line of one scope and period. */
export interface CostDaily {
  readonly level: CostLevel;
  readonly key: string | null;
  /** The resolved first and last day (open ends filled in); null when there are no points. */
  readonly from: string | null;
  readonly to: string | null;
  /** The resolved range was longer than 366 days: only the last 366 days are carried. */
  readonly clipped: boolean;
  /** The scope has a stage cost at all (any period). */
  readonly hasCostEver: boolean;
  readonly points: readonly DailyCostPoint[];
}

/** C22 TrendMetric: the six report summary numbers that get a change line (BR96.1). */
export const TREND_METRICS = [
  'completedIntents',
  'inFlightIntents',
  'elapsedHours',
  'waitHours',
  'costUsd',
  'decisionCount',
] as const;
export type TrendMetric = (typeof TREND_METRICS)[number];

/** How many weeks the report trend shows (C22 weekly). */
export const TREND_WEEK_COUNT = 8;

/** A YYYY-MM-DD date range, both days included. */
export interface DateRange {
  readonly from: string;
  readonly to: string;
}

/** C22 deltas[]: one number against the previous period of the same length. */
export interface PeriodDelta {
  readonly metric: TrendMetric;
  /** Equal to /reports/summary totals of the same period; costUsd is a text, null = no cost info. */
  readonly current: number | string | null;
  readonly previous: number | string | null;
  /** (current - previous) / previous; null when previous is 0 or either side is null. */
  readonly change: number | null;
  /** previous is 0 and current is above 0 (cost compared in cents). */
  readonly isNew: boolean;
  /**
   * U25 (C47, BR232.1): the good direction of a metric whose good and bad are clear (completed
   * up, wait and cost down); absent for the rest, which the screen draws neutral. Optional:
   * CHART_REQUIRED_FIELDS is unchanged.
   */
  readonly goodDirection?: 'up' | 'down';
}

/** C22 weekly[]: one of the eight weeks. */
export interface TrendWeek {
  /** YYYY-MM-DD, the Monday in the server time zone. */
  readonly weekStart: string;
  /** The week is cut by the period end or by now (BR96.2). */
  readonly partial: boolean;
  /** Every TrendMetric key; values shaped like deltas[].current. */
  readonly metrics: Readonly<Record<TrendMetric, number | string | null>>;
}

/** C22 data. */
export interface ReportTrend {
  readonly period: DateRange;
  /** The previous period of the same day count; null when it starts before 2000-01-01. */
  readonly previousPeriod: DateRange | null;
  /** false when the previous period ends before the first audit entry (or is null). */
  readonly previousHasData: boolean;
  /** The current or the previous cost holds stage costs of unknown amount. */
  readonly costHasUnpriced: boolean;
  readonly deltas: readonly PeriodDelta[];
  readonly weekly: readonly TrendWeek[];
}

/** C23 cells: 7 weekdays (0 = Monday) x 24 hours. */
export const HEATMAP_DAYS = 7;
export const HEATMAP_HOURS = 24;

/** C23 data: activity counts per weekday and hour of the server's wall clock. */
export interface ActivityHeatmap {
  readonly period: DateRange;
  readonly humanOnly: boolean;
  /** [weekday 0 = Monday ... 6 = Sunday][hour 0 ... 23]. */
  readonly cells: readonly (readonly number[])[];
  /** The largest cell (0 when every cell is 0). */
  readonly max: number;
  /** The sum of the cells. */
  readonly total: number;
}

/** NFR2.42, C21-C23: every field each U13 answer item carries, in contract order. */
export const CHART_REQUIRED_FIELDS = {
  CostDaily: ['level', 'key', 'from', 'to', 'clipped', 'hasCostEver', 'points'],
  DailyCostPoint: ['date', 'usd', 'knownCount', 'unknownCount'],
  ReportTrend: [
    'period',
    'previousPeriod',
    'previousHasData',
    'costHasUnpriced',
    'deltas',
    'weekly',
  ],
  PeriodDelta: ['metric', 'current', 'previous', 'change', 'isNew'],
  TrendWeek: ['weekStart', 'partial', 'metrics'],
  ActivityHeatmap: ['period', 'humanOnly', 'cells', 'max', 'total'],
} as const satisfies {
  CostDaily: readonly (keyof CostDaily)[];
  DailyCostPoint: readonly (keyof DailyCostPoint)[];
  ReportTrend: readonly (keyof ReportTrend)[];
  PeriodDelta: readonly (keyof PeriodDelta)[];
  TrendWeek: readonly (keyof TrendWeek)[];
  ActivityHeatmap: readonly (keyof ActivityHeatmap)[];
};
