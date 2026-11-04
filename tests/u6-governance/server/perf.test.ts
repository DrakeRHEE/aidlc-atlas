// U6 response times at the design-limit scale (NFR1.52-NFR1.54, NFR1.57, NFR1.59): 200 projects,
// 500 catalog entries filled to every limit, 2,000 intents and documents. "Without cache" is the
// first request of a snapshot / catalog; "with cache" the second. GitHub Actions gets twice the
// time (CI=true). The page-size check uses the worst input: every cell line has a reason.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { PluginStatusPage } from '../../../src/shared/contracts/index.ts';
import { synthGovernance } from '../fixtures/synth-governance.ts';
import { call, enc, u6App, type U6App } from '../fixtures/u6-setup.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const MB = 1024 * 1024;
const apps: U6App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

async function synthApp(worst: boolean): Promise<U6App & { keys: readonly string[] }> {
  const world = synthGovernance({ worst });
  const a = await u6App(world.snapshot);
  apps.push(a);
  // The catalog section of the real mode, written before the first request reads it.
  writeFileSync(join(a.double.dataDir, 'catalog.json'), JSON.stringify(world.section));
  return { ...a, keys: world.projectKeys };
}

async function timed<T>(run: () => Promise<T>): Promise<{ ms: number; value: T }> {
  const started = performance.now();
  const value = await run();
  return { ms: performance.now() - started, value };
}

describe('U6 performance at the design-limit scale', () => {
  it('answers /plugin-status in 1 s without and 300 ms with cache, a page under 4 MB in the worst case', async () => {
    const { app } = await synthApp(true);
    const cold = await timed(() => call(app, 'GET', '/api/v1/plugin-status'));
    expect(cold.value.status).toBe(200);
    const data = cold.value.body.data as PluginStatusPage;
    const lines = data.rows.reduce((n, r) => n + r.cells.reduce((m, c) => m + c.length, 0), 0);
    expect(lines).toBe(50 * 500 * 2);
    expect(data.rows[0]?.cells[0]?.[0]).toMatchObject({
      h: 'claude',
      s: 'u',
      r: 'su',
      f: '.claude/settings.json',
    });
    expect(cold.value.bytes).toBeLessThanOrEqual(4 * MB);
    expect(cold.ms).toBeLessThan(1_000 * FACTOR);
    const warm = await timed(() => call(app, 'GET', '/api/v1/plugin-status?page=2'));
    expect(warm.value.status).toBe(200);
    expect(warm.ms).toBeLessThan(300 * FACTOR);
  });

  it('answers /plugin-status of the usual design-limit input within the same limits', async () => {
    const { app, keys } = await synthApp(false);
    const cold = await timed(() => call(app, 'GET', '/api/v1/plugin-status'));
    expect(cold.value.status).toBe(200);
    expect(cold.ms).toBeLessThan(1_000 * FACTOR);
    const warm = await timed(() =>
      call(app, 'GET', `/api/v1/plugin-status?projectKey=${enc(keys[0]!)}`),
    );
    expect(warm.value.status).toBe(200);
    expect(warm.ms).toBeLessThan(300 * FACTOR);
  });

  it('reads the 500-entry catalog in 100 ms and saves it in 300 ms (2 MB file)', async () => {
    const { app } = await synthApp(false);
    await call(app, 'GET', '/api/v1/catalog');
    const read = await timed(() => call(app, 'GET', '/api/v1/catalog'));
    expect(read.value.status).toBe(200);
    expect(read.ms).toBeLessThan(100 * FACTOR);
    const view = read.value.body.data as {
      updatedAt: string;
      entries: Array<{ catalogId: string }>;
    };
    const id = view.entries[0]!.catalogId;
    const write = await timed(() =>
      call(app, 'PUT', `/api/v1/catalog/${id}`, {
        payload: {
          entry: {
            name: 'renamed-plugin',
            tool: '나'.repeat(100),
            harnessAvailability: { claude: true },
          },
          baseUpdatedAt: view.updatedAt,
        },
      }),
    );
    expect(write.value.status).toBe(200);
    expect(write.ms).toBeLessThan(300 * FACTOR);
  });

  it('answers the version and document paths in 500 ms without and 100 ms with cache', async () => {
    const { app, keys } = await synthApp(false);
    const intentKey = `${keys[0]!}/default/261001-intent-0`;
    const cold = await timed(() => call(app, 'GET', '/api/v1/versions/summary'));
    expect(cold.value.status).toBe(200);
    expect(cold.ms).toBeLessThan(500 * FACTOR);
    for (const url of [
      '/api/v1/versions/summary',
      `/api/v1/projects/${enc(keys[0]!)}/versions`,
      `/api/v1/intents/${enc(intentKey)}/version`,
      '/api/v1/documents',
      `/api/v1/documents?intentKey=${enc(intentKey)}`,
    ]) {
      const warm = await timed(() => call(app, 'GET', url));
      expect(warm.value.status, url).toBe(200);
      expect(warm.ms, url).toBeLessThan(100 * FACTOR);
    }
    const all = await call(app, 'GET', '/api/v1/documents');
    expect((all.body.data as unknown[]).length).toBe(2_000);
  });
});
