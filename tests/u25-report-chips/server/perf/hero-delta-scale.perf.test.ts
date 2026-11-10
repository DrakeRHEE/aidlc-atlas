// U25 hero timings with the comparison window (NFR1.251; performance-design.md sections 1-2):
// the design size (2,000 intents, 40,000 runs, 100,000 events) spread over 16 weeks, so the
// current and the comparison window are both filled, measured against the unchanged U12 limits
// - uncached computation 500 ms and route 1 s (NFR1.21), cached route 200 ms (NFR1.22), 2,000
// against 200 intents at most 12 times (NFR1.27). Same method as hero-scale.test.ts: one
// warm-up, then medians (minimums for the size comparison); twice the limits on GitHub Actions
// only (CI=true). Runs in the perf group, one file at a time after every other project.
import { describe, expect, it } from 'vitest';
import { call } from '../../../u8-reports-analytics/fixtures/u8-setup.ts';
import { heroApp, heroSetup } from '../../../u12-dashboard-hero/fixtures/hero-doors.ts';
import {
  heroWorld,
  worldDoors,
  type HeroWorld,
} from '../../../u12-dashboard-hero/fixtures/hero-world.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const HERO = '/api/v1/metrics/hero';
const WEEKS = 16;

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
const world = (): HeroWorld => (big ??= heroWorld(2_000, 12, WEEKS));

describe('U25 hero scale over 16 weeks (NFR1.251)', () => {
  it('computes both windows without the cache within 500 ms and answers the route within 1 s', async () => {
    const w = world();
    expect([w.runs.length, w.events.length]).toEqual([40_000, 100_000]);
    const computeMs: number[] = [];
    const routeMs: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      // A new ValueMetrics each time: its cache is empty.
      const answer = await heroSetup(worldDoors(w)).metrics.hero();
      // Both windows hold data: every metric gets a real change, never "new".
      if (i === 0) {
        expect(answer.data.metrics.map((m) => m.delta?.state)).not.toContain('new');
        expect(answer.data.metrics.every((m) => m.delta !== undefined)).toBe(true);
      }
      if (i > 0) computeMs.push(answer.computeMs);
      const app = await heroApp(heroSetup(worldDoors(w)));
      const ms = await timed(async () => expect((await call(app, HERO)).status).toBe(200));
      if (i > 0) routeMs.push(ms);
      await app.close();
    }
    console.info(
      `hero-delta-scale uncached: compute median ${median(computeMs)} ms, route median ${median(routeMs).toFixed(1)} ms`,
    );
    expect(median(computeMs)).toBeLessThanOrEqual(500 * FACTOR);
    expect(median(routeMs)).toBeLessThanOrEqual(1_000 * FACTOR);
  }, 120_000);

  it('answers the route with the cache within 200 ms (both last weeks computed again)', async () => {
    const setup = heroSetup(worldDoors(world()));
    const app = await heroApp(setup);
    const routeMs: number[] = [];
    for (let i = 0; i < 8; i += 1) {
      const ms = await timed(async () => expect((await call(app, HERO)).status).toBe(200));
      if (i > 0) routeMs.push(ms);
    }
    console.info(`hero-delta-scale cached: route median ${median(routeMs).toFixed(1)} ms`);
    expect(setup.metrics.builds).toBe(1);
    expect(median(routeMs)).toBeLessThanOrEqual(200 * FACTOR);
    await app.close();
  }, 120_000);

  it('grows with the data: 2,000 intents take at most 12 times 200 intents', async () => {
    const measure = async (w: HeroWorld): Promise<number> => {
      let best = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 5; i += 1) {
        const { metrics } = heroSetup(worldDoors(w));
        best = Math.min(best, await timed(() => metrics.hero()));
      }
      return best;
    };
    const small = Math.max(5, await measure(heroWorld(200, 12, WEEKS)));
    const large = await measure(world());
    console.info(
      `hero-delta-scale size: 200 intents ${small.toFixed(1)} ms, 2,000 intents ${large.toFixed(1)} ms, ratio ${(large / small).toFixed(2)}`,
    );
    expect(large / small).toBeLessThanOrEqual(12 * FACTOR);
  }, 120_000);

  it('keeps the 8-week world as it was: the default spread fills the current window only', () => {
    const eight = heroWorld(20);
    const sixteen = heroWorld(20, 12, WEEKS);
    expect([eight.runs.length, sixteen.runs.length]).toEqual([400, 400]);
    const earliest = (w: HeroWorld) => Math.min(...w.runs.map((r) => Date.parse(r.startedAt)));
    // 16 weeks reach about twice as far back as the eight hero weeks.
    expect(earliest(sixteen)).toBeLessThan(earliest(eight));
  });
});
