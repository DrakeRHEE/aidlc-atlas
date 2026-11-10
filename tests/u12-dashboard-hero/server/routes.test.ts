// U12 GET /api/v1/metrics/hero through Fastify inject (C19; BR88.7; NFR2.21-NFR2.23, NFR2.26,
// NFR6.22, NFR6.25, NFR7.21): the answer shape in contract order over the real U3/U4/U5/U8 on
// the sample data, no-store, 400 without echoed values, 409 with its log line, no person in
// the answer or the log, and the earlier /reports/summary answer unchanged.
import { afterEach, describe, expect, it } from 'vitest';
import {
  HERO_METRIC_KINDS,
  HERO_REQUIRED_FIELDS,
  type HeroMetricsData,
} from '../../../src/shared/contracts/index.ts';
import {
  call,
  sampleSnapshot,
  u8App,
  type U8App,
} from '../../u8-reports-analytics/fixtures/u8-setup.ts';
import { heroApp, heroSetup, restamp } from '../fixtures/hero-doors.ts';

let open: U8App | null = null;
afterEach(async () => {
  await open?.cleanup();
  open = null;
});

async function sampleApp(level = 'info'): Promise<U8App> {
  open = await u8App(await sampleSnapshot(), { timeZone: 'Asia/Seoul', level });
  return open;
}

const HERO = '/api/v1/metrics/hero';
/** pino's own keys on every line. */
const PINO = new Set(['level', 'time', 'pid', 'hostname', 'msg']);
const ALLOWED: Readonly<Record<string, readonly string[]>> = {
  'hero-built': ['event', 'ms', 'computeMs', 'cached', 'intents', 'runs', 'events'],
  'hero-slow': ['event', 'ms', 'computeMs', 'cached', 'intents', 'runs', 'events'],
  'hero-invalid-input': ['event', 'field'],
  'hero-retry-exhausted': ['event'],
};

describe('U12 GET /metrics/hero', () => {
  it('answers the sample data in contract shape: eight weeks, four metrics in order', async () => {
    const { app } = await sampleApp();
    const res = await call(app, HERO);
    expect(res.status).toBe(200);
    const data = res.body.data as HeroMetricsData;
    expect(Object.keys(data)).toEqual(HERO_REQUIRED_FIELDS.HeroMetricsData);
    expect(data.weeks).toHaveLength(8);
    for (const w of data.weeks) expect(Object.keys(w)).toEqual(HERO_REQUIRED_FIELDS.HeroWeek);
    expect(data.metrics.map((m) => m.kind)).toEqual([...HERO_METRIC_KINDS]);
    for (const m of data.metrics) {
      // U25 (C19 extension, BR231.5): a metric with a value also carries the optional delta,
      // after the required fields (the required list itself is unchanged).
      const extra = [
        ...(m.kind === 'cost' ? ['isEstimate'] : []),
        ...(m.value !== null ? ['delta'] : []),
      ];
      expect(Object.keys(m)).toEqual([...HERO_REQUIRED_FIELDS.HeroMetric, ...extra]);
      expect(m.points).toHaveLength(8);
    }
    expect(res.body.meta?.timeZone).toBe('Asia/Seoul');
    // The sample data has decisions and approvals in the eight weeks.
    expect(data.metrics.find((m) => m.kind === 'trace-rate')!.value).not.toBeNull();
  });

  it('is never cached by the browser (cache-control no-store, 200 and 400)', async () => {
    const { app } = await sampleApp();
    expect((await call(app, HERO)).headers['cache-control']).toBe('no-store');
    expect((await call(app, `${HERO}?x=1`)).headers['cache-control']).toBe('no-store');
  });

  it('refuses an unknown query name with 400 and does not echo the value', async () => {
    const { app } = await sampleApp();
    const res = await call(app, `${HERO}?from=zz-secret-value`);
    expect(res.status).toBe(400);
    expect(res.body.error?.code).toBe('INVALID_INPUT');
    expect(res.body.error?.details?.fields).toEqual([{ field: 'query', reason: 'invalid' }]);
    expect(res.text).not.toContain('zz-secret-value');
  });

  it("refuses a time zone other than the server's (400 timeZone) and takes its own", async () => {
    const { app } = await sampleApp();
    const other = await call(app, `${HERO}?timeZone=UTC`);
    expect(other.status).toBe(400);
    expect(other.body.error?.details?.fields).toEqual([{ field: 'timeZone', reason: 'invalid' }]);
    expect((await call(app, `${HERO}?timeZone=${'A'.repeat(65)}`)).status).toBe(400);
    expect((await call(app, `${HERO}?timeZone=Asia%2FSeoul`)).status).toBe(200);
  });

  it('answers 409 READ_IN_PROGRESS after five mismatches and logs hero-retry-exhausted', async () => {
    const setup = heroSetup({
      afterAwait: (door) => {
        if (door === 'cost') setup.store.set(restamp(setup.store.get(), `h-${Math.random()}`));
      },
    });
    const app = await heroApp(setup);
    const res = await call(app, HERO);
    expect(res.status).toBe(409);
    expect(res.body.error?.code).toBe('READ_IN_PROGRESS');
    expect(setup.log.messages()).toContain('hero-retry-exhausted');
    await app.close();
  });

  it('carries no person name, e-mail address or git: key in the sample answer', async () => {
    const { app, u4 } = await sampleApp();
    const res = await call(app, HERO);
    const slot = await u4.runtime.index.view();
    const names = new Set(
      slot
        .scopeEvents()
        .filter((e) => e.actorKind === 'human' && e.personId !== null)
        .map((e) => e.displayName),
    );
    expect(names.size).toBeGreaterThan(0);
    for (const name of names) expect(res.text).not.toContain(name);
    expect(res.text).not.toContain('@');
    expect(res.text).not.toContain('git:');
  });

  it('logs counts and times only (hero-built, hero-slow, hero-invalid-input)', async () => {
    const setup = heroSetup({ slowMs: -1 });
    const app = await heroApp(setup);
    await call(app, HERO);
    await call(app, `${HERO}?timeZone=Europe%2FSecretville`);
    const lines = setup.log.lines().filter((l) => String(l.event ?? '').startsWith('hero-'));
    expect(lines.map((l) => l.event)).toEqual(['hero-built', 'hero-slow', 'hero-invalid-input']);
    for (const line of lines) {
      const keys = Object.keys(line).filter((k) => !PINO.has(k));
      expect(keys.sort()).toEqual([...ALLOWED[String(line.event)]!].sort());
    }
    expect(setup.log.text()).not.toContain('Secretville');
    await app.close();
  });

  it('leaves the earlier /reports/summary answer unchanged', async () => {
    const { app } = await sampleApp();
    const before = await call(app, '/api/v1/reports/summary');
    await call(app, HERO);
    await call(app, HERO);
    const after = await call(app, '/api/v1/reports/summary');
    expect(after.status).toBe(200);
    expect(after.body).toEqual(before.body);
    // That route keeps its earlier headers too (no-store is the hero route's only).
    expect(after.headers['cache-control']).toBe(before.headers['cache-control']);
  });
});
