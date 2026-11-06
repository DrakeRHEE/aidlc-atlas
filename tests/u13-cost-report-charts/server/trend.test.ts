// U13 report trend (C22, BR96.1, BR96.2; AC6.3.1-AC6.3.3): the change rule of one number, the
// previous period, the eight weeks, and - over the real U3, U4 and U5 behind U8 on the sample
// records - current values and week values equal to /reports/summary of the same dates.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TREND_METRICS, type SummaryMetrics } from '../../../src/shared/contracts/index.ts';
import {
  buildTrend,
  deltaOf,
  previousRange,
  trendWeeks,
} from '../../../src/server/u8-reports-analytics/value-metrics/trend.ts';
import {
  alphaSnapshot,
  approvedRun,
  auditAt,
  calcIntent,
  intentRecord,
  NOW,
  sampleSnapshot,
  SAMPLE_PERIOD,
  u8App,
  type U8App,
} from '../../u8-reports-analytics/fixtures/u8-setup.ts';
import { chartSetup, NO_TREND_COST } from '../fixtures/chart-doors.ts';

const ms = (iso: string): number => Date.parse(iso);

let server: U8App;
beforeAll(async () => {
  server = await u8App(await sampleSnapshot(), { now: NOW });
}, 60_000);
afterAll(async () => {
  await server.cleanup();
});

const totals = async (from: string, to: string): Promise<SummaryMetrics> =>
  (await server.u8.reports.summary({ from, to })).data.totals;

describe('U13 trend: the change of one number (BR96.1)', () => {
  it('gives 12 against 10 a change of 0.2 (AC6.3.3)', () => {
    expect(deltaOf('decisionCount', 12, 10, true)).toEqual({
      metric: 'decisionCount',
      current: 12,
      previous: 10,
      change: 0.2,
      isNew: false,
    });
  });

  it('gives equal values a change of 0 and two zeros no change and no new', () => {
    expect(deltaOf('completedIntents', 5, 5, true).change).toBe(0);
    expect(deltaOf('completedIntents', 0, 0, true)).toMatchObject({ change: null, isNew: false });
  });

  it('marks a number new when the previous value is 0 and the current one is above it (AC6.3.2)', () => {
    expect(deltaOf('inFlightIntents', 3, 0, true)).toMatchObject({ change: null, isNew: true });
    // A null on either side never counts as new.
    expect(deltaOf('costUsd', '1.00', null, true)).toMatchObject({ change: null, isNew: false });
  });

  it('compares the cost in cents and carries costHasUnpriced from either period', () => {
    expect(deltaOf('costUsd', '12.34', '10.00', true).change).toBeCloseTo(0.234, 10);
    expect(deltaOf('costUsd', '0.10', '0.00', true)).toMatchObject({ isNew: true });
    const intents = [calcIntent({ auditTimes: ['2026-10-01T00:00:00Z'] })];
    const span = (from: string, to: string, hasUnpriced: boolean) => ({
      from,
      to,
      startMs: ms(`${from}T00:00:00Z`),
      endMs: ms(`${to}T00:00:00Z`) + 86_400_000,
      cost: { ...NO_TREND_COST, hasCostEver: true, totalCents: 1234, hasUnpriced },
    });
    const trend = buildTrend({
      intents,
      orgs: [],
      now: NOW,
      current: span('2026-10-26', '2026-11-01', false),
      previous: span('2026-10-19', '2026-10-25', true),
      weeks: [],
    });
    expect(trend.costHasUnpriced).toBe(true);
    expect(trend.deltas.find((d) => d.metric === 'costUsd')).toMatchObject({
      current: '12.34',
      previous: '12.34',
      change: 0,
    });
  });
});

describe('U13 trend: periods and weeks (BR96.1, BR96.2)', () => {
  it('has current values equal to /reports/summary totals of the same period (sample records)', async () => {
    const { data } = await server.u8.hero.trend(SAMPLE_PERIOD);
    const now = await totals(SAMPLE_PERIOD.from, SAMPLE_PERIOD.to);
    expect(data.previousPeriod).toEqual({ from: '2026-08-31', to: '2026-09-30' });
    const before = await totals(data.previousPeriod!.from, data.previousPeriod!.to);
    expect(data.deltas.map((d) => d.metric)).toEqual(TREND_METRICS);
    for (const d of data.deltas) {
      expect(d.current).toEqual(now[d.metric]);
      expect(d.previous).toEqual(before[d.metric]);
    }
  });

  it('says the previous period has no data when it ends before the first audit entry', async () => {
    const snapshot = alphaSnapshot([
      intentRecord({
        slug: 'one',
        dirName: '261001-one',
        auditEntries: [auditAt('2026-10-28T09:00:00Z', 1)],
      }),
    ]);
    const setup = chartSetup(snapshot, NOW);
    const answer = await setup.metrics.trend({ from: '2026-10-26', to: '2026-11-01' });
    expect(answer.data.previousPeriod).toEqual({ from: '2026-10-19', to: '2026-10-25' });
    expect(answer.data.previousHasData).toBe(false);
    expect(answer.data.deltas.every((d) => d.change === null && !d.isNew)).toBe(true);
    // A first entry inside the previous period: data now exists before its end.
    const earlier = alphaSnapshot([
      intentRecord({
        slug: 'one',
        dirName: '261001-one',
        auditEntries: [auditAt('2026-10-20T09:00:00Z', 1)],
      }),
    ]);
    const second = chartSetup(earlier, NOW);
    expect(
      (await second.metrics.trend({ from: '2026-10-26', to: '2026-11-01' })).data.previousHasData,
    ).toBe(true);
  });

  it('gives no previous period (null, no data) when it would start before 2000-01-01', async () => {
    expect(previousRange({ from: '2000-01-01', to: '2000-01-07' })).toBeNull();
    expect(previousRange({ from: '2000-01-08', to: '2000-01-14' })).toEqual({
      from: '2000-01-01',
      to: '2000-01-07',
    });
    const setup = chartSetup(alphaSnapshot([]), NOW);
    const answer = await setup.metrics.trend({ from: '2000-01-01', to: '2000-01-07' });
    expect(answer.data.previousPeriod).toBeNull();
    expect(answer.data.previousHasData).toBe(false);
    expect(answer.data.deltas.every((d) => d.previous === null)).toBe(true);
    // The previous summary was never asked: one current + eight weeks.
    expect(setup.calls.cost).toBe(9);
  });

  it('gives eight weeks, partial when cut by the period end or by now, each equal to that week summary', () => {
    // Period ends on a Wednesday before now: its week is cut there.
    const cut = trendWeeks(ms('2026-10-29T00:00:00Z'), NOW, 'UTC');
    expect(cut).toHaveLength(8);
    expect(cut.at(-1)).toMatchObject({ weekStart: '2026-10-26', to: '2026-10-28', partial: true });
    expect(cut.slice(0, 7).every((w) => !w.partial)).toBe(true);
    // Period ends on a Sunday before now: no week is partial.
    const whole = trendWeeks(ms('2026-11-02T00:00:00Z'), NOW, 'UTC');
    expect(whole.at(-1)).toMatchObject({
      weekStart: '2026-10-26',
      to: '2026-11-01',
      partial: false,
    });
    // Period runs past now: the last week is cut by now.
    const running = trendWeeks(ms('2026-11-09T00:00:00Z'), NOW, 'UTC');
    expect(running.at(-1)).toMatchObject({
      weekStart: '2026-11-02',
      to: '2026-11-04',
      partial: true,
    });
    expect(running.at(-1)!.endMs).toBe(NOW);
  });

  it('gives each whole week the values of /reports/summary over that week (sample records)', async () => {
    const { weekly } = (await server.u8.hero.trend({ from: '2026-10-26', to: '2026-11-01' })).data;
    expect(weekly.map((w) => w.weekStart)).toEqual([
      '2026-09-07',
      '2026-09-14',
      '2026-09-21',
      '2026-09-28',
      '2026-10-05',
      '2026-10-12',
      '2026-10-19',
      '2026-10-26',
    ]);
    for (const week of weekly) {
      const sunday = new Date(ms(`${week.weekStart}T00:00:00Z`) + 6 * 86_400_000)
        .toISOString()
        .slice(0, 10);
      const expected = await totals(week.weekStart, sunday);
      for (const m of TREND_METRICS) expect(week.metrics[m]).toEqual(expected[m]);
    }
  });
});

describe('U13 trend: daylight saving and half-hour zones (BR96.2, NFR8.41)', () => {
  const KEY = 'github.com/demo-real/alpha/default/261026-dst';
  const zoneSnapshot = () =>
    alphaSnapshot([
      intentRecord({
        slug: 'dst',
        dirName: '261026-dst',
        status: 'in-flight',
        auditEntries: [auditAt('2026-10-20T12:00:00Z', 1)],
      }),
    ]);
  // A run across the night the New York clocks go back (2026-11-01 02:00 EDT -> 01:00 EST).
  const across = approvedRun('r-dst', '2026-10-31T12:00:00Z', '2026-11-02T12:00:00Z');

  it('gives the week with the DST end 169 hours and current values equal to /reports/summary (America/New_York)', async () => {
    const weeks = trendWeeks(ms('2026-11-02T05:00:00Z'), NOW, 'America/New_York');
    const last = weeks.at(-1)!;
    // Monday 2026-10-26 00:00 EDT (04:00Z) to Monday 2026-11-02 00:00 EST (05:00Z).
    expect(last).toMatchObject({ weekStart: '2026-10-26', to: '2026-11-01', partial: false });
    expect(last.startMs).toBe(ms('2026-10-26T04:00:00Z'));
    expect((last.endMs - last.startMs) / 3_600_000).toBe(169);
    const setup = chartSetup(zoneSnapshot(), NOW, {
      timeZone: 'America/New_York',
      timelines: new Map([[KEY, { runs: [across], events: [] }]]),
    });
    const period = { from: '2026-10-26', to: '2026-11-01' };
    const trend = await setup.metrics.trend(period);
    const summary = await setup.reports.summary(period);
    for (const d of trend.data.deltas) {
      expect(d.current, d.metric).toEqual(summary.data.totals[d.metric]);
    }
    // 2026-10-31 08:00 EDT to the week end 2026-11-02 00:00 EST: 41 hours.
    expect(trend.data.deltas.find((d) => d.metric === 'elapsedHours')!.current).toBe(41);
    expect(trend.data.weekly.at(-1)!.metrics.elapsedHours).toBe(41);
  });

  it('starts the weeks at the local Monday midnight in a half-hour zone (Asia/Kolkata)', async () => {
    const weeks = trendWeeks(ms('2026-11-01T18:30:00Z'), NOW, 'Asia/Kolkata');
    // Monday 2026-10-26 00:00 IST is 2026-10-25 18:30Z.
    expect(weeks.at(-1)).toMatchObject({ weekStart: '2026-10-26', partial: false });
    expect(weeks.at(-1)!.startMs).toBe(ms('2026-10-25T18:30:00Z'));
    expect(weeks.at(-1)!.endMs).toBe(ms('2026-11-01T18:30:00Z'));
    const setup = chartSetup(zoneSnapshot(), NOW, {
      timeZone: 'Asia/Kolkata',
      timelines: new Map([[KEY, { runs: [across], events: [] }]]),
    });
    const period = { from: '2026-10-26', to: '2026-11-01' };
    const trend = await setup.metrics.trend(period);
    const summary = await setup.reports.summary(period);
    for (const d of trend.data.deltas) {
      expect(d.current, d.metric).toEqual(summary.data.totals[d.metric]);
    }
    // 2026-10-31 12:00Z to the week end 2026-11-01 18:30Z: 30.5 hours.
    expect(trend.data.deltas.find((d) => d.metric === 'elapsedHours')!.current).toBe(30.5);
  });
});
