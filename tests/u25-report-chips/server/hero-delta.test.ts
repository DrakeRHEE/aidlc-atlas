// U25 hero delta judgement (BR231.1-BR231.3, NFR6.251; performance-design.md section 1): every
// state for the rates (percentage points) and the cost (relative percent), the 0 / missing
// denominators, a missing current value, the comparison instant on ordinary and daylight-saving
// weeks (a gap, a repeated hour, an elapsed time longer than the comparison week) with its
// clamp, and the last-week input cut. Invented values only.
import { describe, expect, it } from 'vitest';
import {
  HERO_METRIC_KINDS,
  type DecisionEvent,
  type HeroMetric,
  type HeroMetricKind,
  type HeroMetricsData,
  type StageRun,
} from '../../../src/shared/contracts/index.ts';
import {
  beforeInstant,
  COMPARE_DAYS,
  comparisonInstant,
  heroMetricDelta,
  withHeroDeltas,
} from '../../../src/server/u8-reports-analytics/value-metrics/hero-delta.ts';
import { heroWeeks } from '../../../src/server/u8-reports-analytics/value-metrics/weeks.ts';

const metric = (kind: HeroMetricKind, value: number | string | null): HeroMetric => ({
  kind,
  value,
  numerator: kind === 'cost' ? null : 1,
  denominator: kind === 'cost' ? null : 4,
  points: new Array<null>(8).fill(null),
  emptyReason: value === null ? (kind === 'cost' ? 'no-cost-ever' : 'no-runs') : null,
  ...(kind === 'cost' ? { isEstimate: true } : {}),
});

const data = (
  values: Readonly<Record<HeroMetricKind, number | string | null>>,
): HeroMetricsData => ({
  weeks: [],
  metrics: HERO_METRIC_KINDS.map((kind) => metric(kind, values[kind])),
});

/** Wall-clock "YYYY-MM-DD HH:MM:SS" and the weekday of an instant in a time zone. */
const wall = (instant: number, timeZone: string): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    hourCycle: 'h23',
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(instant);

const firstStart = (now: number, timeZone: string): number =>
  (heroWeeks(now, timeZone).weeks[0] as { startMs: number }).startMs;

describe('heroMetricDelta - rates in percentage points (BR231.2)', () => {
  it('gives up and down with the signed point difference, unrounded, and the good direction', () => {
    expect(heroMetricDelta(metric('human-share', 0.3), metric('human-share', 0.25))).toEqual({
      state: 'up',
      pct: expect.closeTo(5, 10),
      unit: 'pp',
      goodDirection: 'down',
    });
    const down = heroMetricDelta(metric('trace-rate', 0.5), metric('trace-rate', 0.523));
    expect(down).toMatchObject({ state: 'down', unit: 'pp', goodDirection: 'up' });
    expect(down?.pct).toBeCloseTo(-2.3, 10);
    // From 0% the point difference is still computed (no relative division).
    expect(heroMetricDelta(metric('automation-rate', 0.1), metric('automation-rate', 0))).toEqual({
      state: 'up',
      pct: 10,
      unit: 'pp',
      goodDirection: 'up',
    });
  });

  it('gives none for equal values and new when the comparison window has no value', () => {
    expect(heroMetricDelta(metric('trace-rate', 0.4), metric('trace-rate', 0.4))).toEqual({
      state: 'none',
      goodDirection: 'up',
    });
    expect(heroMetricDelta(metric('human-share', 0.4), metric('human-share', null))).toEqual({
      state: 'new',
      goodDirection: 'down',
    });
    expect(heroMetricDelta(metric('human-share', 0.4), undefined)).toEqual({
      state: 'new',
      goodDirection: 'down',
    });
  });

  it('gives no delta when the current value is missing or not a number (BR231.3, NFR6.251)', () => {
    expect(
      heroMetricDelta(metric('human-share', null), metric('human-share', 0.2)),
    ).toBeUndefined();
    expect(
      heroMetricDelta(metric('trace-rate', Number.NaN), metric('trace-rate', 0.2)),
    ).toBeUndefined();
    expect(
      heroMetricDelta(metric('automation-rate', Number.POSITIVE_INFINITY), undefined),
    ).toBeUndefined();
    // A previous value that is not a number reads as a missing one.
    expect(heroMetricDelta(metric('trace-rate', 0.2), metric('trace-rate', Number.NaN))).toEqual({
      state: 'new',
      goodDirection: 'up',
    });
    // A kind outside the hero table gets no delta (never a guessed direction).
    expect(
      heroMetricDelta({ ...metric('trace-rate', 0.2), kind: 'other' as HeroMetricKind }, undefined),
    ).toBeUndefined();
  });
});

describe('heroMetricDelta - cost as a relative percent in cents (BR231.2)', () => {
  it('gives up / down relative to the comparison cents', () => {
    expect(heroMetricDelta(metric('cost', '120.00'), metric('cost', '100.00'))).toEqual({
      state: 'up',
      pct: 20,
      goodDirection: 'down',
    });
    const down = heroMetricDelta(metric('cost', '97.00'), metric('cost', '100.00'));
    expect(down).toEqual({ state: 'down', pct: -3, goodDirection: 'down' });
    expect(down).not.toHaveProperty('unit');
  });

  it('handles a zero comparison, equal cents and no cost record', () => {
    expect(heroMetricDelta(metric('cost', '0.00'), metric('cost', '0.00'))).toEqual({
      state: 'none',
      goodDirection: 'down',
    });
    expect(heroMetricDelta(metric('cost', '0.01'), metric('cost', '0.00'))).toEqual({
      state: 'new',
      goodDirection: 'down',
    });
    expect(heroMetricDelta(metric('cost', '12.34'), metric('cost', '12.34'))).toEqual({
      state: 'none',
      goodDirection: 'down',
    });
    expect(heroMetricDelta(metric('cost', '12.34'), metric('cost', null))).toEqual({
      state: 'new',
      goodDirection: 'down',
    });
    // No current cost record: no delta; a text that is not a cents amount is no value either.
    expect(heroMetricDelta(metric('cost', null), metric('cost', '1.00'))).toBeUndefined();
    expect(heroMetricDelta(metric('cost', '1.5'), metric('cost', '1.00'))).toBeUndefined();
    expect(heroMetricDelta(metric('cost', '-2.00'), metric('cost', '1.00'))).toEqual({
      state: 'down',
      pct: -300,
      goodDirection: 'down',
    });
  });
});

describe('withHeroDeltas (BR231.1, BR231.5)', () => {
  it('adds delta to each metric with a value and leaves every other field as it was', () => {
    const current = data({
      'human-share': 0.3,
      cost: '50.00',
      'trace-rate': null,
      'automation-rate': 0.5,
    });
    const previous = data({
      'human-share': 0.2,
      cost: '40.00',
      'trace-rate': 0.6,
      'automation-rate': null,
    });
    const out = withHeroDeltas(current, previous);
    expect(out.weeks).toBe(current.weeks);
    expect(out.metrics.map((m) => m.delta?.state)).toEqual(['up', 'up', undefined, 'new']);
    // The trace-rate metric without a value is the same object (no delta field at all).
    expect(out.metrics[2]).toBe(current.metrics[2]);
    expect('delta' in (out.metrics[2] as object)).toBe(false);
    for (const [i, m] of out.metrics.entries()) {
      const { delta: _delta, ...rest } = m;
      expect(rest).toEqual(current.metrics[i]);
    }
  });
});

describe('comparisonInstant (performance-design.md section 1)', () => {
  const UTC = 'UTC';
  const NY = 'America/New_York';

  it('is the same wall-clock time 56 days back on an ordinary week', () => {
    const now = Date.parse('2026-11-11T15:20:30.250Z'); // a Wednesday
    const at = comparisonInstant(now, UTC, firstStart(now, UTC));
    expect(at).toBe(now - COMPARE_DAYS * 86_400_000);
    const seoul = 'Asia/Seoul';
    const k = comparisonInstant(now, seoul, firstStart(now, seoul));
    expect(wall(k, seoul).slice(-8)).toBe(wall(now, seoul).slice(-8));
    expect(wall(k, seoul).slice(0, 3)).toBe(wall(now, seoul).slice(0, 3));
  });

  it('keeps the wall clock across a daylight-saving change and an elapsed time over 167 h', () => {
    // Comparison week 2026-03-09 ... 03-15 holds no change; 2026-03-08 (Sunday) is the spring
    // gap, so the week of 2026-03-02 is 167 h long. "Now" is Sunday 23:30 of the week 8 weeks
    // later (168 h long): 167.5 h after its Monday - more than the comparison week holds.
    const now = Date.parse('2026-05-04T03:30:00Z'); // Sunday 2026-05-03 23:30 EDT
    const at = comparisonInstant(now, NY, firstStart(now, NY));
    expect(wall(at, NY)).toContain('2026-03-08');
    expect(wall(at, NY)).toContain('23:30:00');
    expect(at).toBeLessThan(firstStart(now, NY));
    // A comparison window that spans the autumn change keeps the wall clock too.
    const winter = Date.parse('2026-01-14T14:00:00Z'); // Wednesday 09:00 EST
    const w = comparisonInstant(winter, NY, firstStart(winter, NY));
    expect(wall(w, NY)).toContain('2025-11-19');
    expect(wall(w, NY)).toContain('09:00:00');
  });

  it('takes the nearest earlier instant in a gap and the earlier one of a repeated hour', () => {
    // 2026-05-03 02:30 EDT -> 56 days back is 2026-03-08 02:30, skipped by the spring gap.
    const gapNow = Date.parse('2026-05-03T06:30:00Z');
    const gap = comparisonInstant(gapNow, NY, firstStart(gapNow, NY));
    expect(gap).toBe(Date.parse('2026-03-08T07:00:00Z') - 1); // 01:59:59.999 EST
    // 2026-12-27 01:30 EST -> 56 days back is 2026-11-01 01:30, which happens twice.
    const twiceNow = Date.parse('2026-12-27T06:30:00Z');
    const twice = comparisonInstant(twiceNow, NY, firstStart(twiceNow, NY));
    expect(twice).toBe(Date.parse('2026-11-01T05:30:00Z')); // the EDT one, the earlier
  });

  it('never passes the comparison week end - 1 ms and gives NaN for a clock without a number', () => {
    // Monday 00:00 exactly: 56 days back is the current window's first instant itself.
    const monday = Date.parse('2026-11-09T00:00:00Z');
    const start = firstStart(monday, 'UTC');
    expect(comparisonInstant(monday, 'UTC', start)).toBe(start - 1);
    // A bound before the wall-clock result holds it there.
    const now = Date.parse('2026-11-11T12:00:00Z');
    expect(comparisonInstant(now, 'UTC', 1000)).toBe(999);
    expect(comparisonInstant(Number.NaN, 'UTC', start)).toBeNaN();
  });
});

describe('beforeInstant (performance-design.md section 1)', () => {
  const run = (id: string, startedAt: string): StageRun =>
    ({ stageRunId: id, startedAt, completedAt: null, outcome: 'in-progress' }) as StageRun;
  const event = (id: string, occurredAt: string): DecisionEvent =>
    ({ eventId: id, occurredAt, stageRunId: id }) as unknown as DecisionEvent;

  it('keeps the runs started and the events that happened before the instant', () => {
    const cut = Date.parse('2026-09-16T12:00:00Z');
    const early = run('a', '2026-09-15T00:00:00Z');
    const late = run('b', '2026-09-16T12:00:00Z');
    const events = [event('a', '2026-09-16T11:59:59Z'), event('b', '2026-09-16T12:00:00Z')];
    const out = beforeInstant(
      {
        runs: [early, late],
        runEvents: new Map([
          ['a', [events[0] as DecisionEvent]],
          ['b', [events[1] as DecisionEvent]],
        ]),
        events,
      },
      cut,
    );
    expect(out.runs).toEqual([early]);
    expect([...out.runEvents.keys()]).toEqual(['a']);
    expect(out.events).toEqual([events[0]]);
    // A run with no events keeps no entry.
    const bare = beforeInstant({ runs: [early], runEvents: new Map(), events: [] }, cut);
    expect(bare.runEvents.size).toBe(0);
  });
});
