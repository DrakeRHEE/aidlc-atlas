// U25 contract extensions (BR231.5, BR232.2, BR235.4; NFR7.251): three optional fields only -
// HeroMetric.delta, PeriodDelta.goodDirection and Delta.unit. The three required-field lists
// stay as they were, the new fields are not in them, and the contract files keep their import
// shape (value-metrics.ts takes only the Delta type from value-insights.ts; value-insights.ts
// and charts.ts import no other contract file), so there is no cycle.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CHART_REQUIRED_FIELDS,
  HERO_REQUIRED_FIELDS,
  VALUE_INSIGHTS_REQUIRED_FIELDS,
  type Delta,
  type HeroMetric,
  type PeriodDelta,
} from '../../../src/shared/contracts/index.ts';

const source = (name: string): string =>
  readFileSync(new URL(`../../../src/shared/contracts/${name}`, import.meta.url), 'utf8');

/** Every `from '...'` module specifier of a source text. */
const imports = (text: string): string[] =>
  [...text.matchAll(/^import[^;]*?from\s+'([^']+)'/gms)].map((m) => m[1] as string);

describe('U25 contract extensions (NFR7.251)', () => {
  it('keeps the three required-field lists exactly as before', () => {
    expect(HERO_REQUIRED_FIELDS).toEqual({
      HeroMetricsData: ['weeks', 'metrics'],
      HeroWeek: ['weekStart', 'partial'],
      HeroMetric: ['kind', 'value', 'numerator', 'denominator', 'points', 'emptyReason'],
    });
    expect(CHART_REQUIRED_FIELDS.PeriodDelta).toEqual([
      'metric',
      'current',
      'previous',
      'change',
      'isNew',
    ]);
    expect(VALUE_INSIGHTS_REQUIRED_FIELDS.Delta).toEqual(['state']);
  });

  it('adds the new fields as optional ones outside those lists', () => {
    const delta: Delta = { state: 'up', pct: 2.5, unit: 'pp', goodDirection: 'down' };
    const metric: HeroMetric = {
      kind: 'human-share',
      value: 0.25,
      numerator: 1,
      denominator: 4,
      points: [],
      emptyReason: null,
      delta,
    };
    const period: PeriodDelta = {
      metric: 'costUsd',
      current: '2.00',
      previous: '1.00',
      change: 1,
      isNew: false,
      goodDirection: 'down',
    };
    expect(metric.delta?.unit).toBe('pp');
    expect(period.goodDirection).toBe('down');
    expect(HERO_REQUIRED_FIELDS.HeroMetric).not.toContain('delta');
    expect(CHART_REQUIRED_FIELDS.PeriodDelta).not.toContain('goodDirection');
    expect(VALUE_INSIGHTS_REQUIRED_FIELDS.Delta).not.toContain('unit');
  });

  it('keeps the contract imports acyclic: only value-metrics.ts takes the Delta type', () => {
    const metrics = source('value-metrics.ts');
    expect(imports(metrics)).toEqual(['./value-insights.ts']);
    expect(metrics).toMatch(/^import type \{ Delta \} from '\.\/value-insights\.ts';$/m);
    expect(imports(source('value-insights.ts'))).toEqual([]);
    // charts.ts keeps its one earlier import (the cost level type) and gains none.
    expect(imports(source('charts.ts'))).toEqual(['./cost.ts']);
  });
});
