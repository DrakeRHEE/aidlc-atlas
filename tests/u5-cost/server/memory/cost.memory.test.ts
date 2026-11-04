// U5 bundle memory (NFR1.50, NFR1.51). Runs in the `memory` project (forks, --expose-gc): heap
// use is measured after forced collections and the smallest of three measurements is judged.
import { describe, expect, it } from 'vitest';
import type { Snapshot } from '../../../../src/server/snapshot/index.ts';
import { CostLedger } from '../../../../src/server/u5-cost/index.ts';
import {
  buildCostBundle,
  type CostBundle,
} from '../../../../src/server/u5-cost/ledger/stage-costs.ts';
import { synthWorld, type SynthWorld } from '../../fixtures/synth-cost.ts';

const MB = 1024 * 1024;
const gc = (): void => {
  const collect = (globalThis as { gc?: () => void }).gc;
  if (!collect) throw new Error('run with --expose-gc (the memory test project)');
  collect();
  collect();
};

/** Heap growth (MB) of holding one bundle of the world, smallest of three. */
function bundleGrowth(world: SynthWorld): { mb: number; stageCosts: number } {
  const growth: number[] = [];
  let stageCosts = 0;
  for (let round = 0; round < 3; round += 1) {
    gc();
    const before = process.memoryUsage().heapUsed;
    let bundle: CostBundle | null = buildCostBundle(world.snapshot);
    gc();
    growth.push(process.memoryUsage().heapUsed - before);
    stageCosts = bundle.stageCostCount;
    bundle = null;
  }
  return { mb: Math.min(...growth) / MB, stageCosts };
}

describe('U5 memory', () => {
  it('adds at most 20 MB for the bundle at the design-limit scale (NFR1.50)', () => {
    const world = synthWorld();
    const { mb, stageCosts } = bundleGrowth(world);
    expect(stageCosts).toBeGreaterThanOrEqual(3_990);
    expect(mb).toBeGreaterThan(0.1);
    expect(mb).toBeLessThan(20);
  });

  it('stays within 20 MB when all 20,000 entries are priced completions (worst case, NFR1.50)', () => {
    const world = synthWorld({ allCost: true, noCostIntents: 0, snapshotId: 'synth-worst' });
    expect(world.costCount).toBe(20_000);
    const { mb, stageCosts } = bundleGrowth(world);
    expect(stageCosts).toBe(20_000);
    expect(mb).toBeLessThan(20);
  });

  it('lets the previous bundle go after a new snapshot (NFR1.51)', async () => {
    const world = synthWorld({ projects: 2, spacesPerProject: 2, intentsPerSpace: 5 });
    let current: Snapshot = world.snapshot;
    const ledger = new CostLedger({
      store: { get: () => current },
      directory: { listIntents: async () => world.intents },
      timeZone: 'UTC',
      now: () => 0,
    });
    const hold = async (): Promise<WeakRef<CostBundle>> =>
      new WeakRef((await ledger.view()).bundle);
    const old = await hold();
    current = Object.freeze({ ...world.snapshot, snapshotId: 'synth-next' });
    const next = (await ledger.view()).bundle;
    // Let the async frames that touched the old bundle finish before collecting.
    await new Promise((resolve) => setTimeout(resolve, 0));
    gc();
    expect(old.deref()).toBeUndefined();
    expect(ledger.cachedBundle).toBe(next);
  });
});
