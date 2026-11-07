// U15 memory (NFR1.155; scalability-design.md section 3). Runs in the `memory` project (forks,
// --expose-gc), with the U9 memory test's method: heapUsed after two forced collections, before
// and after, with the results held. The fixture is an in-memory fs plugged in through `fsFor`
// (built before the first measurement): 20 plugin folder sources x 200 plugins, and 2,000
// projects x (10 compose stamps + a graph with 10 plugin nodes). What U15 keeps - the snapshot's
// plugin folder records, the harness plugin fields and the per-file cursors of the next read -
// adds at most 40 MB (requester-approved amendment of NFR1.155, 2026-11-08: the same data
// retains 33.6-35.0 MB on the CI Linux x64 runners vs 21 MB on macOS arm64 - a stable
// per-platform retention difference, not noise; the limit now covers both platforms).
import { posix } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  newCursorBook,
  readHarnessPlugins,
  readSources,
  type HarnessPluginFields,
  type SourceInput,
} from '../../../../src/server/record-reader/index.ts';
import type { SourceContext } from '../../../../src/server/record-reader/context.ts';
import { rootedFs } from '../../../../src/server/record-reader/safe-fs.ts';
import { snapshotFromOutcome } from '../../../../src/server/snapshot/load.ts';
import { harnessFiles, memFs, pluginFiles, type MemFs } from '../../fixtures/mem-fs.ts';

const MB = 1024 * 1024;
const SOURCES = 20;
const PLUGINS = 200;
const PROJECTS = 2_000;
const gc = (): void => {
  const collect = (globalThis as { gc?: () => void }).gc;
  if (!collect) throw new Error('run with --expose-gc (the memory test project)');
  // Collect until heapUsed settles (at most five rounds): two rounds leave
  // lazily-freed garbage behind on the CI runners and overstate what is kept.
  let last = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 5; i += 1) {
    collect();
    const used = process.memoryUsage().heapUsed;
    if (last - used < MB / 4) break;
    last = used;
  }
};

let fs: MemFs;
beforeAll(() => {
  const files = new Map<string, string>();
  for (let s = 0; s < SOURCES; s += 1) {
    for (let p = 0; p < PLUGINS; p += 1) pluginFiles(`/plugins/s${s}`, `plugin-${p}`, files);
  }
  for (let w = 0; w < PROJECTS; w += 1) harnessFiles(`/ws/p${w}`, 10, 10, files);
  fs = memFs(files);
}, 120_000);

describe('U15 memory (NFR1.155)', () => {
  it('keeps at most 40 MB for 20 x 200 plugins and 2,000 projects of harness plugin records', async () => {
    expect(fs.fileCount).toBe(SOURCES * PLUGINS * 7 + PROJECTS * 12);
    const sources: SourceInput[] = Array.from({ length: SOURCES }, (_, s) => ({
      sourceId: `plugin-${String(s).padStart(12, '0')}`,
      kind: 'plugin-folder',
      location: `/plugins/s${s}`,
    }));
    // Warm-up: run the whole read path once on a small slice and discard it, so
    // first-call machinery (JIT code objects, feedback vectors, lazy caches) is
    // allocated before the window opens; it is not data the records keep.
    {
      const warm = await readSources([sources[0]!], { fsFor: () => fs });
      snapshotFromOutcome(warm, { dataMode: 'real' });
      const root = '/ws/p0';
      const cursors = newCursorBook();
      const warmCtx: SourceContext = {
        fs: rootedFs(fs, root, root),
        sourceId: 'local-warm-up-000',
        source: { sourceId: 'local-warm-up-000', kind: 'local', location: root },
        root,
        realRoot: root,
        issues: [],
        cursors,
      };
      const warmJson = JSON.parse(
        await fs.readFile(posix.join(root, '.claude', 'tools', 'data', 'harness.json')),
      ) as unknown;
      await readHarnessPlugins(warmCtx, '.claude', { value: warmJson, reported: false }, 0);
    }
    gc();
    const before = process.memoryUsage().heapUsed;

    const outcome = await readSources(sources, { fsFor: () => fs });
    const { snapshot } = snapshotFromOutcome(outcome, { dataMode: 'real' });
    const harnesses: HarnessPluginFields[] = [];
    const books = [];
    for (let w = 0; w < PROJECTS; w += 1) {
      const root = `/ws/p${w}`;
      const cursors = newCursorBook();
      const ctx: SourceContext = {
        fs: rootedFs(fs, root, root),
        sourceId: `local-${String(w).padStart(12, '0')}`,
        source: { sourceId: `local-${String(w).padStart(12, '0')}`, kind: 'local', location: root },
        root,
        realRoot: root,
        issues: [],
        cursors,
      };
      const harnessJson = JSON.parse(
        await fs.readFile(posix.join(root, '.claude', 'tools', 'data', 'harness.json')),
      ) as unknown;
      harnesses.push(
        await readHarnessPlugins(ctx, '.claude', { value: harnessJson, reported: false }, 0),
      );
      books.push(cursors.next);
    }

    gc();
    const kept = (process.memoryUsage().heapUsed - before) / MB;
    process.stdout.write(
      `U15 memory: ${SOURCES} x ${PLUGINS} plugins and ${PROJECTS} harnesses kept ${kept.toFixed(1)} MB\n`,
    );
    expect(snapshot.pluginFolders).toHaveLength(SOURCES);
    expect(snapshot.pluginFolders?.every((f) => f.plugins.length === PLUGINS)).toBe(true);
    expect(snapshot.pluginFolders?.[0]?.plugins[0]?.addedStages).toHaveLength(3);
    expect(
      harnesses.every((h) => h.composeStamps.length === 10 && h.pluginStageNodes.length === 10),
    ).toBe(true);
    expect(outcome.state?.cursors.size).toBe(SOURCES * PLUGINS * 7);
    expect(books.every((b) => b.size === 11)).toBe(true);
    expect(kept).toBeLessThanOrEqual(40);
  }, 120_000);
});
