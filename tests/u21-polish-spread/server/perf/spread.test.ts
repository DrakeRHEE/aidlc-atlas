// U21 first-request cost of /analytics/plugin-spread at the design limit (NFR1.217, NFR1.218):
// the real U6 and U8 over a synth-governance snapshot of 2,000 projects x 50 plugin columns in
// 10 organizations, one of them (demo-org-9) all unknown. Limits are U16's: cold 1,000 ms
// (the first request pays the C34 memo build), warm 300 ms, the answer at most 4 MB, twice the
// time on GitHub Actions. In the `perf` group: real-module timings run alone after every other
// project (team.md: stabilise the measurement, never raise the limit).
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { PluginSpreadAnalytics } from '../../../../src/shared/contracts/index.ts';
import {
  synthGovernance,
  type SynthGovernance,
} from '../../../u6-governance/fixtures/synth-governance.ts';
import { call, u8App, type U8App } from '../../../u8-reports-analytics/fixtures/u8-setup.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const MB = 1024 * 1024;
const SPREAD = '/api/v1/analytics/plugin-spread';

const apps: U8App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

async function timed(work: () => Promise<unknown>): Promise<number> {
  const started = performance.now();
  await work();
  return performance.now() - started;
}

describe('U21 plugin-spread performance (NFR1.218)', () => {
  // The fixture is built outside the measured span (team.md stabilisation rule).
  let world: SynthGovernance;
  beforeAll(() => {
    world = synthGovernance({
      projects: 2_000,
      entries: 50,
      pluginFolders: 5,
      pluginsPerFolder: 10,
      stampRatio: 0.3,
      unknownOrg: 9,
      snapshotId: 'synth-u21-spread',
    });
  }, 120_000);

  it('answers 2,000 x 50 cold in 1 s, warm in 300 ms, at most 4 MB (NFR1.217, NFR1.218)', async () => {
    const a = await u8App(world.snapshot);
    apps.push(a);
    let answer: Awaited<ReturnType<typeof call>>;
    const cold = await timed(async () => {
      answer = await call(a.app, SPREAD);
    });
    expect(answer!.status).toBe(200);
    expect(answer!.bytes).toBeLessThanOrEqual(4 * MB);
    const data = answer!.body.data as PluginSpreadAnalytics;
    // NFR1.217: no unused pair travels - every row is adopted or the unknown organization's
    // column row - and the row count is bounded by organizations x columns.
    expect(data.rows.length).toBeGreaterThan(0);
    expect(data.rows.length).toBeLessThanOrEqual(10 * world.pluginNames.length);
    expect(
      data.rows.every((r) => r.adopted >= 1 || (r.judgeable === 0 && r.unknownCount > 0)),
    ).toBe(true);
    const unknownRows = data.rows.filter((r) => r.orgKey === 'github.com/demo-org-9');
    expect(unknownRows).toHaveLength(world.pluginNames.length);
    expect(
      unknownRows.every((r) => r.adopted === 0 && r.judgeable === 0 && r.unknownCount === 200),
    ).toBe(true);
    const warm = await timed(() => call(a.app, SPREAD));
    console.log(
      `U21 spread perf: cold ${cold.toFixed(1)} ms (limit ${1_000 * FACTOR}), warm ${warm.toFixed(1)} ms (limit ${300 * FACTOR}), ${answer!.bytes} bytes`,
    );
    expect(cold).toBeLessThan(1_000 * FACTOR);
    expect(warm).toBeLessThan(300 * FACTOR);
  }, 60_000);
});
