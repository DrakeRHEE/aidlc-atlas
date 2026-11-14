// U31 read cache in the manager (BR315.1-BR315.6, AC7.5.1-AC7.5.4; reliability-design.md R5-R7,
// R9; security-design.md S5) with a temporary app data folder per test: cached data shows before
// the first read (stale, cached) and its cursors are opened once; a changed read writes the file,
// an unchanged one writes nothing; a failed write is one line and the read goes on; a clear or a
// removal during a write leaves no file; an over-size cache is not kept; sample mode has no
// folder; start-up cleans temporary and orphan files and drops an invalid cache; and after a
// restart the real reader reads on from the cache, picking up a file changed while it was off.
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  realpathSync,
  statSync,
} from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createReadCacheStore,
  openAppSettings,
  readCacheFileName,
  READ_CACHE_DIR,
} from '../../../src/server/app-settings/index.ts';
import { nodeWriteOps, type WriteOps } from '../../../src/server/app-settings/sections.ts';
import type { SourceReadResult } from '../../../src/server/record-reader/index.ts';
import { decodeCache, encodeCache } from '../../../src/server/reread/cache-codec.ts';
import { RereadManager } from '../../../src/server/reread/manager.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';
import {
  auditEntry,
  auditFile,
  auditRel,
  buildWorkspace,
} from '../../u2-ingestion/fixtures/workspace-builder.ts';
import {
  demoResults,
  inputOf,
  local,
  managerWorld,
  resultFor,
  turns,
  type WorldOptions,
} from './helpers/manager-world.ts';
import { deferred } from './helpers/reader-fs.ts';

let orders: SourceReadResult;
let insights: SourceReadResult;
let tmp: TmpDataDir;
let cacheDir: string;

beforeAll(async () => {
  ({ orders, insights } = await demoResults());
});
beforeEach(() => {
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
  cacheDir = join(tmp.dataDir, READ_CACHE_DIR);
});
afterEach(() => tmp.cleanup());

const storeWith = (ops?: WriteOps, logger = memoryLogger().logger) =>
  createReadCacheStore({ dataDir: tmp.dataDir, logger, ...(ops ? { ops } : {}) });

/** A real-mode world whose sources sit at real folders (the cache checks their real paths). */
function realWorld(ops?: WriteOps, extra: WorldOptions['extra'] = {}) {
  const a = local(1, tmp.base);
  const b = local(2, realpathSync(join(tmp.base, '..')));
  const store = storeWith(ops);
  const world = managerWorld({ mode: 'real', regs: [a, b], readCache: store, extra });
  return { ...world, a, b, store };
}

async function finishBoth(
  world: ReturnType<typeof realWorld>,
  extra: { full?: number } = {},
): Promise<void> {
  world.manager.request('startup');
  await turns();
  const stats = { reused: 0, appended: 0, full: extra.full ?? 1 };
  world.latest(world.a.sourceId).finish(resultFor(inputOf(world.a), orders), { fileStats: stats });
  world
    .latest(world.b.sourceId)
    .finish(resultFor(inputOf(world.b), insights), { fileStats: stats });
  await world.manager.idle();
}

const fileOf = (id: string): string => join(cacheDir, readCacheFileName(id));

describe('U31 manager read cache (BR315)', () => {
  it('shows cached data before the first read - stale (cached), reading - and opens it once', async () => {
    const world = realWorld();
    const cached = encodeCache({
      sourceId: world.a.sourceId,
      location: world.a.location,
      realPath: realpathSync(world.a.location),
      savedAt: '2026-11-13T09:00:00.000Z',
      lastGood: { at: '2026-11-13T08:59:00.000Z', result: resultFor(inputOf(world.a), orders) },
      cursors: new Map(),
      git: undefined,
    });
    expect(await world.store.write(world.a.sourceId, cached, () => true)).toBe('written');
    await world.manager.loadCache();
    expect(world.manager.get().intents.length).toBeGreaterThan(0);
    expect(world.manager.get().staleSources).toEqual([
      { sourceId: world.a.sourceId, lastGoodAt: '2026-11-13T08:59:00.000Z', cause: 'cached' },
    ]);
    expect(world.manager.sourceState(world.a.sourceId).status).toBe('reading');
    world.manager.request('startup');
    await turns();
    expect([...(world.starts[0]!.options.verify ?? [])]).toEqual([world.a.sourceId]);
    expect(world.log.lines().some((l) => l.event === 'read-cache-loaded' && l.sources === 1)).toBe(
      true,
    );
    world.manager.close();
  });

  it('writes the cache after a changed read and nothing after an unchanged one', async () => {
    const world = realWorld();
    await finishBoth(world);
    await world.manager.settled();
    const decoded = decodeCache(
      ((await world.store.load(world.a.sourceId)) as { text: string }).text,
      {
        sourceId: world.a.sourceId,
        location: world.a.location,
        realPath: realpathSync(world.a.location),
      },
    );
    expect(decoded.ok && decoded.value.lastGood?.result.status).toBe('ok');
    const mtime = statSync(fileOf(world.a.sourceId)).mtimeMs;
    const written = world.log.lines().filter((l) => l.event === 'read-cache-written').length;
    expect(written).toBe(2);
    world.manager.request('button');
    await turns();
    const same = { fileStats: { reused: 9, appended: 0, full: 0 } };
    world.latest(world.a.sourceId).finish(resultFor(inputOf(world.a), orders), same);
    world.latest(world.b.sourceId).finish(resultFor(inputOf(world.b), insights), same);
    await world.manager.settled();
    expect(statSync(fileOf(world.a.sourceId)).mtimeMs).toBe(mtime);
    expect(world.log.lines().filter((l) => l.event === 'read-cache-written')).toHaveLength(written);
  });

  it('keeps reading when a write fails, with one line of name, code and kind', async () => {
    const failing: WriteOps = {
      ...nodeWriteOps,
      open: async () => {
        throw Object.assign(new Error('SAMPLE-RECORD-TEXT-7f3a /secret/path'), { code: 'EACCES' });
      },
    };
    const world = realWorld(failing);
    await finishBoth(world);
    await world.manager.settled();
    expect(world.manager.get().intents.length).toBeGreaterThan(0);
    const lines = world.log.lines().filter((l) => l.event === 'read-cache-write-failed');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ name: 'Error', code: 'EACCES', kind: 'error' });
    expect(world.log.text()).not.toContain('SAMPLE-RECORD-TEXT-7f3a');
    expect(world.log.text()).not.toContain('/secret/path');
  });

  it('leaves no file when the cache is cleared during a write (SC-6)', async () => {
    const gate = deferred();
    const gated: WriteOps = {
      ...nodeWriteOps,
      open: async (path, flags, mode) => {
        await gate.promise;
        return nodeWriteOps.open(path, flags, mode);
      },
    };
    const world = realWorld(gated);
    await finishBoth(world);
    await turns();
    const clearing = world.manager.clearCache();
    gate.resolve();
    expect(await clearing).toBe('started');
    await turns();
    expect(readdirSync(cacheDir)).toEqual([]);
    expect(world.manager.get().intents).toEqual([]);
    expect(world.starts.at(-1)?.ids).toEqual([world.a.sourceId, world.b.sourceId]);
    world.manager.close();
  });

  it('leaves no file of a source removed during its write; other files stay (SC-6)', async () => {
    const gate = deferred();
    const world = realWorld();
    const gatedA: WriteOps = {
      ...nodeWriteOps,
      open: async (path, flags, mode) => {
        if (path.includes(readCacheFileName(world.a.sourceId))) await gate.promise;
        return nodeWriteOps.open(path, flags, mode);
      },
    };
    const store = storeWith(gatedA);
    const gatedWorld = managerWorld({ mode: 'real', regs: [world.a, world.b], readCache: store });
    gatedWorld.manager.request('startup');
    await turns();
    const stats = { fileStats: { reused: 0, appended: 0, full: 1 } };
    gatedWorld.latest(world.a.sourceId).finish(resultFor(inputOf(world.a), orders), stats);
    gatedWorld.latest(world.b.sourceId).finish(resultFor(inputOf(world.b), insights), stats);
    await gatedWorld.manager.idle();
    await turns();
    gatedWorld.setRegs([world.b]);
    gatedWorld.manager.sourceRemoved(world.a.sourceId);
    gatedWorld.setRegs([world.a, world.b]); // the same id is added again at once
    gate.resolve();
    // The read the removal asked for (B only, A was removed): nothing changed, no write of its own.
    const same = { fileStats: { reused: 1, appended: 0, full: 0 } };
    await turns();
    gatedWorld.latest(world.b.sourceId).finish(resultFor(inputOf(world.b), insights), same);
    await gatedWorld.manager.settled();
    expect(existsSync(fileOf(world.a.sourceId))).toBe(false);
    expect(existsSync(fileOf(world.b.sourceId))).toBe(true);
    gatedWorld.manager.close();
  });

  it('writes no cache over the size limit and deletes the older file', async () => {
    const world = realWorld(undefined, { maxCacheBytes: 100 });
    await world.store.write(world.a.sourceId, '{"old":true}', () => true);
    await finishBoth(world);
    await world.manager.settled();
    expect(existsSync(fileOf(world.a.sourceId))).toBe(false);
    expect(
      world.log
        .lines()
        .filter((l) => l.event === 'read-cache-discarded' && l.reason === 'cache-too-large'),
    ).toHaveLength(2);
  });

  it('touches no read-cache folder in sample mode', async () => {
    const store = storeWith();
    const world = managerWorld({ mode: 'demo', readCache: store });
    await world.manager.loadCache();
    world.manager.request('startup');
    await turns();
    await world.manager.idle();
    await world.manager.settled();
    expect(existsSync(cacheDir)).toBe(false);
  });

  it('cleans temporary and orphan files at start and drops an invalid cache', async () => {
    const world = realWorld();
    await world.store.write('local-0000000000ff', '{"orphan":true}', () => true);
    await world.store.write(world.a.sourceId, '{not json', () => true);
    const temp = join(cacheDir, `${readCacheFileName(world.b.sourceId)}.tmp-1-ab`);
    appendFileSync(temp, 'half');
    await world.manager.loadCache();
    expect(readdirSync(cacheDir)).toEqual([]);
    const reasons = world.log
      .lines()
      .filter((l) => l.event === 'read-cache-discarded')
      .map((l) => l.reason)
      .sort();
    expect(reasons).toEqual(['invalid', 'orphan', 'temp']);
    expect(world.manager.get().staleSources).toEqual([]);
  });

  it('skips only the source whose cache file cannot be handled; the others still load (review Minor 3)', async () => {
    const a = local(1, tmp.base);
    // A's file is invalid and cannot be deleted, so loading it throws; B's file is good.
    const stuck: WriteOps = {
      ...nodeWriteOps,
      unlink: async (path) => {
        if (path.endsWith(readCacheFileName(a.sourceId))) {
          throw Object.assign(new Error('SAMPLE-RECORD-TEXT-7f3a /secret/path'), {
            code: 'EACCES',
          });
        }
        return nodeWriteOps.unlink(path);
      },
    };
    const world = realWorld(stuck);
    await world.store.write(world.a.sourceId, '{not json', () => true);
    const cached = encodeCache({
      sourceId: world.b.sourceId,
      location: world.b.location,
      realPath: realpathSync(world.b.location),
      savedAt: '2026-11-13T09:00:00.000Z',
      lastGood: { at: '2026-11-13T08:59:00.000Z', result: resultFor(inputOf(world.b), insights) },
      cursors: new Map(),
      git: undefined,
    });
    await world.store.write(world.b.sourceId, cached, () => true);
    await world.manager.loadCache();
    expect(world.manager.get().staleSources).toEqual([
      { sourceId: world.b.sourceId, lastGoodAt: '2026-11-13T08:59:00.000Z', cause: 'cached' },
    ]);
    const discarded = world.log.lines().filter((l) => l.event === 'read-cache-discarded');
    expect(discarded.map((l) => [l.sourceId, l.reason])).toEqual([
      [world.a.sourceId, 'unreadable'],
    ]);
    expect(world.log.lines().some((l) => l.event === 'read-cache-loaded' && l.sources === 1)).toBe(
      true,
    );
    expect(world.log.text()).not.toContain('SAMPLE-RECORD-TEXT-7f3a');
    expect(world.log.text()).not.toContain('/secret/path');
    world.manager.close();
  });
});

describe('U31 restart with the read cache (R7)', () => {
  it('reads on from the cache after a restart and picks up a file changed while off', async () => {
    const root = buildWorkspace(realpathSync(tmp.base), 'ws', [
      {
        slug: 'a',
        dirName: '261001-a',
        audit: { 'clone-a': auditFile([{ event: 'STAGE_STARTED' }]) },
      },
    ]);
    const log = memoryLogger();
    const settings = await openAppSettings({ dataDir: tmp.dataDir, logger: log.logger });
    await settings.updateSettings({ dataMode: 'real' });
    await settings.addSource({ ...local(1, root), location: root });
    const start = () =>
      new RereadManager({
        settings,
        demoSources: async () => [],
        git: {
          sync: async () => {
            throw new Error('no network');
          },
          cloneDir: (id) => join(tmp.dataDir, 'repos', id),
          isUsable: async () => false,
          abort: () => undefined,
          removeClone: async () => undefined,
        },
        logger: log.logger,
        readCache: createReadCacheStore({ dataDir: tmp.dataDir, logger: log.logger }),
        readOptions: { claudeHome: join(tmp.base, 'no-claude') },
      });
    const entriesOf = (m: RereadManager) => m.get().intents.length;
    const first = start();
    await first.loadCache();
    first.request('startup');
    await first.idle();
    await first.settled();
    first.close();
    expect(existsSync(fileOf(local(1, root).sourceId))).toBe(true);
    appendFileSync(
      join(root, auditRel('261001-a', 'clone-a')),
      auditEntry({ event: 'STAGE_COMPLETED' }),
    );
    const second = start();
    await second.loadCache();
    expect(second.get().staleSources?.[0]?.cause).toBe('cached');
    expect(entriesOf(second)).toBe(1);
    second.request('startup');
    await second.idle();
    await second.settled();
    const events = second
      .get()
      .workspaces[0]!.spaces[0]!.intents[0]!.auditEntries!.map((e) => e.event);
    expect(events).toEqual(['STAGE_STARTED', 'STAGE_COMPLETED']);
    expect(second.get().staleSources).toEqual([]);
    second.close();
  });

  it('never writes into the source folder: reads, cache writes, an allowance and a clear (S1)', async () => {
    const root = buildWorkspace(realpathSync(tmp.base), 'ws', [
      {
        slug: 'a',
        dirName: '261001-a',
        audit: { 'clone-a': auditFile([{ event: 'STAGE_STARTED' }]) },
      },
    ]);
    const listing = (): string[] => {
      const out: string[] = [];
      const walk = (dir: string): void => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          const path = join(dir, entry.name);
          if (entry.isDirectory()) walk(path);
          else out.push(`${path} ${statSync(path).size} ${statSync(path).mtimeMs}`);
        }
      };
      walk(root);
      return out.sort();
    };
    const before = listing();
    const log = memoryLogger();
    const settings = await openAppSettings({ dataDir: tmp.dataDir, logger: log.logger });
    await settings.updateSettings({ dataMode: 'real' });
    const reg = { ...local(1, root), location: root };
    await settings.addSource(reg);
    const manager = new RereadManager({
      settings,
      demoSources: async () => [],
      git: {
        sync: async () => {
          throw new Error('no network');
        },
        cloneDir: (id) => join(tmp.dataDir, 'repos', id),
        isUsable: async () => false,
        abort: () => undefined,
        removeClone: async () => undefined,
      },
      logger: log.logger,
      readCache: createReadCacheStore({ dataDir: tmp.dataDir, logger: log.logger }),
      readOptions: { claudeHome: join(tmp.base, 'no-claude') },
    });
    await manager.loadCache();
    manager.request('startup');
    await manager.idle();
    await manager.settled();
    await settings.allowLargeFile({
      sourceId: reg.sourceId,
      relPath: auditRel('261001-a', 'clone-a'),
      size: 1,
      allowedAt: '2026-11-14T00:00:00.000Z',
    });
    expect(await manager.clearCache()).toBe('started');
    await manager.settled();
    manager.close();
    expect(listing()).toEqual(before);
    expect(existsSync(fileOf(reg.sourceId))).toBe(true);
  });
});
