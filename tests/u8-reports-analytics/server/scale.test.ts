// U8 at the design limit (NFR1.63, NFR1.64, NFR1.68): 2,000 intents, 40,000 stage runs,
// 100,000 decision points, 5,000 learned rule lines and 200,000 plugin cell lines (synthetic,
// in memory). The U4 door double builds each timeline on first use and keeps it, as
// IndexSlot.timeline does, so the first request carries that cost. Times get twice the budget
// on GitHub Actions (CI=true).
import { describe, expect, it } from 'vitest';
import { ANALYTICS_KINDS } from '../../../src/shared/contracts/index.ts';
import { syntheticWorld, type SyntheticWorld } from '../fixtures/synthetic.ts';
import { u8Double } from '../fixtures/u8-setup.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const YEAR = { from: '2026-01-01', to: '2026-12-31' };

function setupOf(world: SyntheticWorld) {
  return u8Double(world.snapshot, {
    timelineOf: world.timelineOf,
    projects: world.projects,
    judgement: world.judgement,
    cost: world.cost,
    // U21 (NFR1.211): the fake governance door answers this summary immediately, so the
    // plugin-spread turn of the ANALYTICS_KINDS loop measures the fold only.
    adoption: world.adoption,
  });
}

async function timed(work: () => Promise<unknown>): Promise<number> {
  const started = performance.now();
  await work();
  return performance.now() - started;
}

describe('U8 scale', () => {
  it('answers the summary within 2 s first and 1 s on the same snapshot (NFR1.63)', async () => {
    const world = syntheticWorld();
    expect(world.intents).toBe(2_000);
    const { reports } = setupOf(world);
    const first = await timed(() => reports.summary(YEAR));
    const second = await timed(() => reports.summary({ from: '2026-03-01', to: '2026-03-31' }));
    expect(first).toBeLessThan(2_000 * FACTOR);
    expect(second).toBeLessThan(1_000 * FACTOR);
  }, 30_000);

  it('answers each analytics within 1 s without the cache and 100 ms with it (NFR1.64)', async () => {
    const { reports } = setupOf(syntheticWorld());
    // Timelines built once (the summary's first request pays for them, as in the app).
    await reports.summary(YEAR);
    for (const kind of ANALYTICS_KINDS) {
      const cold = await timed(() => reports.analytics(kind, {}));
      const warm = await timed(() => reports.analytics(kind, {}));
      expect(cold, kind).toBeLessThan(1_000 * FACTOR);
      expect(warm, kind).toBeLessThan(100 * FACTOR);
    }
  }, 30_000);

  it('grows linearly: twice the data takes at most 2.5 times as long (NFR1.68)', async () => {
    const measure = async (scale: number): Promise<number> => {
      const { reports } = setupOf(syntheticWorld(scale));
      await reports.summary(YEAR);
      // Best of three warm summaries plus uncached bottleneck and quality answers.
      let best = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 3; i += 1) {
        const ms = await timed(async () => {
          await reports.summary({ from: '2026-02-01', to: `2026-0${3 + i}-01` });
          await reports.analytics('bottleneck', { from: '2026-01-0' + (1 + i), to: '2026-12-31' });
          await reports.analytics('quality', { from: '2026-01-0' + (1 + i), to: '2026-12-31' });
        });
        best = Math.min(best, ms);
      }
      return best;
    };
    const n = await measure(1);
    const twice = await measure(2);
    expect(twice / n).toBeLessThanOrEqual(2.5);
  }, 60_000);
});
