// U13 trend and activity cache (performance-design.md sections 2-3, NFR1.41, NFR1.42): an
// answer is kept only when the resolved period ended before today, keyed by the resolved
// dates, the latest 8 per kind, emptied by a new snapshot; a period up to today is computed on
// every request, so current stays equal to /reports/summary while open runs keep running.
import { describe, expect, it } from 'vitest';
import {
  alphaSnapshot,
  auditAt,
  intentRecord,
  NOW,
  run,
} from '../../u8-reports-analytics/fixtures/u8-setup.ts';
import { chartSetup } from '../fixtures/chart-doors.ts';

const HOUR = 3_600_000;
const KEY = 'github.com/demo-real/alpha/default/261101-open';
const snapshot = (snapshotId = 'cache-1') =>
  alphaSnapshot(
    [
      intentRecord({
        slug: 'open',
        dirName: '261101-open',
        status: 'in-flight',
        auditEntries: [auditAt('2026-11-02T01:00:00Z', 1)],
      }),
    ],
    { snapshotId },
  );
// 2026-11-04 is today at NOW (UTC); 2026-11-03 yesterday.
const YESTERDAY = { from: '2026-10-28', to: '2026-11-03' };
const TO_TODAY = { from: '2026-11-02', to: '2026-11-04' };

describe('U13 trend cache', () => {
  it('serves a period that ended yesterday from the cache on the second request', async () => {
    const setup = chartSetup(snapshot(), NOW);
    const first = await setup.metrics.trend(YESTERDAY);
    const second = await setup.metrics.trend(YESTERDAY);
    expect([first.cached, second.cached]).toEqual([false, true]);
    expect(second.data).toBe(first.data);
    expect(setup.metrics.chartBuilds).toBe(1);
    const heat = await setup.metrics.activity(YESTERDAY, false);
    expect((await setup.metrics.activity(YESTERDAY, false)).cached).toBe(true);
    expect(heat.cached).toBe(false);
  });

  it('computes a period that reaches today on every request', async () => {
    const setup = chartSetup(snapshot(), NOW);
    const answers = [await setup.metrics.trend(TO_TODAY), await setup.metrics.trend(TO_TODAY)];
    expect(answers.map((a) => a.cached)).toEqual([false, false]);
    expect((await setup.metrics.activity(TO_TODAY, true)).cached).toBe(false);
    expect(setup.metrics.chartCacheSize('trend')).toBe(0);
  });

  it('keeps current equal to /reports/summary totals while now moves on (an open run grows)', async () => {
    const open = run({
      stageRunId: 'r-open',
      intentKey: KEY,
      startedAt: '2026-11-04T00:00:00Z',
      completedAt: null,
      outcome: 'in-progress',
    });
    const setup = chartSetup(snapshot(), NOW, {
      timelines: new Map([[KEY, { runs: [open], events: [] }]]),
    });
    const seen: number[] = [];
    for (const now of [NOW, NOW + HOUR]) {
      setup.clock.now = now;
      const trend = await setup.metrics.trend(TO_TODAY);
      const summary = await setup.reports.summary(TO_TODAY);
      const elapsed = trend.data.deltas.find((d) => d.metric === 'elapsedHours')!.current;
      expect(elapsed).toBe(summary.data.totals.elapsedHours);
      seen.push(elapsed as number);
    }
    expect(seen).toEqual([3, 4]);
  });

  it('keys the default period by its resolved dates (no query = last week)', async () => {
    const setup = chartSetup(snapshot(), NOW);
    const byDefault = await setup.metrics.trend({});
    expect(byDefault.data.period).toEqual({ from: '2026-10-26', to: '2026-11-01' });
    const explicit = await setup.metrics.trend({ from: '2026-10-26', to: '2026-11-01' });
    expect(explicit.cached).toBe(true);
    expect((await setup.metrics.activity({}, false)).data.period).toEqual(byDefault.data.period);
  });

  it('empties the cache for a new snapshot and keeps the latest 8 periods', async () => {
    const setup = chartSetup(snapshot(), NOW);
    await setup.metrics.trend(YESTERDAY);
    setup.store.set(snapshot('cache-2'));
    expect((await setup.metrics.trend(YESTERDAY)).cached).toBe(false);
    expect(setup.metrics.chartCacheSize('trend')).toBe(1);
    for (let day = 1; day <= 9; day += 1) {
      await setup.metrics.trend({
        from: '2026-10-01',
        to: `2026-10-${String(day).padStart(2, '0')}`,
      });
    }
    expect(setup.metrics.chartCacheSize('trend')).toBe(8);
    // The two oldest (YESTERDAY and 10-01) dropped out; the latest stays.
    expect((await setup.metrics.trend({ from: '2026-10-01', to: '2026-10-01' })).cached).toBe(
      false,
    );
    expect((await setup.metrics.trend({ from: '2026-10-01', to: '2026-10-09' })).cached).toBe(true);
    setup.metrics.clearCache();
    expect(setup.metrics.chartCacheSize('trend')).toBe(0);
  });

  it('decides yesterday and today by the server zone date, not the UTC date', async () => {
    const twice = async (
      s: ReturnType<typeof chartSetup>,
      period: { from: string; to: string },
    ) => {
      await s.metrics.trend(period);
      const trend = (await s.metrics.trend(period)).cached;
      await s.metrics.activity(period, false);
      return [trend, (await s.metrics.activity(period, false)).cached];
    };
    // 2026-11-04 23:30Z is 2026-11-05 08:30 in Seoul: 11-04 is yesterday there (UTC: today).
    const seoul = chartSetup(snapshot(), Date.parse('2026-11-04T23:30:00Z'), {
      timeZone: 'Asia/Seoul',
    });
    expect(await twice(seoul, { from: '2026-11-02', to: '2026-11-04' })).toEqual([true, true]);
    expect(await twice(seoul, { from: '2026-11-02', to: '2026-11-05' })).toEqual([false, false]);
    // 2026-11-05 03:00Z is 2026-11-04 19:00 in Los Angeles: 11-04 is still today there.
    const la = chartSetup(snapshot(), Date.parse('2026-11-05T03:00:00Z'), {
      timeZone: 'America/Los_Angeles',
    });
    expect(await twice(la, { from: '2026-11-02', to: '2026-11-04' })).toEqual([false, false]);
    expect(await twice(la, { from: '2026-11-02', to: '2026-11-03' })).toEqual([true, true]);
  });
});
