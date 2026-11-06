// U13 scale (NFR1.41-NFR1.43, performance-design.md section 7): the three chart routes over the
// real U3, U4 and U5 behind U8 at 2,000 intents (charts-world.ts). The U4 timelines and the U5
// bundle are built by a warm-up request first (their first-build cost is measured by the U8
// scale tests); then one more warm-up and the median of five timed requests. "No cache" empties
// the trend / activity cache before every request (clearCache). Limits double when CI=true.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { SynthWorld } from '../../u5-cost/fixtures/synth-cost.ts';
import { call, u8App, type U8App } from '../../u8-reports-analytics/fixtures/u8-setup.ts';
import { chartsWorld, SCALE_NOW } from '../fixtures/charts-world.ts';

const ALLOW = process.env.CI === 'true' ? 2 : 1;
// Last week at SCALE_NOW (ended before today: cached) and a week that reaches today.
const LAST_WEEK = 'from=2026-10-19&to=2026-10-25';
const TO_TODAY = 'from=2026-10-22&to=2026-10-28';
// Both dates given, exactly 366 days.
const DAILY = '/api/v1/cost/daily?level=org&from=2025-10-28&to=2026-10-28';

let world: SynthWorld;
let server: U8App;

beforeAll(async () => {
  world = chartsWorld();
  server = await u8App(world.snapshot, { now: SCALE_NOW });
  // Route compilation, the U3 lists, the U4 timelines and the U5 bundle.
  expect((await call(server.app, `/api/v1/reports/summary?${LAST_WEEK}`)).status).toBe(200);
  const scope = await server.u8.hero.scope();
  // The scale of this run (recorded in code-summary.md).
  process.stdout.write(
    `U13 scale: intents ${scope.intentKeys.length}, audit entries ${world.entryCount}, ` +
      `stage costs ${world.costCount}, runs ${scope.runs.length} ` +
      `(${(scope.runs.length / scope.intentKeys.length).toFixed(1)} per intent), ` +
      `events ${scope.events.length}\n`,
  );
}, 180_000);
afterAll(async () => {
  await server.cleanup();
});

/** Warm-up 1 + the median of 5 timed requests (ms). */
async function median(url: string, before?: () => void): Promise<number> {
  const timed: number[] = [];
  for (let i = 0; i < 6; i += 1) {
    before?.();
    const started = performance.now();
    const res = await call(server.app, url);
    const ms = performance.now() - started;
    expect(res.status).toBe(200);
    if (i > 0) timed.push(ms);
  }
  timed.sort((a, b) => a - b);
  return timed[2]!;
}

const report = (name: string, ms: number, limit: number): void => {
  process.stdout.write(`U13 scale ${name}: median ${ms.toFixed(1)} ms (limit ${limit} ms)\n`);
};

describe('U13 chart routes at 2,000 intents (NFR1.41-NFR1.43)', () => {
  it('answers /reports/trend for a past period within 1.5 s without cache (NFR1.41)', async () => {
    const ms = await median(`/api/v1/reports/trend?${LAST_WEEK}`, () =>
      server.u8.hero.clearCache(),
    );
    report('trend past, no cache', ms, 1500 * ALLOW);
    expect(ms).toBeLessThan(1500 * ALLOW);
  }, 60_000);

  it('answers the same past trend from the cache within 100 ms (NFR1.41)', async () => {
    const ms = await median(`/api/v1/reports/trend?${LAST_WEEK}`);
    report('trend past, cached', ms, 100 * ALLOW);
    expect(ms).toBeLessThan(100 * ALLOW);
  }, 60_000);

  it('answers a trend that reaches today (computed every time) within 1.5 s (NFR1.41)', async () => {
    const ms = await median(`/api/v1/reports/trend?${TO_TODAY}`);
    report('trend to today', ms, 1500 * ALLOW);
    expect(ms).toBeLessThan(1500 * ALLOW);
  }, 60_000);

  it('answers /reports/activity within 500 ms without cache and 50 ms with it (NFR1.42)', async () => {
    const url = `/api/v1/reports/activity?${LAST_WEEK}`;
    const cold = await median(url, () => server.u8.hero.clearCache());
    report('activity, no cache', cold, 500 * ALLOW);
    const warm = await median(url);
    report('activity, cached', warm, 50 * ALLOW);
    expect(cold).toBeLessThan(500 * ALLOW);
    expect(warm).toBeLessThan(50 * ALLOW);
  }, 60_000);

  it('answers /cost/daily over 366 days within 200 ms (NFR1.43)', async () => {
    const ms = await median(DAILY);
    report('daily 366 days', ms, 200 * ALLOW);
    const res = await call(server.app, DAILY);
    expect((res.body.data as { points: unknown[] }).points).toHaveLength(366);
    expect(ms).toBeLessThan(200 * ALLOW);
  }, 60_000);
});
