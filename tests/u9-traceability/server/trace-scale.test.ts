// U9 scale (performance-design.md section 7; NFR1.31-NFR1.37, NFR1.39): 2,000 intents in the
// real record shape (fixtures/trace-world.ts), the real readSources snapshot, TraceIndex and the
// routes. Server times run from the inject call to the parsed answer. Limits double on CI.
//   1. the idle list build of all intents within 5 s, /status answering within 250 ms meanwhile
//   2. /trace/intents after the build within 300 ms (median of five after one warm-up)
//   3. a new snapshot with 10 changed intents rebuilt within 1 s (the rest reused)
//   4. the detail of a large intent: first C15 within 500 ms and 1 MB, C16 from the cache within
//      30 ms, the chain itself within 200 ms; the list build overlapping a re-read: time only
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createSafeFs,
  createTraceLimiter,
  readIntentTrace,
  readSources,
} from '../../../src/server/record-reader/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { buildChain } from '../../../src/server/u9-traceability/chain/index.ts';
import type { TraceNodesData, TraceView } from '../../../src/shared/contracts/index.ts';
import { traceWorld, type TraceWorld } from '../fixtures/trace-world.ts';
import { call, enc, sourceOf, u9App, type U9App } from '../fixtures/u9-setup.ts';

const ALLOW = process.env.CI === 'true' ? 2 : 1;
let world: TraceWorld;
let server: U9App;
const measured: Record<string, number> = {};
const report = (name: string, value: number): void => {
  measured[name] = Math.round(value * 10) / 10;
};

beforeAll(async () => {
  world = await traceWorld();
  server = await u9App(world.snapshot, { idleMs: 3_600_000, level: 'warn' });
  await call(server.app, '/api/v1/health');
}, 180_000);
afterAll(async () => {
  process.stdout.write(`U9 scale (files ${world?.files}): ${JSON.stringify(measured)}\n`);
  await server?.cleanup();
  world?.cleanup();
}, 60_000);

const restamp = (s: Snapshot, id: string): Snapshot => Object.freeze({ ...s, snapshotId: id });

async function timed<T>(work: () => Promise<T>): Promise<{ ms: number; value: T }> {
  const started = performance.now();
  const value = await work();
  return { ms: performance.now() - started, value };
}

describe('U9 scale: 2,000 intents', () => {
  it('builds the list summary within 5 s while /status answers within 250 ms (NFR1.33, NFR1.34)', async () => {
    expect(world.snapshot.intents).toHaveLength(2_000);
    let building = true;
    const statusTimes: number[] = [];
    const build = timed(() => server.u9.index.prebuild()).finally(() => {
      building = false;
    });
    while (building) {
      const { ms, value } = await timed(() => call(server.app, '/api/v1/status'));
      expect(value.status).toBe(200);
      statusTimes.push(ms);
      await new Promise((r) => setTimeout(r, 25));
    }
    const { ms, value: rows } = await build;
    report('prebuildMs', ms);
    report('statusMaxMs', Math.max(...statusTimes));
    report('statusSamples', statusTimes.length);
    expect(rows).toHaveLength(2_000);
    expect(ms).toBeLessThan(5_000 * ALLOW);
    expect(Math.max(...statusTimes)).toBeLessThan(250 * ALLOW);
  }, 60_000);

  it('answers /trace/intents from the built summary within 300 ms (NFR1.33)', async () => {
    await call(server.app, '/api/v1/trace/intents');
    const times: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      const { ms, value } = await timed(() => call(server.app, '/api/v1/trace/intents'));
      expect(value.status).toBe(200);
      times.push(ms);
    }
    const median = [...times].sort((a, b) => a - b)[2]!;
    report('listCachedMedianMs', median);
    expect(median).toBeLessThan(300 * ALLOW);
  }, 60_000);

  it('rebuilds a new snapshot with 10 changed intents within 1 s, reusing the rest', async () => {
    const reads = server.u9.index.counts.listReads;
    world.touch(10);
    server.store.set(restamp(world.snapshot, 'world-2'));
    const { ms } = await timed(() => server.u9.index.prebuild());
    report('rebuild10Ms', ms);
    expect(server.u9.index.counts.listReads - reads).toBe(10);
    expect(ms).toBeLessThan(1_000 * ALLOW);
  }, 60_000);

  it('opens a large intent: C15 within 500 ms and 1 MB, cached C16 within 30 ms, chain within 200 ms', async () => {
    const key = world.bigKeys[3]!;
    const first = await timed(() => call(server.app, `/api/v1/intents/${enc(key)}/trace`));
    expect(first.value.status).toBe(200);
    const bytes = Buffer.byteLength(first.value.text);
    report('c15FirstMs', first.ms);
    report('c15Bytes', bytes);
    expect(first.ms).toBeLessThan(500 * ALLOW);
    expect(bytes).toBeLessThan(1024 * 1024);
    const view = first.value.body.data as TraceView;
    expect(view.gauges.subFr.denominator).toBe(80);
    const sub = view.roots[0]!.children![0]!;
    await call(server.app, `/api/v1/intents/${enc(key)}/trace/nodes?path=${enc(sub.nodePath)}`);
    const c16 = await timed(() =>
      call(server.app, `/api/v1/intents/${enc(key)}/trace/nodes?path=${enc(sub.nodePath)}`),
    );
    expect((c16.value.body.data as TraceNodesData).total).toBeGreaterThan(0);
    report('c16CachedMs', c16.ms);
    expect(c16.ms).toBeLessThan(30 * ALLOW);
    // The chain alone (after the read), for the largest intent shape.
    const target = {
      sourceId: 'x',
      workspaceRoot: world.root,
      intentDirRelative: `aidlc/spaces/default/intents/${key.split('/').at(-1)}`,
    };
    const records = await readIntentTrace(target, {
      fs: await createSafeFs(world.root),
      limiter: createTraceLimiter(4),
      signal: new AbortController().signal,
    });
    const chainMs = await timed(async () => buildChain(records, [], target.intentDirRelative));
    report('chainBigMs', chainMs.ms);
    report('bigCoverageLines', chainMs.value.lineCount);
    expect(chainMs.ms).toBeLessThan(200 * ALLOW);
    // The list build overlapping a re-read of the same folder: time only (no limit).
    server.store.set(restamp(world.snapshot, 'world-3'));
    const [overlap] = await Promise.all([
      timed(() => server.u9.index.prebuild()),
      readSources([sourceOf(world.root)]),
    ]);
    report('prebuildWithRereadMs', overlap.ms);
  }, 60_000);
});
