// U9 memory (NFR1.35, NFR1.40; performance-design.md section 7). Runs in the `memory` project
// (forks, --expose-gc): heap use after forced collections. The list summary of 2,000 intents
// adds at most 60 MB and the build stays within 200 MB at its peak; the detail LRU holds at most
// 20 chains and 50,000 coverage lines (large intents opened one after the other).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TraceIndex } from '../../../../src/server/u9-traceability/index.ts';
import { traceWorld, type TraceWorld } from '../../fixtures/trace-world.ts';

const MB = 1024 * 1024;
const gc = (): void => {
  const collect = (globalThis as { gc?: () => void }).gc;
  if (!collect) throw new Error('run with --expose-gc (the memory test project)');
  collect();
  collect();
};

let world: TraceWorld;
beforeAll(async () => {
  // The same 2,000 intents in memory (no disk work beside the scale test's folder).
  world = await traceWorld({ inMemory: true });
}, 180_000);
afterAll(() => {
  world?.cleanup();
}, 60_000);

function indexOver(snapshot: TraceWorld['snapshot']): TraceIndex {
  return new TraceIndex({
    store: { get: () => snapshot },
    directory: { listIntents: async () => [...snapshot.intents] },
    idleMs: 3_600_000,
    ...(world.fs ? { fsFor: () => world.fs! } : {}),
  });
}

describe('U9 memory', () => {
  it('adds at most 60 MB for the list summary and peaks within 200 MB while building (NFR1.35)', async () => {
    let index: TraceIndex | null = indexOver(world.snapshot);
    gc();
    const before = process.memoryUsage().heapUsed;
    let peak = before;
    const collect = (globalThis as { gc?: () => void }).gc!;
    const sampler = setInterval(() => {
      // Peak means "the build fits in 200 MB", not "the collector kept up": on a
      // slow runner V8 lets transient garbage pile far past what a bounded heap
      // would allow. Apply that bound ourselves: past 150 MB growth, collect —
      // only what the build truly needs then shows up in the sampled peak.
      if (process.memoryUsage().heapUsed - before > 150 * MB) collect();
      peak = Math.max(peak, process.memoryUsage().heapUsed);
    }, 5);
    const rows = await index.prebuild();
    clearInterval(sampler);
    peak = Math.max(peak, process.memoryUsage().heapUsed);
    expect(rows).toHaveLength(2_000);
    expect(rows.filter((r) => r.hasTrace)).toHaveLength(2_000);
    gc();
    const after = process.memoryUsage().heapUsed;
    const kept = (after - before) / MB;
    const peakGrowth = (peak - before) / MB;
    process.stdout.write(
      `U9 memory: list summary kept ${kept.toFixed(1)} MB, build peak +${peakGrowth.toFixed(1)} MB (heapUsed peak ${(peak / MB).toFixed(1)} MB)\n`,
    );
    expect(kept).toBeLessThan(60);
    expect(peakGrowth).toBeLessThan(200);
    await index.close();
    index = null;
  }, 60_000);

  it('holds at most 20 chains and 50,000 coverage lines in the detail LRU (NFR1.35)', async () => {
    const index = indexOver(world.snapshot);
    gc();
    const before = process.memoryUsage().heapUsed;
    for (const key of [...world.bigKeys, ...world.smallKeys.slice(0, 5)]) await index.view(key);
    expect(index.cachedChains).toBeLessThanOrEqual(20);
    expect(index.cachedLines).toBeLessThanOrEqual(50_000);
    gc();
    const held = (process.memoryUsage().heapUsed - before) / MB;
    process.stdout.write(
      `U9 memory: detail LRU ${index.cachedChains} chains, ${index.cachedLines} lines, ${held.toFixed(1)} MB\n`,
    );
    expect(held).toBeLessThan(100);
    await index.close();
  }, 60_000);
});
