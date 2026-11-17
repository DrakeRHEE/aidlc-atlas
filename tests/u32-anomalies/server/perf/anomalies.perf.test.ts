// U32 timings at the design limits (NFR1.321-NFR1.326; performance-design.md section 5): the
// 2,000-intent U32 world through the real AnomalyService over prepared doors. Limits are the
// design's: cold 1,000 ms and warm 300 ms for the organization, space and intent scopes, the
// judgement 100 ms at 2,000 intents with a 1,000 -> 2,000 median ratio of at most 2.5, and the
// organization answer at 500 items and at most 1 MB - twice the times on GitHub Actions. The
// world is built in beforeAll, outside every measured span. Every figure is the MEDIAN of five
// measured runs after one unmeasured warm-up (team.md: stabilise the measurement, never raise
// the limit); a cold run empties the held list first. In the `perf` group (one file at a time).
import { beforeAll, describe, expect, it } from 'vitest';
import { ANOMALY_KINDS, ANSWER_ITEMS_LIMIT } from '../../../../src/shared/contracts/index.ts';
import { detectAnomalies } from '../../../../src/server/u11-briefing/anomalies/detect.ts';
import type { AnomalyScopeQuery } from '../../../../src/server/u11-briefing/anomalies/service.ts';
import { anomalyWorld, factsOf, type AnomalyWorld } from '../../fixtures/anomaly-world.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const MB = 1024 * 1024;
const RUNS = 5;

let world: AnomalyWorld;

beforeAll(() => {
  world = anomalyWorld();
}, 180_000);

const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
};

async function medianOf(
  work: () => Promise<unknown> | unknown,
  before: () => void = () => undefined,
): Promise<{ median: number; all: number[] }> {
  before();
  await work();
  const all: number[] = [];
  for (let i = 0; i < RUNS; i += 1) {
    before();
    const started = performance.now();
    await work();
    all.push(performance.now() - started);
  }
  return { median: median(all), all };
}

const fmt = (r: { median: number; all: number[] }): string =>
  `median ${r.median.toFixed(1)} ms [${r.all.map((v) => v.toFixed(1)).join(', ')}]`;

const ask = (scope: AnomalyScopeQuery) => async () =>
  JSON.stringify((await world.service.anomalies(scope)).data);

async function coldWarm(name: string, scope: AnomalyScopeQuery) {
  const builds = world.service.builds;
  const cold = await medianOf(ask(scope), () => world.service.clearMemo());
  expect(world.service.builds - builds).toBe(RUNS + 1);
  const afterCold = world.service.builds;
  const warm = await medianOf(ask(scope));
  // NFR1.326: a held list answers without computing again.
  expect(world.service.builds).toBe(afterCold);
  console.info(`u32 perf ${name}: cold ${fmt(cold)}, warm ${fmt(warm)}`);
  expect(cold.median).toBeLessThanOrEqual(1_000 * FACTOR);
  expect(warm.median).toBeLessThanOrEqual(300 * FACTOR);
}

describe('U32 anomaly timings (NFR1.321-NFR1.326)', () => {
  it('runs a world that crosses every rule: all eight kinds, more than 500 in all', async () => {
    const started = performance.now();
    const answer = await world.service.anomalies({ kind: 'org' });
    console.info(
      `u32 perf first request (all slots empty): ${(performance.now() - started).toFixed(1)} ms`,
    );
    const counts = answer.data.counts!;
    expect(counts.high + counts.medium + counts.low).toBeGreaterThan(500);
    const kinds = new Map<string, number>();
    for (const a of world.service.memoList) kinds.set(a.kind, (kinds.get(a.kind) ?? 0) + 1);
    console.info(`u32 perf world kinds: ${JSON.stringify(Object.fromEntries(kinds))}`);
    for (const kind of ANOMALY_KINDS) expect(kinds.get(kind) ?? 0, kind).toBeGreaterThan(0);
  });

  it('answers the organization within cold 1,000 ms and warm 300 ms (NFR1.321)', async () => {
    await coldWarm('org', { kind: 'org' });
  });

  it('answers a space and an intent within the same limits (NFR1.321)', async () => {
    await coldWarm('space', { kind: 'space', key: world.spaceKeys[7]! });
    const intent = world.specs.find((x) => x.inFlight)!;
    await coldWarm('intent', { kind: 'intent', key: intent.intentKey });
  });

  it('judges 2,000 intents within 100 ms, and 2,000 at most 2.5 times 1,000 (NFR1.322, NFR1.325)', async () => {
    const half = factsOf(world, 1_000);
    const all = factsOf(world, 2_000);
    const small = await medianOf(() => detectAnomalies(half));
    const large = await medianOf(() => detectAnomalies(all));
    console.info(`u32 perf judge: 1,000 ${fmt(small)}, 2,000 ${fmt(large)}`);
    expect(large.median).toBeLessThanOrEqual(100 * FACTOR);
    expect(large.median / small.median).toBeLessThanOrEqual(2.5);
  });

  it('cuts the organization answer to 500 items within 1 MB (NFR1.323, NFR1.326)', async () => {
    world.service.clearMemo();
    const before = world.service.builds;
    const answer = await world.service.anomalies({ kind: 'org' });
    const bytes = Buffer.byteLength(JSON.stringify({ data: answer.data }));
    console.info(
      `u32 perf org answer: ${answer.data.items.length} of ${answer.data.total}, ${bytes} bytes`,
    );
    expect(answer.data.items).toHaveLength(ANSWER_ITEMS_LIMIT);
    expect(answer.data.total).toBeGreaterThan(ANSWER_ITEMS_LIMIT);
    expect(bytes).toBeLessThanOrEqual(1 * MB);
    await world.service.anomalies({ kind: 'space', key: world.spaceKeys[0]! });
    expect(world.service.builds - before).toBe(1);
  });

  // U43 (NFR1.431-NFR1.434; performance-design.md PD-1, scalability-design.md SCD-1): the team
  // status of the same world - 200 spaces - through the same held list.
  const spaces = async () => JSON.stringify((await world.service.spaceStatuses()).data);

  it('answers the team status within cold 1,000 ms and warm 300 ms (NFR1.431)', async () => {
    const builds = world.service.builds;
    const cold = await medianOf(spaces, () => world.service.clearMemo());
    expect(world.service.builds - builds).toBe(RUNS + 1);
    const afterCold = world.service.builds;
    const warm = await medianOf(spaces);
    expect(world.service.builds).toBe(afterCold);
    console.info(`u43 perf spaces: cold ${fmt(cold)}, warm ${fmt(warm)}`);
    expect(cold.median).toBeLessThanOrEqual(1_000 * FACTOR);
    expect(warm.median).toBeLessThanOrEqual(300 * FACTOR);
  });

  it('keeps the team status of 200 spaces within 200 KB, sharing one build (NFR1.434)', async () => {
    world.service.clearMemo();
    const before = world.service.builds;
    const [answer] = await Promise.all([
      world.service.spaceStatuses(),
      world.service.anomalies({ kind: 'org' }),
    ]);
    const bytes = Buffer.byteLength(JSON.stringify({ data: answer.data }));
    console.info(`u43 perf spaces answer: ${answer.data.items.length} spaces, ${bytes} bytes`);
    expect(answer.data.items).toHaveLength(world.spaceKeys.length);
    expect(bytes).toBeLessThanOrEqual(200 * 1024);
    expect(world.service.builds - before).toBe(1);
  });
});
