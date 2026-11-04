// Performance at the design-limit scale (NFR1.45, NFR1.46, NFR1.49): 2,000 intents, about
// 20,000 audit entries, about 4,000 STAGE_COMPLETED entries with Cost USD and one intent with
// 30 clones. Real clock, through Fastify inject; targets double on CI (as U1-U4).
// "Uncached" = the first request after a new snapshotId: the U3 hierarchy and the U5 bundle
// are both built in it (NFR1.45: U3 300 ms + bundle 500 ms); "cached" = the same request
// again.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { call, enc } from '../../u3-hierarchy-people/fixtures/app.ts';
import { synthWorld, type SynthWorld } from '../fixtures/synth-cost.ts';
import { u5App, type U5App } from '../fixtures/u5-setup.ts';

const ALLOW = process.env.CI ? 2 : 1;

let synth: SynthWorld;
let server: U5App;
let round = 0;

beforeAll(async () => {
  synth = synthWorld();
  server = await u5App(synth.snapshot);
  await call(server.app, 'GET', '/api/v1/orgs'); // route compilation, U3 first build
}, 60_000);
afterAll(async () => {
  await server.cleanup();
});

function freshSnapshot(): void {
  round += 1;
  server.store.set(
    Object.freeze({ ...synth.snapshot, snapshotId: `synth-u5-${round}` }) as Snapshot,
  );
}

async function timed(url: string): Promise<number> {
  const started = performance.now();
  const res = await call(server.app, 'GET', url);
  const ms = performance.now() - started;
  expect(res.status, url).toBe(200);
  return ms;
}

function summaryUrls(): string[] {
  const one = synth.intents[0]!;
  const scopes = [
    'level=org',
    `level=org&key=${enc(one.orgKey)}`,
    'level=project',
    `level=project&key=${enc(one.projectKey)}`,
    'level=space',
    `level=space&key=${enc(one.spaceKey)}`,
    'level=intent',
    `level=intent&key=${enc(one.intentKey)}`,
  ];
  return scopes.flatMap((s) => [
    `/api/v1/cost/summary?${s}`,
    `/api/v1/cost/summary?${s}&from=2026-03-01&to=2026-08-31`,
  ]);
}

const keysUrl = () =>
  `/api/v1/cost/intents?keys=${enc(
    synth.intents
      .slice(0, 50)
      .map((i) => i.intentKey)
      .join(','),
  )}`;

describe('U5 performance at the design-limit scale', () => {
  it('has the scale the requirements name and answers /cost/summary in 800 ms uncached (NFR1.45, NFR1.49)', async () => {
    expect(synth.intents).toHaveLength(2_000);
    expect(synth.entryCount).toBeGreaterThanOrEqual(19_900);
    expect(synth.costCount).toBeGreaterThanOrEqual(3_990);
    const first = synth.snapshot.workspaces[0]!.spaces[0]!.intents[0]!.auditEntries!;
    expect(new Set(first.map((e) => e.cloneId)).size).toBe(30);
    const slowest: number[] = [];
    for (const url of summaryUrls()) {
      freshSnapshot();
      slowest.push(await timed(url));
    }
    expect(Math.max(...slowest)).toBeLessThan(800 * ALLOW);
  });

  it('answers every level of /cost/summary in 200 ms cached, with and without a period (NFR1.45)', async () => {
    freshSnapshot();
    const urls = summaryUrls();
    for (const url of urls) await timed(url);
    const times: number[] = [];
    for (const url of urls) times.push(await timed(url));
    expect(Math.max(...times)).toBeLessThan(200 * ALLOW);
  });

  it('answers /cost/intents for 50 keys in 800 ms uncached (NFR1.46)', async () => {
    freshSnapshot();
    expect(await timed(keysUrl())).toBeLessThan(800 * ALLOW);
  });

  it('answers /cost/intents for 50 keys in 100 ms cached (NFR1.46)', async () => {
    freshSnapshot();
    await timed(keysUrl());
    const times: number[] = [];
    for (let i = 0; i < 5; i += 1) times.push(await timed(keysUrl()));
    expect(Math.max(...times)).toBeLessThan(100 * ALLOW);
  });
});
