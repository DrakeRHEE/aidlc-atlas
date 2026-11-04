// U6 judgement memory (NFR1.58). Runs in the `memory` project (forks, --expose-gc): heap use is
// measured after forced collections and the smallest of three measurements is judged. The cache
// itself is one strong reference; WeakRef only observes that the old slot is let go.
import { describe, expect, it } from 'vitest';
import type { Snapshot } from '../../../../src/server/snapshot/index.ts';
import {
  Governance,
  buildJudgement,
  type Judgement,
} from '../../../../src/server/u6-governance/index.ts';
import type { CatalogMirror } from '../../../../src/server/u6-governance/catalog/store.ts';
import { readEntries } from '../../../../src/server/u6-governance/catalog/demo.ts';
import { APP_ROOT } from '../../../u1-walking-skeleton/server/helpers/demo.ts';
import { openSettingsDouble } from '../../../u3-hierarchy-people/fixtures/settings-double.ts';
import { listingsOf } from '../../fixtures/governance-builder.ts';
import { synthGovernance } from '../../fixtures/synth-governance.ts';

const MB = 1024 * 1024;
const gc = (): void => {
  const collect = (globalThis as { gc?: () => void }).gc;
  if (!collect) throw new Error('run with --expose-gc (the memory test project)');
  collect();
  collect();
};

describe('U6 memory', () => {
  it('adds at most 30 MB for the judgement and indexes at the design-limit scale (NFR1.58)', () => {
    const world = synthGovernance({ worst: true });
    const mirror: CatalogMirror = {
      mode: 'real',
      entries: readEntries(world.section.entries).entries,
      updatedAt: world.section.updatedAt,
      isDemoBase: false,
      droppedEntries: 0,
      demoBaseBroken: false,
      version: 1,
    };
    const listings = listingsOf(world.snapshot);
    const growth: number[] = [];
    let lines = 0;
    // The code arrays live outside the JS heap, so array buffers are counted too.
    const used = (): number => {
      const m = process.memoryUsage();
      return m.heapUsed + m.arrayBuffers;
    };
    for (let round = 0; round < 3; round += 1) {
      gc();
      const before = used();
      let judged: Judgement | null = buildJudgement(world.snapshot, mirror, listings, `k${round}`);
      gc();
      growth.push(used() - before);
      lines = judged.lineCount;
      judged = null;
    }
    expect(lines).toBe(200 * 500 * 2);
    const mb = Math.min(...growth) / MB;
    // 3 code arrays of 200,000 bytes alone are about 0.6 MB: the measurement is not vacuous.
    expect(mb).toBeGreaterThan(0.5);
    expect(mb).toBeLessThan(30);
  });

  it('lets the previous judgement go after a new snapshot', async () => {
    const world = synthGovernance({ projects: 4, entries: 10 });
    let current: Snapshot = world.snapshot;
    const double = await openSettingsDouble({ dataMode: 'real' });
    try {
      const governance = new Governance({
        store: { get: () => current },
        settings: double.settings,
        directory: { listProjects: async () => listingsOf(current) },
        env: {},
        appRoot: APP_ROOT,
      });
      const hold = async (): Promise<WeakRef<Judgement>> =>
        new WeakRef((await governance.view()).judgement);
      const old = await hold();
      current = Object.freeze({ ...world.snapshot, snapshotId: 'synth-next' });
      const next = (await governance.view()).judgement;
      await new Promise((resolve) => setTimeout(resolve, 0));
      gc();
      expect(old.deref()).toBeUndefined();
      expect(governance.cachedJudgement).toBe(next);
    } finally {
      double.cleanup();
    }
  });
});
