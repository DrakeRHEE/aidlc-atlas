// U15 plugin read timing (NFR1.152; performance-design.md section 4). The reading functions
// are timed directly, not as the difference of two whole re-reads. The fixture (200 plugins,
// each with a manifest, 3 stage files and 3 overlay files, as real files in a temporary folder)
// is built in beforeAll, outside the timed part. Each figure is the median of five runs after
// one warm-up. Limits are never raised; only the CI factor (2 when CI=true) is applied.
//   first read (no cache):   200 plugins <= 1 s; sample folder + sample harness files <= 200 ms
//   re-read (cache, same):   200 plugins <= 200 ms
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  newCursorBook,
  readHarnessPlugins,
  readPluginSource,
  type CursorBook,
  type SafeFs,
} from '../../../../src/server/record-reader/index.ts';
import type { SourceContext } from '../../../../src/server/record-reader/context.ts';
import { limitFs } from '../../../../src/server/record-reader/limit.ts';
import { nodeSafeFs, rootedFs } from '../../../../src/server/record-reader/safe-fs.ts';
import { APP_ROOT } from '../../../u1-walking-skeleton/server/helpers/demo.ts';
import {
  overlayMd,
  pluginSource,
  removeDir,
  stageMd,
  tempDir,
  writePlugin,
} from '../../fixtures/plugins.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const PLUGINS = 200;

let tmp: string;
let root: string;
beforeAll(() => {
  tmp = tempDir('u15-perf-');
  root = join(tmp, 'plugins');
  for (let i = 0; i < PLUGINS; i += 1) {
    const name = `plugin-${String(i).padStart(3, '0')}`;
    const stages: Record<string, string> = {};
    const overlays: Record<string, string> = {};
    for (let k = 0; k < 3; k += 1) {
      stages[`operation/${name}-s${k}.md`] = stageMd(`${name}-s${k}`, 'Body text. '.repeat(80));
      overlays[`construction/target-${k}.md`] = overlayMd(
        `core-stage-${k}`,
        'Overlay. '.repeat(80),
      );
    }
    writePlugin(root, name, { stages, overlays });
  }
}, 120_000);
afterAll(() => removeDir(tmp));

/** The source's own fs as readSources gives it (at most two file operations in flight). */
const sourceFs = (): SafeFs => limitFs(nodeSafeFs).fs;

async function median(times: number, run: () => Promise<void>): Promise<number> {
  await run(); // warm-up
  const timed: number[] = [];
  for (let i = 0; i < times; i += 1) {
    const started = performance.now();
    await run();
    timed.push(performance.now() - started);
  }
  return timed.sort((a, b) => a - b)[Math.floor(times / 2)]!;
}

async function readAll(location: string, book: CursorBook) {
  const read = await readPluginSource(pluginSource(location), sourceFs(), book);
  if (typeof read === 'string') throw new Error(`plugin folder not read: ${read}`);
  return read;
}

describe('U15 plugin read timing (NFR1.152)', () => {
  it('reads a 200-plugin folder the first time within 1 s', async () => {
    const ms = await median(5, async () => {
      const read = await readAll(root, newCursorBook());
      expect(read.folder.plugins).toHaveLength(PLUGINS);
      expect(read.folder.plugins[0]?.addedStages).toHaveLength(3);
    });
    process.stdout.write(
      `U15 perf first read 200 plugins: median ${ms.toFixed(1)} ms (limit ${1_000 * FACTOR} ms)\n`,
    );
    expect(ms).toBeLessThanOrEqual(1_000 * FACTOR);
  }, 60_000);

  it('re-reads the unchanged 200-plugin folder within 200 ms (cache, no parse)', async () => {
    const first = newCursorBook();
    await readAll(root, first);
    expect(first.stats.full).toBe(PLUGINS * 7);
    const ms = await median(5, async () => {
      const book = newCursorBook(first.next);
      const read = await readAll(root, book);
      expect(read.folder.plugins).toHaveLength(PLUGINS);
      expect(book.stats).toEqual({ reused: PLUGINS * 7, appended: 0, full: 0 });
    });
    process.stdout.write(
      `U15 perf re-read 200 plugins: median ${ms.toFixed(1)} ms (limit ${200 * FACTOR} ms)\n`,
    );
    expect(ms).toBeLessThanOrEqual(200 * FACTOR);
  }, 60_000);

  it('reads the sample plugin folder and the sample harness files the first time within 200 ms', async () => {
    const demo = join(APP_ROOT, 'demo');
    const workspaces = ['orders', 'insights', 'studio'].map((w) => join(demo, 'workspaces', w));
    const harnessJson = workspaces.map(
      (w) =>
        JSON.parse(
          readFileSync(join(w, '.claude', 'tools', 'data', 'harness.json'), 'utf8'),
        ) as unknown,
    );
    const ms = await median(5, async () => {
      const folder = await readAll(join(demo, 'plugins'), newCursorBook());
      expect(folder.folder.plugins).toHaveLength(3);
      for (const [i, location] of workspaces.entries()) {
        const fs = sourceFs();
        const ctx: SourceContext = {
          fs: rootedFs(fs, location, await fs.realpath(location)),
          sourceId: `demo:${i}`,
          source: { sourceId: `demo:${i}`, kind: 'demo-fixture', location },
          root: location,
          realRoot: await fs.realpath(location),
          issues: [],
          cursors: newCursorBook(),
        };
        const fields = await readHarnessPlugins(
          ctx,
          '.claude',
          { value: harnessJson[i], reported: false },
          0,
        );
        expect(fields.composeStamps.length).toBeGreaterThan(0);
      }
    });
    process.stdout.write(
      `U15 perf sample first read: median ${ms.toFixed(1)} ms (limit ${200 * FACTOR} ms)\n`,
    );
    expect(ms).toBeLessThanOrEqual(200 * FACTOR);
  }, 60_000);
});
