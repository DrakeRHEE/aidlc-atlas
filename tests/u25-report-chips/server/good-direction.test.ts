// U25 good-direction tables (BR231.4, BR232.1; C47): both tables in full, unknown metrics
// left out, and the trend attachment changing nothing but goodDirection.
import { describe, expect, it } from 'vitest';
import {
  HERO_METRIC_KINDS,
  TREND_METRICS,
  type PeriodDelta,
  type ReportTrend,
} from '../../../src/shared/contracts/index.ts';
import {
  HERO_GOOD_DIRECTION,
  heroGoodDirection,
  TREND_GOOD_DIRECTION,
  trendGoodDirection,
  withGoodDirections,
} from '../../../src/server/u8-reports-analytics/value-metrics/good-direction.ts';

const delta = (metric: string): PeriodDelta =>
  ({ metric, current: 2, previous: 1, change: 1, isNew: false }) as PeriodDelta;

const trend = (metrics: readonly string[]): ReportTrend => ({
  period: { from: '2026-11-02', to: '2026-11-08' },
  previousPeriod: { from: '2026-10-26', to: '2026-11-01' },
  previousHasData: true,
  costHasUnpriced: false,
  deltas: metrics.map(delta),
  weekly: [],
});

describe('good directions (BR231.4, BR232.1)', () => {
  it('gives the hero table: human-share down, cost down, trace-rate up, automation-rate up', () => {
    expect(HERO_GOOD_DIRECTION).toEqual({
      'human-share': 'down',
      cost: 'down',
      'trace-rate': 'up',
      'automation-rate': 'up',
    });
    expect(HERO_METRIC_KINDS.map(heroGoodDirection)).toEqual(['down', 'down', 'up', 'up']);
  });

  it('gives the report table: completed up, wait down, cost down, the other three none', () => {
    expect(TREND_GOOD_DIRECTION).toEqual({
      completedIntents: 'up',
      waitHours: 'down',
      costUsd: 'down',
    });
    expect(TREND_METRICS.map(trendGoodDirection)).toEqual([
      'up',
      undefined,
      undefined,
      'down',
      'down',
      undefined,
    ]);
  });

  it('leaves unknown names without a direction (never a guess)', () => {
    expect(heroGoodDirection('lead-time')).toBeUndefined();
    expect(heroGoodDirection('toString')).toBeUndefined();
    expect(trendGoodDirection('newMetric')).toBeUndefined();
    expect(trendGoodDirection('constructor')).toBeUndefined();
  });

  it('attaches goodDirection to the three clear report metrics only', () => {
    const out = withGoodDirections(trend(TREND_METRICS));
    expect(out.deltas.map((d) => d.goodDirection)).toEqual([
      'up',
      undefined,
      undefined,
      'down',
      'down',
      undefined,
    ]);
    expect(out.deltas.filter((d) => 'goodDirection' in d)).toHaveLength(3);
  });

  it('changes no other field and passes the neutral deltas on as the same objects', () => {
    const input = trend([...TREND_METRICS, 'futureMetric']);
    const out = withGoodDirections(input);
    expect(out.period).toBe(input.period);
    expect(out.previousPeriod).toBe(input.previousPeriod);
    expect(out.weekly).toBe(input.weekly);
    expect(out.previousHasData).toBe(true);
    expect(out.costHasUnpriced).toBe(false);
    for (const [i, d] of out.deltas.entries()) {
      const { goodDirection: _g, ...rest } = d;
      expect(rest).toEqual(input.deltas[i]);
    }
    expect(out.deltas[1]).toBe(input.deltas[1]);
    expect(out.deltas[6]).toBe(input.deltas[6]);
    // The input answer itself is not changed.
    expect(input.deltas.some((d) => 'goodDirection' in d)).toBe(false);
  });

  it('keeps an empty delta list empty', () => {
    expect(withGoodDirections(trend([])).deltas).toEqual([]);
  });
});
