// U23 cache memory (NFR1.236, NFR1.240): over the 2,000-intent hero fixture, the WHOLE cache -
// the one organization slot plus the 20 intent slots - adds at most 5 MB, and a 21st intent
// scope pushes the least recently used slot out instead of growing. Runs in the `memory`
// project (forks, --expose-gc): heap use after forced collections. The world is built in
// beforeAll, before the first measurement.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  heroWorld,
  insightsWorld,
  type HeroWorld,
  type InsightsWorld,
} from '../../fixtures/insights-world.ts';
import { call } from '../../fixtures/insights-doors.ts';

const MB = 1024 * 1024;
const INSIGHTS = '/api/v1/value/insights';

const gc = (): void => {
  const collect = (globalThis as { gc?: () => void }).gc;
  if (!collect) throw new Error('run with --expose-gc (the memory test project)');
  collect();
  collect();
};

let world: HeroWorld;
let setup: InsightsWorld;

beforeAll(async () => {
  world = heroWorld(2_000);
  setup = await insightsWorld(world);
}, 180_000);

afterAll(async () => {
  await setup?.cleanup();
}, 60_000);

describe('U23 cache memory', () => {
  it('keeps the whole cache within 5 MB and at most 20 intent slots (NFR1.236, NFR1.240)', async () => {
    setup.insights.clearSlots();
    // One answer first, so the one-off cost of the door state and the HTTP path is paid
    // before the measurement starts (what is measured is the slots themselves).
    expect((await call(setup.app, INSIGHTS)).status).toBe(200);
    setup.insights.clearSlots();
    const builtBefore = setup.insights.builds;
    gc();
    const before = process.memoryUsage().heapUsed;
    expect((await call(setup.app, INSIGHTS)).status).toBe(200);
    for (let i = 0; i < 21; i += 1) {
      const key = setup.intentKeys[i] as string;
      const answer = await call(setup.app, `${INSIGHTS}?intentKey=${encodeURIComponent(key)}`);
      expect(answer.status).toBe(200);
    }
    // 1 organization slot + 20 intent slots: the 21st read dropped the oldest one.
    expect(setup.insights.slotCount).toBe(21);
    expect(setup.insights.builds - builtBefore).toBe(22);
    gc();
    const kept = (process.memoryUsage().heapUsed - before) / MB;
    process.stdout.write(`U23 memory: cache kept ${kept.toFixed(2)} MB (limit 5 MB)\n`);
    expect(kept).toBeLessThanOrEqual(5);
    // The oldest intent slot is gone, so reading it again computes once more.
    const oldest = setup.intentKeys[0] as string;
    await call(setup.app, `${INSIGHTS}?intentKey=${encodeURIComponent(oldest)}`);
    expect(setup.insights.builds - builtBefore).toBe(23);
    expect(setup.insights.slotCount).toBe(21);
  }, 120_000);
});
