// U23 timings at the design limits (NFR1.231-NFR1.234, NFR1.238, NFR1.241): the 2,000-intent
// hero fixture through the real U23 door and the real U8 core-metric computation. Limits are
// the design's: insights cold 1,000 ms, warm 300 ms, the baseline path 100 ms, the answer at
// most 1 MB, twice the time on GitHub Actions. The fixture and the door state are built in
// beforeAll, outside every measured span. Review R-03 (team.md: stabilise the measurement,
// never raise the limit): every figure is the MEDIAN of several measured runs after one
// unmeasured warm-up run, and a cold run empties both slot kinds before it starts. In the
// `perf` group, which runs one file at a time after every other project.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  heroWorld,
  insightsWorld,
  type HeroWorld,
  type InsightsWorld,
} from '../../fixtures/insights-world.ts';
import { call } from '../../fixtures/insights-doors.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const MB = 1024 * 1024;
const INSIGHTS = '/api/v1/value/insights';
const BASELINE = '/api/v1/value/baseline';
/** Measured runs per figure (after one warm-up); the median is compared with the limit. */
const RUNS = 5;

let world: HeroWorld;
let setup: InsightsWorld;

beforeAll(async () => {
  world = heroWorld(2_000);
  setup = await insightsWorld(world);
}, 180_000);

afterAll(async () => {
  await setup?.cleanup();
}, 60_000);

const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[mid] as number)
    : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
};

async function timed(work: () => Promise<unknown>): Promise<number> {
  const started = performance.now();
  await work();
  return performance.now() - started;
}

/** One unmeasured warm-up, then RUNS measured runs (`before` runs outside each span). */
async function medianOf(
  work: () => Promise<unknown>,
  before: () => void = () => undefined,
): Promise<{ median: number; all: number[] }> {
  before();
  await work();
  const all: number[] = [];
  for (let i = 0; i < RUNS; i += 1) {
    before();
    all.push(await timed(work));
  }
  return { median: median(all), all };
}

const fmt = (r: { median: number; all: number[] }): string =>
  `median ${r.median.toFixed(1)} ms [${r.all.map((v) => v.toFixed(1)).join(', ')}]`;

/** cold / warm medians and the answer size of one URL. */
async function coldWarm(url: string) {
  const first = await call(setup.app, url);
  expect(first.status).toBe(200);
  expect(first.bytes).toBeLessThanOrEqual(1 * MB);
  const cold = await medianOf(
    () => call(setup.app, url),
    () => setup.insights.clearSlots(),
  );
  // The slot of `url` is filled by the last cold run, so every warm run is a hit.
  const warm = await medianOf(() => call(setup.app, url));
  return { cold, warm, bytes: first.bytes };
}

describe('U23 value insights performance (NFR1.231-NFR1.241)', () => {
  it('answers the organization scope cold in 1 s, warm in 300 ms, at most 1 MB', async () => {
    const builtBefore = setup.insights.builds;
    const r = await coldWarm(INSIGHTS);
    console.log(
      `U23 insights org: cold ${fmt(r.cold)} (limit ${1_000 * FACTOR}), ` +
        `warm ${fmt(r.warm)} (limit ${300 * FACTOR}), ${r.bytes} bytes`,
    );
    expect(r.cold.median).toBeLessThan(1_000 * FACTOR);
    expect(r.warm.median).toBeLessThan(300 * FACTOR);
    // The first call, the warm-up and every cold run computed; no warm run did (NFR1.234).
    expect(setup.insights.builds - builtBefore).toBe(2 + RUNS);
  }, 120_000);

  it('answers an intent scope with both slots empty cold in 1 s, warm in 300 ms (NFR1.232)', async () => {
    const url = `${INSIGHTS}?intentKey=${encodeURIComponent(setup.intentKeys[0] as string)}`;
    const r = await coldWarm(url);
    console.log(
      `U23 insights intent: cold ${fmt(r.cold)} (limit ${1_000 * FACTOR}), ` +
        `warm ${fmt(r.warm)} (limit ${300 * FACTOR}), ${r.bytes} bytes`,
    );
    expect(r.cold.median).toBeLessThan(1_000 * FACTOR);
    expect(r.warm.median).toBeLessThan(300 * FACTOR);
  }, 120_000);

  it('reads and writes the baseline within 100 ms over a real data folder (NFR1.233)', async () => {
    let rate = 150;
    const read = await medianOf(async () => {
      expect((await call(setup.app, BASELINE)).status).toBe(200);
    });
    const write = await medianOf(async () => {
      rate += 1;
      const saved = await call(setup.app, BASELINE, {
        method: 'PUT',
        payload: { hourlyRate: rate, currency: 'USD', hoursPerTopFr: 40 },
      });
      expect(saved.status).toBe(200);
    });
    console.log(`U23 baseline: GET ${fmt(read)}, PUT ${fmt(write)} (limit ${100 * FACTOR})`);
    expect(read.median).toBeLessThan(100 * FACTOR);
    expect(write.median).toBeLessThan(100 * FACTOR);
  }, 120_000);
});
