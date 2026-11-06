// U12 shared hero contract (C19, src/shared/contracts/value-metrics.ts).
import { describe, expect, it } from 'vitest';
import {
  HERO_EMPTY_REASONS,
  HERO_METRIC_KINDS,
  HERO_REQUIRED_FIELDS,
  HERO_WEEK_COUNT,
  type HeroMetric,
  type HeroMetricsData,
} from '../../../src/shared/contracts/index.ts';

describe('U12 hero contract (C19)', () => {
  it('lists the required fields of each answer item in contract order', () => {
    expect(HERO_REQUIRED_FIELDS.HeroMetricsData).toEqual(['weeks', 'metrics']);
    expect(HERO_REQUIRED_FIELDS.HeroWeek).toEqual(['weekStart', 'partial']);
    expect(HERO_REQUIRED_FIELDS.HeroMetric).toEqual([
      'kind',
      'value',
      'numerator',
      'denominator',
      'points',
      'emptyReason',
    ]);
  });

  it('has the C19 enum values and eight weeks', () => {
    expect(HERO_METRIC_KINDS).toEqual(['human-share', 'cost', 'trace-rate', 'automation-rate']);
    expect(HERO_EMPTY_REASONS).toEqual([
      'no-runs',
      'no-human-decisions',
      'no-approvals',
      'no-cost-ever',
    ]);
    expect(HERO_WEEK_COUNT).toBe(8);
  });

  it('types an answer whose items carry exactly the required fields (cost adds isEstimate)', () => {
    const rate: HeroMetric = {
      kind: 'trace-rate',
      value: 0.75,
      numerator: 6,
      denominator: 8,
      points: [null, null, null, null, null, null, 0.5, 1],
      emptyReason: null,
    };
    const cost: HeroMetric = {
      kind: 'cost',
      value: '1.00',
      numerator: null,
      denominator: null,
      points: ['0.00', '0.00', '0.00', '0.00', '0.00', '0.00', '0.00', '1.00'],
      emptyReason: null,
      isEstimate: true,
    };
    const data: HeroMetricsData = {
      weeks: [{ weekStart: '2026-11-02', partial: true }],
      metrics: [rate, cost],
    };
    expect(Object.keys(data)).toEqual(HERO_REQUIRED_FIELDS.HeroMetricsData);
    expect(Object.keys(data.weeks[0]!)).toEqual(HERO_REQUIRED_FIELDS.HeroWeek);
    expect(Object.keys(rate)).toEqual(HERO_REQUIRED_FIELDS.HeroMetric);
    expect(Object.keys(cost)).toEqual([...HERO_REQUIRED_FIELDS.HeroMetric, 'isEstimate']);
  });
});
