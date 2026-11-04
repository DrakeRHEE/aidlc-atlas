// U8 routes through Fastify inject (C8 with the U8 additions; BR61.3, BR68.1, BR69.1, NFR2.41,
// NFR2.44, NFR6.63, NFR1.64, NFR1.69, NFR6.65): answer shapes in contract order, no person
// fields, 400 without echoed values, 404 kinds, GET only, 409 after five mismatches, the
// analytics cache, answer sizes at the design limit, and the time match with U4's totals.
import { afterEach, describe, expect, it } from 'vitest';
import {
  ANALYTICS_KINDS,
  REPORT_REQUIRED_FIELDS,
  type BottleneckAnalytics,
  type OrgComparisonAnalytics,
  type PeriodSummary,
  type QualityAnalytics,
  type RuleSpreadAnalytics,
} from '../../../src/shared/contracts/index.ts';
import type { WorkspaceRecord } from '../../../src/server/record-reader/index.ts';
import { ANALYTICS_CACHE_SIZE } from '../../../src/server/u8-reports-analytics/index.ts';
import { syntheticWorld } from '../fixtures/synthetic.ts';
import {
  alphaSnapshot,
  auditAt,
  call,
  intentRecord,
  keysOf,
  sampleSnapshot,
  snapshotOf,
  u8App,
  u8Double,
  u8DoubleApp,
  type U8App,
} from '../fixtures/u8-setup.ts';

let open: U8App | null = null;
afterEach(async () => {
  await open?.cleanup();
  open = null;
});

async function sampleApp(): Promise<U8App> {
  open = await u8App(await sampleSnapshot(), { timeZone: 'Asia/Seoul' });
  return open;
}

const PERSON_KEYS = [
  'personId',
  'personKey',
  'displayName',
  'email',
  'emails',
  'author',
  'reviewer',
];

describe('U8 routes', () => {
  it('answers in contract field order: the summary, its rows and the four analytics', async () => {
    const { app } = await sampleApp();
    const summary = (await call(app, '/api/v1/reports/summary')).body.data as PeriodSummary;
    expect(Object.keys(summary)).toEqual(REPORT_REQUIRED_FIELDS.PeriodSummary);
    expect(Object.keys(summary.period)).toEqual(REPORT_REQUIRED_FIELDS.ReportPeriodRange);
    expect(Object.keys(summary.totals)).toEqual(REPORT_REQUIRED_FIELDS.SummaryMetrics);
    for (const row of summary.byOrg) {
      expect(Object.keys(row)).toEqual(REPORT_REQUIRED_FIELDS.OrgSummaryRow);
      expect(Object.keys(row.metrics)).toEqual(REPORT_REQUIRED_FIELDS.SummaryMetrics);
    }
    const b = (await call(app, '/api/v1/analytics/bottleneck')).body.data as BottleneckAnalytics;
    for (const row of [...b.byStage, ...b.byOrg]) {
      expect(Object.keys(row)).toEqual(REPORT_REQUIRED_FIELDS.BottleneckRow);
    }
    expect(b.byStage.length).toBeGreaterThan(0);
    const q = (await call(app, '/api/v1/analytics/quality')).body.data as QualityAnalytics;
    for (const bucket of q.buckets)
      expect(Object.keys(bucket)).toEqual(REPORT_REQUIRED_FIELDS.QualityBucket);
    const o = (await call(app, '/api/v1/analytics/org-comparison')).body
      .data as OrgComparisonAnalytics;
    for (const row of o.rows)
      expect(Object.keys(row)).toEqual(REPORT_REQUIRED_FIELDS.OrgComparisonRow);
    expect(o.rows.map((r) => r.orgKey)).toEqual([
      'github.com/demo-data',
      'github.com/demo-platform',
      'unassigned',
    ]);
    const r = (await call(app, '/api/v1/analytics/rule-spread')).body.data as RuleSpreadAnalytics;
    for (const g of r.groups) expect(Object.keys(g)).toEqual(REPORT_REQUIRED_FIELDS.RuleGroup);
    for (const s of r.bySpace)
      expect(Object.keys(s)).toEqual(REPORT_REQUIRED_FIELDS.RuleSpaceCount);
  });

  it('sends no person fields and answers GET only (NFR2.44)', async () => {
    const { app } = await sampleApp();
    const paths = [
      '/api/v1/reports/summary',
      ...ANALYTICS_KINDS.map((k) => `/api/v1/analytics/${k}`),
    ];
    for (const path of paths) {
      const res = await call(app, path);
      expect(res.status, path).toBe(200);
      const keys = keysOf(res.body.data);
      expect(
        PERSON_KEYS.filter((k) => keys.has(k)),
        path,
      ).toEqual([]);
      expect(res.text, path).not.toMatch(/Kim Minji|Park Seoyeon|@example\.com/);
      expect((await call(app, path, 'POST')).status, path).toBe(404);
    }
  });

  it('answers 400 with the field name only, never the value sent (BR61.3, NFR2.41)', async () => {
    const { app } = await sampleApp();
    const cases: Array<[string, string]> = [
      ['/api/v1/reports/summary?from=2026-02-30&to=2026-03-01', 'from'],
      ['/api/v1/reports/summary?from=2026-10-01', 'to'],
      ['/api/v1/reports/summary?from=2026-10-31&to=2026-10-01', 'from'],
      ['/api/v1/reports/summary?from=26-10-01&to=2026-10-31', 'from'],
      ['/api/v1/reports/summary?from=1999-12-31&to=2026-10-31', 'from'],
      ['/api/v1/reports/summary?timeZone=Europe%2FBerlin', 'timeZone'],
      [`/api/v1/reports/summary?timeZone=${'A'.repeat(65)}`, 'timeZone'],
      ['/api/v1/reports/summary?foo=secret-value', 'query'],
      ['/api/v1/analytics/bottleneck?from=2026-10-01', 'to'],
      ['/api/v1/analytics/org-comparison?from=2026-10-01&to=2026-10-31', 'from'],
      ['/api/v1/analytics/rule-spread?to=2026-10-31', 'from'],
    ];
    for (const [url, field] of cases) {
      const res = await call(app, url);
      expect(res.status, url).toBe(400);
      expect(res.body.error?.code, url).toBe('INVALID_INPUT');
      expect(res.body.error?.details?.fields, url).toEqual([{ field, reason: 'invalid' }]);
      expect(res.text, url).not.toMatch(/2026-02-30|26-10-01|1999-12-31|Europe|AAAA|secret-value/);
      expect(res.body.meta, url).toBeUndefined();
    }
    const ok = await call(
      app,
      '/api/v1/reports/summary?timeZone=Asia%2FSeoul&from=2026-10-01&to=2026-10-31',
    );
    expect(ok.status).toBe(200);
  });

  it('answers 404 for kinds that are not the four, tool-links included (BR69.1)', async () => {
    const { app } = await sampleApp();
    for (const kind of ['tool-links', 'unknown', 'Bottleneck', 'x'.repeat(100)]) {
      const res = await call(app, `/api/v1/analytics/${kind}`);
      expect(res.status, kind).toBe(404);
      expect(res.body.error?.code, kind).toBe('NOT_FOUND');
    }
  });

  it('answers 409 READ_IN_PROGRESS after five snapshot mismatches, and retries a single one (NFR6.63)', async () => {
    const snapshot = alphaSnapshot([intentRecord({ slug: 'one' })]);
    const always = u8Double(snapshot, { snapshotIdOf: () => 'another-snapshot' });
    const app = await u8DoubleApp(always);
    for (const path of ['/api/v1/reports/summary', '/api/v1/analytics/org-comparison']) {
      const res = await call(app, path);
      expect(res.status, path).toBe(409);
      expect(res.body.error?.code).toBe('READ_IN_PROGRESS');
    }
    expect(always.doors.calls.decisions).toBe(10);
    // The snapshot changes once while U3 answers: one more pass, then an answer.
    let swapped = false;
    const once = u8Double(snapshot, {
      afterAwait: (door) => {
        if (door === 'directory' && !swapped) {
          swapped = true;
          once.store.set(alphaSnapshot([intentRecord({ slug: 'one' })], { snapshotId: 'snap-2' }));
        }
      },
    });
    const res = await call(await u8DoubleApp(once), '/api/v1/reports/summary');
    expect(res.status).toBe(200);
    expect(res.body.meta?.snapshotId).toBe('snap-2');
    expect(once.doors.calls.directory).toBe(2);
  });

  it('reuses analytics answers per snapshot and period, keeps the latest 8, and empties on a new snapshot (NFR1.64, NFR1.69)', async () => {
    const setup = u8Double(alphaSnapshot([intentRecord({ slug: 'one' })]));
    const { reports } = setup;
    await reports.analytics('bottleneck', {});
    const again = await reports.analytics('bottleneck', {});
    expect(again.cached).toBe(true);
    expect(reports.builds).toBe(1);
    for (let d = 1; d <= ANALYTICS_CACHE_SIZE + 1; d += 1) {
      const day = `2026-10-${String(d).padStart(2, '0')}`;
      await reports.analytics('quality', { from: day, to: day });
    }
    expect(reports.cacheSize).toBe(ANALYTICS_CACHE_SIZE);
    // The first answer was dropped (oldest first).
    expect((await reports.analytics('bottleneck', {})).cached).toBe(false);
    setup.store.set(alphaSnapshot([intentRecord({ slug: 'one' })], { snapshotId: 'snap-new' }));
    expect(
      (await reports.analytics('quality', { from: '2026-10-09', to: '2026-10-09' })).cached,
    ).toBe(false);
    expect(reports.cacheSize).toBe(1);
  });

  it('computes all-time quality again on a new day, so a new month bucket appears (NFR1.64)', async () => {
    const snapshot = alphaSnapshot([
      intentRecord({ slug: 'one', auditEntries: [auditAt('2026-10-05T00:00:00.000Z')] }),
    ]);
    const clock = { now: Date.parse('2026-10-31T12:00:00Z'), timeZone: 'UTC' };
    const { reports } = u8Double(snapshot, clock);
    const months = async () =>
      ((await reports.analytics('quality', {})).data as QualityAnalytics).buckets.map(
        (b) => b.bucketStart,
      );
    expect(await months()).toEqual(['2026-10-05']);
    expect((await reports.analytics('quality', {})).cached).toBe(true);
    clock.now = Date.parse('2026-11-01T00:30:00Z');
    expect(await months()).toEqual(['2026-10-05', '2026-11-01']);
    // A period of its own does not depend on the day.
    await reports.analytics('quality', { from: '2026-10-01', to: '2026-10-31' });
    clock.now = Date.parse('2026-11-02T00:30:00Z');
    expect(
      (await reports.analytics('quality', { from: '2026-10-01', to: '2026-10-31' })).cached,
    ).toBe(true);
  });

  it('keeps every answer within its size at the design limit (NFR1.63: 10 KB, NFR1.69: 1 MB)', async () => {
    const world = syntheticWorld();
    const setup = u8Double(world.snapshot, {
      timelineOf: world.timelineOf,
      projects: world.projects,
      judgement: world.judgement,
      cost: world.cost,
    });
    const app = await u8DoubleApp(setup);
    const summary = await call(app, '/api/v1/reports/summary?from=2026-01-01&to=2026-12-31');
    expect(summary.status).toBe(200);
    expect(summary.bytes).toBeLessThanOrEqual(10 * 1024);
    for (const kind of ANALYTICS_KINDS) {
      const res = await call(app, `/api/v1/analytics/${kind}`);
      expect(res.status, kind).toBe(200);
      expect(res.bytes, kind).toBeLessThanOrEqual(1024 * 1024);
    }
  });

  it('matches U4 /decisions/totals for the finished sample intents over all time (BR62.3, NFR6.65)', async () => {
    const sample = await sampleSnapshot();
    const finished = sample.workspaces.map(({ projectKey: _key, ...ws }): WorkspaceRecord => ({
      ...ws,
      spaces: ws.spaces.map((s) => ({
        ...s,
        intents: s.intents.filter((i) => i.status === 'complete'),
      })),
    }));
    open = await u8App(snapshotOf(finished, { snapshotId: 'finished', dataMode: 'demo' }), {
      timeZone: 'Asia/Seoul',
    });
    const summary = (await call(open.app, '/api/v1/reports/summary?from=2000-01-01&to=2100-12-31'))
      .body.data as PeriodSummary;
    const totals = (await call(open.app, '/api/v1/decisions/totals')).body.data as {
      elapsedHours: number;
      waitHours: number;
    };
    expect(summary.totals.completedIntents).toBe(4);
    expect(summary.totals.elapsedHours).toBeCloseTo(totals.elapsedHours, 9);
    expect(summary.totals.waitHours).toBeCloseTo(totals.waitHours, 9);
    expect(totals.elapsedHours).toBeGreaterThan(0);
  });
});
