// U13 shared chart contracts (C21-C23, src/shared/contracts/charts.ts) and the C19 hero fields
// U13 must leave as they are (C28 rule: U13 only adds).
import { describe, expect, it } from 'vitest';
import {
  CHART_REQUIRED_FIELDS,
  DAILY_MAX_DAYS,
  HEATMAP_DAYS,
  HEATMAP_HOURS,
  HERO_REQUIRED_FIELDS,
  TREND_METRICS,
  TREND_WEEK_COUNT,
  type ActivityHeatmap,
  type CostDaily,
  type ReportTrend,
} from '../../../src/shared/contracts/index.ts';

describe('U13 chart contracts (C21-C23)', () => {
  it('lists the C21 daily cost fields, the points carrying date, usd and both counts', () => {
    expect(CHART_REQUIRED_FIELDS.CostDaily).toEqual([
      'level',
      'key',
      'from',
      'to',
      'clipped',
      'hasCostEver',
      'points',
    ]);
    expect(CHART_REQUIRED_FIELDS.DailyCostPoint).toEqual([
      'date',
      'usd',
      'knownCount',
      'unknownCount',
    ]);
    const answer: CostDaily = {
      level: 'org',
      key: null,
      from: '2026-10-01',
      to: '2026-10-01',
      clipped: false,
      hasCostEver: true,
      points: [{ date: '2026-10-01', usd: '0.00', knownCount: 0, unknownCount: 0 }],
    };
    expect(Object.keys(answer)).toEqual(CHART_REQUIRED_FIELDS.CostDaily);
  });

  it('lists the C22 trend fields with the two added flags and the week shape', () => {
    expect(CHART_REQUIRED_FIELDS.ReportTrend).toEqual([
      'period',
      'previousPeriod',
      'previousHasData',
      'costHasUnpriced',
      'deltas',
      'weekly',
    ]);
    expect(CHART_REQUIRED_FIELDS.PeriodDelta).toEqual([
      'metric',
      'current',
      'previous',
      'change',
      'isNew',
    ]);
    expect(CHART_REQUIRED_FIELDS.TrendWeek).toEqual(['weekStart', 'partial', 'metrics']);
    const trend: ReportTrend = {
      period: { from: '2026-10-26', to: '2026-11-01' },
      previousPeriod: null,
      previousHasData: false,
      costHasUnpriced: false,
      deltas: [],
      weekly: [],
    };
    expect(Object.keys(trend)).toEqual(CHART_REQUIRED_FIELDS.ReportTrend);
  });

  it('lists the C23 heatmap fields', () => {
    expect(CHART_REQUIRED_FIELDS.ActivityHeatmap).toEqual([
      'period',
      'humanOnly',
      'cells',
      'max',
      'total',
    ]);
    const heat: ActivityHeatmap = {
      period: { from: '2026-10-26', to: '2026-11-01' },
      humanOnly: false,
      cells: [],
      max: 0,
      total: 0,
    };
    expect(Object.keys(heat)).toEqual(CHART_REQUIRED_FIELDS.ActivityHeatmap);
  });

  it('has the six C22 TrendMetric values in contract order', () => {
    expect(TREND_METRICS).toEqual([
      'completedIntents',
      'inFlightIntents',
      'elapsedHours',
      'waitHours',
      'costUsd',
      'decisionCount',
    ]);
    expect(new Set(TREND_METRICS).size).toBe(6);
  });

  it('fixes the 7 x 24 grid, 8 weeks and 366 days, and leaves the C19 hero fields as they were', () => {
    expect([HEATMAP_DAYS, HEATMAP_HOURS]).toEqual([7, 24]);
    expect(TREND_WEEK_COUNT).toBe(8);
    expect(DAILY_MAX_DAYS).toBe(366);
    expect(HERO_REQUIRED_FIELDS.HeroMetric).toEqual([
      'kind',
      'value',
      'numerator',
      'denominator',
      'points',
      'emptyReason',
    ]);
    expect(HERO_REQUIRED_FIELDS.HeroWeek).toEqual(['weekStart', 'partial']);
  });
});
