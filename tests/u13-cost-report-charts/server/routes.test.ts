// U13 routes (C21 /cost/daily, C22 /reports/trend, C23 /reports/activity; security-design.md
// 1-2, observability-design.md): answer shapes, no-store, the open ends and the 366-day rules
// of the daily line, the query checks (U5 drops unknown names, U8 refuses them), the 409 and the
// log lines that carry counts and times only. Made-up records and the sample records.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { CHART_REQUIRED_FIELDS } from '../../../src/shared/contracts/index.ts';
import {
  alphaSnapshot,
  auditAt,
  call,
  intentRecord,
  NOW,
  sampleSnapshot,
  SAMPLE_PERIOD,
  u8App,
  type U8App,
} from '../../u8-reports-analytics/fixtures/u8-setup.ts';
import { chartApp, chartSetup } from '../fixtures/chart-doors.ts';
import { cleanupApps, dailyApp, TODAY } from '../fixtures/daily-world.ts';

let sample: U8App;
beforeAll(async () => {
  sample = await u8App(await sampleSnapshot(), { now: NOW, level: 'debug' });
}, 60_000);
afterAll(async () => {
  await sample.cleanup();
});
afterEach(cleanupApps);

describe('U13 GET /cost/daily (C21)', () => {
  it('answers the C21 shape with no-store, open ends filled in and a dense "0.00" day', async () => {
    const { app } = await dailyApp();
    const res = await call(app, '/api/v1/cost/daily?level=org');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    const data = res.body.data as Record<string, unknown> & {
      points: Array<Record<string, unknown>>;
    };
    expect(Object.keys(data)).toEqual(CHART_REQUIRED_FIELDS.CostDaily);
    expect(Object.keys(data.points[0]!)).toEqual(CHART_REQUIRED_FIELDS.DailyCostPoint);
    expect([data.from, data.to, data.clipped, data.hasCostEver]).toEqual([
      '2026-10-05',
      TODAY,
      false,
      true,
    ]);
    expect(data.points[0]).toEqual({
      date: '2026-10-05',
      usd: '2.00',
      knownCount: 1,
      unknownCount: 0,
    });
    expect(data.points[2]).toEqual({
      date: '2026-10-07',
      usd: '0.00',
      knownCount: 0,
      unknownCount: 0,
    });
    expect(res.body.meta?.timeZone).toBe('Asia/Seoul');
    const clipped = await dailyApp({
      extra: [{ at: '2024-06-01T03:00:00Z', stage: 'old-stage', usd: '4.00' }],
    });
    const long = await call(clipped.app, '/api/v1/cost/daily?level=org');
    expect((long.body.data as { clipped: boolean; points: unknown[] }).clipped).toBe(true);
    expect((long.body.data as { points: unknown[] }).points).toHaveLength(366);
  });

  it('refuses 367 given days (400 field to), answers 404 for an unknown key and drops unknown names', async () => {
    const { app } = await dailyApp();
    const tooLong = await call(app, '/api/v1/cost/daily?level=org&from=2025-01-01&to=2026-01-02');
    expect(tooLong.status).toBe(400);
    expect(tooLong.body.error?.details?.fields).toEqual([{ field: 'to', reason: 'range' }]);
    expect(tooLong.text).not.toContain('2025-01-01');
    const unknown = await call(
      app,
      '/api/v1/cost/daily?level=project&key=github.com%2Fnobody%2Fnone',
    );
    expect(unknown.status).toBe(404);
    const extra = await call(app, '/api/v1/cost/daily?level=org&page=2&color=red');
    expect(extra.status).toBe(200);
  });
});

describe('U13 GET /reports/trend and /reports/activity (C22, C23)', () => {
  it('answers the C22 shape with no-store over the sample records', async () => {
    const res = await call(
      sample.app,
      `/api/v1/reports/trend?from=${SAMPLE_PERIOD.from}&to=${SAMPLE_PERIOD.to}`,
    );
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    const data = res.body.data as {
      deltas: Array<Record<string, unknown>>;
      weekly: Array<{ metrics: Record<string, unknown> }>;
    };
    expect(Object.keys(data)).toEqual(CHART_REQUIRED_FIELDS.ReportTrend);
    expect(data.deltas).toHaveLength(6);
    // U25 (C47, BR232.1): the first delta (completedIntents) also carries the optional
    // goodDirection after the required fields (the required list itself is unchanged).
    expect(Object.keys(data.deltas[0]!)).toEqual([
      ...CHART_REQUIRED_FIELDS.PeriodDelta,
      'goodDirection',
    ]);
    expect(data.weekly).toHaveLength(8);
    expect(Object.keys(data.weekly[0]!)).toEqual(CHART_REQUIRED_FIELDS.TrendWeek);
    expect(Object.keys(data.weekly[0]!.metrics)).toHaveLength(6);
    expect(res.body.meta?.timeZone).toBe('UTC');
  });

  it('answers the C23 shape: 7 x 24 cells, total and max', async () => {
    const res = await call(
      sample.app,
      `/api/v1/reports/activity?from=${SAMPLE_PERIOD.from}&to=${SAMPLE_PERIOD.to}`,
    );
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    const data = res.body.data as {
      cells: number[][];
      total: number;
      max: number;
      humanOnly: boolean;
    };
    expect(Object.keys(data)).toEqual(CHART_REQUIRED_FIELDS.ActivityHeatmap);
    expect(data.cells).toHaveLength(7);
    expect(data.cells.every((row) => row.length === 24)).toBe(true);
    expect(data.total).toBe(data.cells.flat().reduce((n, c) => n + c, 0));
    expect(data.total).toBeGreaterThan(0);
    expect(data.humanOnly).toBe(false);
  });

  it('takes humanOnly=true (200) and refuses humanOnly=x (400 field humanOnly)', async () => {
    const human = await call(
      sample.app,
      `/api/v1/reports/activity?from=${SAMPLE_PERIOD.from}&to=${SAMPLE_PERIOD.to}&humanOnly=true`,
    );
    expect(human.status).toBe(200);
    expect((human.body.data as { humanOnly: boolean }).humanOnly).toBe(true);
    const bad = await call(sample.app, '/api/v1/reports/activity?humanOnly=x');
    expect(bad.status).toBe(400);
    expect(bad.body.error?.details?.fields).toEqual([{ field: 'humanOnly', reason: 'invalid' }]);
    // humanOnly is not a /reports/trend name.
    const trend = await call(sample.app, '/api/v1/reports/trend?humanOnly=true');
    expect(trend.body.error?.details?.fields).toEqual([{ field: 'query', reason: 'invalid' }]);
  });

  it('refuses another time zone, half a period and an unknown name (400, field names only)', async () => {
    for (const [url, field] of [
      ['/api/v1/reports/trend?timeZone=Asia%2FSeoul', 'timeZone'],
      ['/api/v1/reports/activity?from=2026-10-01', 'to'],
      ['/api/v1/reports/trend?from=2026-10-01&to=2026-10-31&extra=1', 'query'],
    ] as const) {
      const res = await call(sample.app, url);
      expect(res.status).toBe(400);
      expect(res.body.error?.details?.fields).toEqual([{ field, reason: 'invalid' }]);
    }
  });

  it('answers 409 READ_IN_PROGRESS after five snapshot mismatches and logs report-retry-exhausted', async () => {
    const setup = chartSetup(alphaSnapshot([]), NOW, { snapshotIdOf: () => 'another' });
    const app = await chartApp(setup);
    try {
      const trend = await call(app, '/api/v1/reports/trend?from=2026-10-26&to=2026-11-01');
      expect(trend.status).toBe(409);
      expect(trend.body.error?.code).toBe('READ_IN_PROGRESS');
      const heat = await call(app, '/api/v1/reports/activity?humanOnly=true');
      expect(heat.status).toBe(409);
      const exhausted = setup.log.lines().filter((l) => l.event === 'report-retry-exhausted');
      expect(exhausted.map((l) => l.kind)).toEqual(['trend', 'activity']);
    } finally {
      await app.close();
    }
  });

  it('logs kind, time and counts only - no date, name or amount', async () => {
    const setup = chartSetup(
      alphaSnapshot([
        intentRecord({
          slug: 'secret',
          dirName: '261001-secret-launch',
          auditEntries: [auditAt('2026-10-27T09:00:00Z', 1)],
        }),
      ]),
      NOW,
    );
    const app = await chartApp(setup);
    try {
      await call(app, '/api/v1/reports/trend?from=2026-10-26&to=2026-11-01');
      await call(app, '/api/v1/reports/activity?from=2026-10-26&to=2026-11-01&humanOnly=false');
      await call(app, '/api/v1/reports/activity?from=2026-10-26&to=2026-11-01&humanOnly=maybe');
      const lines = setup.log.lines().filter((l) => String(l.event ?? '').startsWith('report-'));
      expect(lines.map((l) => [l.event, l.kind ?? l.field])).toEqual([
        ['report-built', 'trend'],
        ['report-built', 'activity'],
        ['report-invalid-input', 'humanOnly'],
      ]);
      for (const line of lines.slice(0, 2)) {
        const { level: _l, time: _t, pid: _p, hostname: _h, msg: _m, ...rest } = line;
        expect(Object.keys(rest).sort()).toEqual(['cached', 'event', 'intents', 'kind', 'ms']);
      }
      expect(setup.log.text()).not.toContain('secret-launch');
      expect(setup.log.text()).not.toContain('2026-10-26');
      expect(setup.log.text()).not.toContain('maybe');
    } finally {
      await app.close();
    }
  });
});
