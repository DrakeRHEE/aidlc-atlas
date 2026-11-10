// C19 dashboard hero numbers (GET /api/v1/metrics/hero, U12; entities.md HeroMetric,
// HeroMetrics, MetricWeek). Numbers, dates and enum texts only: there is no place for a
// person's name (NFR2.22). Shared by the server and the web UI; no runtime dependencies.
// U25 (C19 extension, BR231.5): one optional field, HeroMetric.delta, shaped as the C40 Delta.
// Only that type is imported (value-insights.ts imports no other contract file, so no cycle);
// HERO_REQUIRED_FIELDS is unchanged.
import type { Delta } from './value-insights.ts';

/** The four hero numbers, in the order the dashboard shows them (BR89.3). */
export const HERO_METRIC_KINDS = ['human-share', 'cost', 'trace-rate', 'automation-rate'] as const;
export type HeroMetricKind = (typeof HERO_METRIC_KINDS)[number];

/** Why a metric has no 8-week value (BR88.2-BR88.5). */
export const HERO_EMPTY_REASONS = [
  'no-runs',
  'no-human-decisions',
  'no-approvals',
  'no-cost-ever',
] as const;
export type HeroEmptyReason = (typeof HERO_EMPTY_REASONS)[number];

/** How many weeks the hero shows (C19: the current week and the seven before it). */
export const HERO_WEEK_COUNT = 8;

/** One week of the answer (MetricWeek: weekStart and partial travel). */
export interface HeroWeek {
  /** YYYY-MM-DD, the Monday in the server time zone. */
  readonly weekStart: string;
  /** The week is still running (normally the last one only). */
  readonly partial: boolean;
}

/** One hero number with its weekly points (C19 metrics[]). */
export interface HeroMetric {
  readonly kind: HeroMetricKind;
  /** Rates 0-1; cost as a two-decimal USD text ("12.34"); null when there is no value. */
  readonly value: number | string | null;
  /** human-share: waited hours, trace-rate: traced decisions, automation-rate: automatic approvals; cost: null. */
  readonly numerator: number | null;
  /** human-share: elapsed hours, trace-rate: human decisions, automation-rate: approvals; cost: null. */
  readonly denominator: number | null;
  /** Eight points in week order; null when that week's denominator is 0 (or no cost ever). */
  readonly points: readonly (number | string | null)[];
  readonly emptyReason: HeroEmptyReason | null;
  /** Cost only: always true. */
  readonly isEstimate?: boolean;
  /**
   * U25 (BR231.1-BR231.4): the change against the same 8 weeks moved 56 days back. Rates in
   * percentage points (unit 'pp'), cost as a relative percentage. Absent when value is null.
   */
  readonly delta?: Delta;
}

/** data of GET /metrics/hero. */
export interface HeroMetricsData {
  readonly weeks: readonly HeroWeek[];
  readonly metrics: readonly HeroMetric[];
}

/** NFR2.22, C19: every field each hero answer item carries, in contract order. */
export const HERO_REQUIRED_FIELDS = {
  HeroMetricsData: ['weeks', 'metrics'],
  HeroWeek: ['weekStart', 'partial'],
  HeroMetric: ['kind', 'value', 'numerator', 'denominator', 'points', 'emptyReason'],
} as const;
