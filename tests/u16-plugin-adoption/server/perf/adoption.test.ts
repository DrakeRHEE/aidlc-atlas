// U16 adoption timings at the design limits (NFR1.161, NFR1.162, NFR1.164), in the `perf`
// project so they run alone after every other project (team.md: stabilise the measurement, never
// raise the limit). The limits are the ones the earlier governance screens hold: cold 1,000 ms,
// warm 300 ms, a page under 4 MB, twice the time on GitHub Actions.
//   NFR1.161 - the existing 200-project design-limit fixture with AI-DLC plugin records;
//   NFR1.162 - the extended fixture, 2,000 projects x 50 plugin columns (internal-tool entries
//              lowered to 50 so the old judgement does not eat the limit first, review m-3);
//   NFR1.164 - 200 plugin folders x 1 plugin each: completeness and agreement, no time target.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { PluginStatusPage } from '../../../../src/shared/contracts/index.ts';
import {
  synthGovernance,
  type SynthGovernance,
} from '../../../u6-governance/fixtures/synth-governance.ts';
import { call, u6App, type U6App } from '../../../u6-governance/fixtures/u6-setup.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const MB = 1024 * 1024;
const apps: U6App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

async function appOf(world: SynthGovernance): Promise<U6App> {
  const a = await u6App(world.snapshot);
  apps.push(a);
  writeFileSync(join(a.double.dataDir, 'catalog.json'), JSON.stringify(world.section));
  return a;
}

async function timed<T>(run: () => Promise<T>): Promise<{ ms: number; value: T }> {
  const started = performance.now();
  const value = await run();
  return { ms: performance.now() - started, value };
}

describe('U16 adoption performance', () => {
  // The fixtures are built outside the measured span (team.md stabilisation rule).
  let designLimit: SynthGovernance;
  let extended: SynthGovernance;
  let wide: SynthGovernance;
  beforeAll(() => {
    designLimit = synthGovernance({
      pluginFolders: 4,
      pluginsPerFolder: 5,
      stampRatio: 0.3,
      selectionMix: true,
    });
    extended = synthGovernance({
      projects: 2_000,
      entries: 50,
      pluginFolders: 5,
      pluginsPerFolder: 10,
      stampRatio: 0.3,
      selectionMix: true,
      snapshotId: 'synth-u16-wide',
    });
    wide = synthGovernance({
      projects: 50,
      entries: 10,
      pluginFolders: 200,
      pluginsPerFolder: 1,
      stampRatio: 0.1,
      snapshotId: 'synth-u16-200',
    });
  }, 120_000);

  it('answers both aidlc paths of the 200-project design limit within the old limits (NFR1.161)', async () => {
    const a = await appOf(designLimit);
    const catalog = await timed(() => call(a.app, 'GET', '/api/v1/aidlc-plugins'));
    expect(catalog.value.status).toBe(200);
    expect(catalog.value.bytes).toBeLessThanOrEqual(4 * MB);
    expect(catalog.ms).toBeLessThan(1_000 * FACTOR);
    const cold = await timed(() => call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc'));
    expect(cold.value.status).toBe(200);
    const page = cold.value.body.data as PluginStatusPage;
    expect(page.entries).toHaveLength(20);
    expect(cold.value.bytes).toBeLessThanOrEqual(4 * MB);
    expect(cold.ms).toBeLessThan(1_000 * FACTOR);
    const warm = await timed(() => call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc&page=2'));
    expect(warm.value.status).toBe(200);
    expect(warm.ms).toBeLessThan(300 * FACTOR);
  });

  it('judges 2,000 projects x 50 plugins cold in 1 s and warm in 300 ms (NFR1.162)', async () => {
    const a = await appOf(extended);
    const cold = await timed(() => call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc'));
    expect(cold.value.status).toBe(200);
    const page = cold.value.body.data as PluginStatusPage;
    expect(page.entries).toHaveLength(50);
    expect(page.rows).toHaveLength(50);
    expect(cold.value.body.meta!['page']).toMatchObject({ totalRows: 2_000 });
    expect(cold.value.bytes).toBeLessThanOrEqual(4 * MB);
    expect(cold.ms).toBeLessThan(1_000 * FACTOR);
    const warm = await timed(() => call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc&page=20'));
    expect(warm.value.status).toBe(200);
    expect(warm.ms).toBeLessThan(300 * FACTOR);
  });

  it('completes 200 plugin folders without a time target, numbers agreeing (NFR1.164)', async () => {
    const a = await appOf(wide);
    const res = await call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc');
    expect(res.status).toBe(200);
    const page = res.body.data as PluginStatusPage;
    expect(page.entries).toHaveLength(200);
    const catalog = await call(a.app, 'GET', '/api/v1/aidlc-plugins');
    expect((catalog.body.data as { folders: unknown[] }).folders).toHaveLength(200);
    const summary = await a.u6.governance.aidlcAdoption('synth-u16-200');
    expect(summary.plugins).toHaveLength(200);
    for (const row of page.rows) {
      const project = summary.projects.find((p) => p.projectKey === row.projectKey)!;
      expect(project.enabled, row.projectKey).toEqual(row.adoption!.enabled.map((e) => e.name));
    }
  });
});
