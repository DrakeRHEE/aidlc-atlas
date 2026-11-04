// Performance at the design-limit scale (NFR1.35, NFR1.37-NFR1.39, NFR1.41): 2,000 intents,
// 20,000 audit entries, the largest intent holding 5,000 entries from 30 clones and about
// 2,000 points. Real clock, through Fastify inject; targets double on CI (as U1-U3).
// "Uncached" = the first request after a new snapshotId (U3's people state warmed first, so
// U4's own build is what is measured); "cached" = the same request again.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { call, enc } from '../../u3-hierarchy-people/fixtures/app.ts';
import { synthTimeline, TIMELINE_SCALE, type SynthTimeline } from '../fixtures/synth-timeline.ts';
import { u4App, type U4App } from '../fixtures/u4-setup.ts';

const ALLOW = process.env.CI ? 2 : 1;

let synth: SynthTimeline;
let server: U4App;
let round = 0;

beforeAll(async () => {
  synth = synthTimeline();
  server = await u4App(synth.snapshot);
  await call(server.app, 'GET', '/api/v1/orgs'); // route compilation, U3 first build
});
afterAll(async () => {
  await server.cleanup();
});

/** A new snapshot id (same records), U3 warmed, so U4's next request finds nothing cached. */
async function freshSnapshot(): Promise<void> {
  round += 1;
  server.store.set(
    Object.freeze({ ...synth.snapshot, snapshotId: `synth-u4-${round}` }) as Snapshot,
  );
  await server.u3.directory.peopleView();
  await server.u3.directory.listIntents();
}

async function timed(url: string): Promise<{ ms: number; body: Record<string, unknown> }> {
  const started = performance.now();
  const res = await call(server.app, 'GET', url);
  const ms = performance.now() - started;
  expect(res.status, url).toBe(200);
  return { ms, body: res.body as Record<string, unknown> };
}

const largest = () => enc(synth.largestIntentKey);

describe('U4 performance at the design-limit scale', () => {
  it('has the scale the requirements name (NFR1.41)', () => {
    expect(synth.snapshot.intents).toHaveLength(2_000);
    expect(synth.totalEntries).toBeGreaterThanOrEqual(19_900);
    const entries = synth.workspaces[0]!.spaces[0]!.intents[0]!.auditEntries!;
    expect(entries).toHaveLength(TIMELINE_SCALE.largestEntries);
    expect(new Set(entries.map((e) => e.cloneId)).size).toBe(TIMELINE_SCALE.largestClones);
  });

  it('answers stages, events and outputs of the largest intent in 500 ms uncached and 200 ms cached (NFR1.35)', async () => {
    await freshSnapshot();
    const cold = await timed(`/api/v1/intents/${largest()}/events`);
    const points = (cold.body.data as Array<{ letter: string | null }>).filter(
      (e) => e.letter !== null,
    );
    expect(points.length).toBeGreaterThanOrEqual(TIMELINE_SCALE.largestPoints);
    expect(cold.ms).toBeLessThan(500 * ALLOW);
    for (const path of ['stages', 'events', 'outputs']) {
      const warm = await timed(`/api/v1/intents/${largest()}/${path}`);
      expect(warm.ms, path).toBeLessThan(200 * ALLOW);
    }
  });

  it('searches the whole index in 1 s uncached and 300 ms cached (NFR1.37)', async () => {
    await freshSnapshot();
    const cold = await timed('/api/v1/decisions/search?q=synthword7');
    expect((cold.body.meta as { page: { total: number } }).page.total).toBeGreaterThan(20);
    expect(cold.ms).toBeLessThan(1_000 * ALLOW);
    const warm = await timed(`/api/v1/decisions/search?q=${enc('Synth answer')}&kind=a&page=2`);
    expect(warm.ms).toBeLessThan(300 * ALLOW);
  });

  it('sums every scope in 1 s uncached and 200 ms cached (NFR1.38)', async () => {
    await freshSnapshot();
    const cold = await timed('/api/v1/decisions/totals');
    expect((cold.body.data as { humanDecisions: number }).humanDecisions).toBeGreaterThan(5_000);
    expect(cold.ms).toBeLessThan(1_000 * ALLOW);
    const project = synth.snapshot.projects[0]!;
    const space = synth.snapshot.spaces[0]!;
    for (const url of [
      '/api/v1/decisions/totals',
      `/api/v1/decisions/totals?orgKey=${enc(project.orgKey)}`,
      `/api/v1/decisions/totals?projectKey=${enc(project.projectKey)}`,
      `/api/v1/decisions/totals?spaceKey=${enc(space.spaceKey)}&perIntent=true`,
    ]) {
      const warm = await timed(url);
      expect(warm.ms, url).toBeLessThan(200 * ALLOW);
    }
  });

  it('lists the recent decisions in 100 ms cached (NFR1.39)', async () => {
    await freshSnapshot();
    await timed('/api/v1/decisions/recent');
    const warm = await timed('/api/v1/decisions/recent?limit=5');
    expect(warm.body.data as unknown[]).toHaveLength(5);
    expect(warm.ms).toBeLessThan(100 * ALLOW);
  });
});
