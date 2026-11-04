// Build and Test check for NFR1.63 with the real U3, U4, U5 and U6 behind U8 (the unit's
// scale.test.ts uses doubles). Design-limit scale from the U5 synthetic world: 2,000 intents,
// about 20,000 audit entries. "First request" = the first /reports/summary after a new
// snapshotId, so U4 timelines and the U5 bundle are built inside it. Real clock; targets
// double on CI (as U1-U8).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { synthWorld, type SynthWorld } from '../../u5-cost/fixtures/synth-cost.ts';
import { call, u8App, type U8App } from '../fixtures/u8-setup.ts';

const ALLOW = process.env.CI ? 2 : 1;
const URL = '/api/v1/reports/summary?from=2026-03-01&to=2026-08-31';

let synth: SynthWorld;
let server: U8App;

beforeAll(async () => {
  synth = synthWorld();
  server = await u8App(synth.snapshot, { now: Date.parse('2026-09-15T00:00:00Z') });
  await call(server.app, '/api/v1/orgs'); // route compilation, U3 first build
}, 120_000);
afterAll(async () => {
  await server.cleanup();
});

async function timed(): Promise<number> {
  const started = performance.now();
  const res = await call(server.app, URL);
  const ms = performance.now() - started;
  expect(res.status).toBe(200);
  return ms;
}

describe('NFR1.63 with real U4 and U5 at the design-limit scale', () => {
  it('answers the first request after a new snapshot within 2 s and the next within 1 s', async () => {
    server.store.set(Object.freeze({ ...synth.snapshot, snapshotId: 'synth-bt-1' }) as Snapshot);
    const first = await timed();
    const second = await timed();
    // The measured values go into build-and-test/test-results.md.
    process.stdout.write(
      `NFR1.63 real: first ${first.toFixed(0)} ms, second ${second.toFixed(0)} ms\n`,
    );
    expect(first).toBeLessThan(2000 * ALLOW);
    expect(second).toBeLessThan(1000 * ALLOW);
  }, 60_000);
});
