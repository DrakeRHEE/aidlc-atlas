// U12 hero numbers at the design limit (performance-design.md sections 1, 3 and 6; NFR1.21,
// NFR1.22, NFR1.27): 2,000 intents, 40,000 stage runs and 100,000 events made in memory. The
// doors are doubles of ValueMetrics' door types (U4 arrays already joined, U5 weekly with the
// real weekly sums), so these figures are the U12 share. Medians after a warm-up, minimums for
// the size comparison; every limit is twice as large on GitHub Actions (CI=true).
import { describe, expect, it } from 'vitest';
import { call } from '../../u8-reports-analytics/fixtures/u8-setup.ts';
import { heroApp, heroSetup } from '../fixtures/hero-doors.ts';
import { heroWorld, worldDoors, type HeroWorld } from '../fixtures/hero-world.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const HERO = '/api/v1/metrics/hero';

const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] as number;
};

async function timed(work: () => Promise<unknown>): Promise<number> {
  const started = performance.now();
  await work();
  return performance.now() - started;
}

let big: HeroWorld | null = null;
const world = (): HeroWorld => (big ??= heroWorld());

describe('U12 hero scale', () => {
  it('computes without the cache within 500 ms and answers the route within 1 s (NFR1.21)', async () => {
    const w = world();
    expect([w.runs.length, w.events.length]).toEqual([40_000, 100_000]);
    const computeMs: number[] = [];
    const routeMs: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      // A new ValueMetrics each time: its cache is empty.
      const answer = await heroSetup(worldDoors(w)).metrics.hero();
      if (i > 0) computeMs.push(answer.computeMs);
      const app = await heroApp(heroSetup(worldDoors(w)));
      const ms = await timed(async () => expect((await call(app, HERO)).status).toBe(200));
      if (i > 0) routeMs.push(ms);
      await app.close();
    }
    console.info(
      `hero-scale uncached: compute median ${median(computeMs)} ms, route median ${median(routeMs).toFixed(1)} ms`,
    );
    expect(median(computeMs)).toBeLessThanOrEqual(500 * FACTOR);
    expect(median(routeMs)).toBeLessThanOrEqual(1_000 * FACTOR);
  }, 120_000);

  it('answers the route with the cache within 200 ms (NFR1.22)', async () => {
    const setup = heroSetup(worldDoors(world()));
    const app = await heroApp(setup);
    const routeMs: number[] = [];
    for (let i = 0; i < 8; i += 1) {
      const ms = await timed(async () => expect((await call(app, HERO)).status).toBe(200));
      if (i > 0) routeMs.push(ms);
    }
    console.info(`hero-scale cached: route median ${median(routeMs).toFixed(1)} ms`);
    expect(setup.metrics.builds).toBe(1);
    expect(median(routeMs)).toBeLessThanOrEqual(200 * FACTOR);
    await app.close();
  }, 120_000);

  it('grows with the data: 2,000 intents take at most 12 times 200 intents (NFR1.27)', async () => {
    const measure = async (w: HeroWorld): Promise<number> => {
      let best = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 5; i += 1) {
        const { metrics } = heroSetup(worldDoors(w));
        best = Math.min(best, await timed(() => metrics.hero()));
      }
      return best;
    };
    const small = Math.max(5, await measure(heroWorld(200)));
    const large = await measure(world());
    console.info(
      `hero-scale size: 200 intents ${small.toFixed(1)} ms, 2,000 intents ${large.toFixed(1)} ms, ratio ${(large / small).toFixed(2)}`,
    );
    expect(large / small).toBeLessThanOrEqual(12 * FACTOR);
  }, 120_000);
});
