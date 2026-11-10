// U25 good directions (BR231.4, BR232.1; C47; logical-components.md GoodDirectionTable). The
// meaning of a metric is the server's (contract Q2 A): two fixed tables, read by key only.
//   hero:   human-share down, cost down, trace-rate up, automation-rate up
//   report: completedIntents up, waitHours down, costUsd down; inFlightIntents, elapsedHours
//           and decisionCount get none (more work or slower flow - the data does not say which
//           is good), so the screen draws them neutral.
// Pure: no clock, no I/O. An unknown metric name gets no direction (never a guess).
import type {
  GoodDirection,
  HeroMetricKind,
  PeriodDelta,
  ReportTrend,
  TrendMetric,
} from '../../../shared/contracts/index.ts';

/** BR231.4: the good direction of each hero metric. */
export const HERO_GOOD_DIRECTION: Readonly<Record<HeroMetricKind, GoodDirection>> = {
  'human-share': 'down',
  cost: 'down',
  'trace-rate': 'up',
  'automation-rate': 'up',
};

/** BR232.1: the report metrics whose good direction is clear; the rest are left out. */
export const TREND_GOOD_DIRECTION: Readonly<Partial<Record<TrendMetric, GoodDirection>>> = {
  completedIntents: 'up',
  waitHours: 'down',
  costUsd: 'down',
};

/** The good direction of a hero metric kind; undefined for a kind not in the table. */
export function heroGoodDirection(kind: string): GoodDirection | undefined {
  return Object.hasOwn(HERO_GOOD_DIRECTION, kind)
    ? HERO_GOOD_DIRECTION[kind as HeroMetricKind]
    : undefined;
}

/** The good direction of a report metric; undefined for the neutral and unknown ones. */
export function trendGoodDirection(metric: string): GoodDirection | undefined {
  return Object.hasOwn(TREND_GOOD_DIRECTION, metric)
    ? TREND_GOOD_DIRECTION[metric as TrendMetric]
    : undefined;
}

/**
 * C47: the trend answer with goodDirection on each delta whose metric has one. Every other
 * field and every other delta is passed on as it was (the same objects).
 */
export function withGoodDirections(trend: ReportTrend): ReportTrend {
  const deltas = trend.deltas.map((delta): PeriodDelta => {
    const goodDirection = trendGoodDirection(delta.metric);
    return goodDirection === undefined ? delta : { ...delta, goodDirection };
  });
  return { ...trend, deltas };
}
