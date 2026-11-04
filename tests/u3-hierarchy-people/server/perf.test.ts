// Performance at the design-limit scale (NFR1.23-NFR1.27, NFR1.30): 200 projects, 600 teams,
// 2,000 intents, 2,000 clones, 4,000 audit files, 500 people. Real clock; targets double on
// CI (as in U1/U2). "Uncached" = the first request after a new snapshotId; "cached" = the
// same request again.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { buildDirectory } from '../../../src/server/u3-hierarchy-people/directory/build.ts';
import { resolvePeople } from '../../../src/server/u3-hierarchy-people/people/resolve.ts';
import { call, u3App, type U3App } from '../fixtures/app.ts';
import { synthDirectory, type SynthDirectory } from '../fixtures/synth-directory.ts';

const ALLOW = process.env.CI ? 2 : 1;

let synth: SynthDirectory;
let server: U3App;
let round = 0;

beforeAll(async () => {
  synth = synthDirectory();
  server = await u3App({ snapshot: synth.snapshot });
  // The mapping table of the design-limit scale (500 people, 500 links) in the demo section.
  const saved = await call(server.app, 'PUT', '/api/v1/people/mapping', {
    mapping: {
      people: synth.mapping.people,
      cloneLinks: synth.mapping.cloneLinks,
      botOverrides: [],
    },
    baseUpdatedAt: null,
  });
  expect(saved.status).toBe(200);
  await call(server.app, 'GET', '/api/v1/orgs'); // route compilation and first build
});
afterAll(async () => {
  await server.cleanup();
});

/** A new snapshot id (same records), so the next request finds nothing in the cache. */
function freshSnapshot(): void {
  round += 1;
  server.store.set(
    Object.freeze({ ...synth.snapshot, snapshotId: `synth-fresh-${round}` }) as Snapshot,
  );
}

async function timed(url: string): Promise<number> {
  const started = performance.now();
  const res = await call(server.app, 'GET', url);
  const ms = performance.now() - started;
  expect(res.status, url).toBe(200);
  return ms;
}

async function uncachedThenCached(url: string): Promise<{ uncached: number; cached: number }> {
  freshSnapshot();
  const uncached = await timed(url);
  const cached = Math.min(await timed(url), await timed(url));
  return { uncached, cached };
}

describe('U3 performance at the design-limit scale', () => {
  it('builds the hierarchy within 300 ms (NFR1.24)', () => {
    const times = [0, 1, 2].map(() => {
      const started = performance.now();
      buildDirectory(synth.snapshot, []);
      return performance.now() - started;
    });
    expect(Math.min(...times)).toBeLessThan(300 * ALLOW);
  });

  it('resolves people within 300 ms (NFR1.27)', () => {
    const times = [0, 1, 2].map(() => {
      const started = performance.now();
      const index = resolvePeople(synth.snapshot, synth.mapping);
      expect(index.attributions).toHaveLength(2000);
      return performance.now() - started;
    });
    expect(Math.min(...times)).toBeLessThan(300 * ALLOW);
  });

  it('answers /dashboard within 500 ms uncached and 200 ms cached (NFR1.23)', async () => {
    const { uncached, cached } = await uncachedThenCached('/api/v1/dashboard');
    expect(uncached).toBeLessThan(500 * ALLOW);
    expect(cached).toBeLessThan(200 * ALLOW);
  });

  it('answers /intents with the seven filters within 500 ms uncached and 200 ms cached (NFR1.25)', async () => {
    const url =
      '/api/v1/intents?orgKey=github.com%2Fowner-03&status=in-flight&scope=mvp&harness=claude&from=2026-01-01&to=2026-12-31&page=1';
    const { uncached, cached } = await uncachedThenCached(url);
    expect(uncached).toBeLessThan(500 * ALLOW);
    expect(cached).toBeLessThan(200 * ALLOW);
    expect(await timed('/api/v1/intents?page=50')).toBeLessThan(200 * ALLOW);
  });

  it('answers /search within 800 ms uncached and 200 ms cached (NFR1.26)', async () => {
    const { uncached, cached } = await uncachedThenCached('/api/v1/search?q=synth');
    expect(uncached).toBeLessThan(800 * ALLOW);
    expect(cached).toBeLessThan(200 * ALLOW);
  });

  it('answers /people within 500 ms uncached and 200 ms cached (NFR1.27)', async () => {
    const { uncached, cached } = await uncachedThenCached('/api/v1/people?page=3&unresolvedPage=2');
    expect(uncached).toBeLessThan(500 * ALLOW);
    expect(cached).toBeLessThan(200 * ALLOW);
  });
});
