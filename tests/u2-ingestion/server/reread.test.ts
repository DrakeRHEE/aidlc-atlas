// Re-read manager (BR8.4, BR10.5, BR11.1-BR11.3, NFR1.14, NFR6.10, NFR6.13, NFR6.14, NFR6.16).
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openAppSettings, type AppSettings } from '../../../src/server/app-settings/index.ts';
import {
  readSources,
  type ReadOptions,
  type SourceInput,
} from '../../../src/server/record-reader/index.ts';
import { RereadManager, type RereadDeps } from '../../../src/server/reread/manager.ts';
import type { SyncResult } from '../../../src/server/source-registry/git/sync.ts';
import { DEMO_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../fixtures/tmp-data-dir.ts';
import { buildWorkspace } from '../fixtures/workspace-builder.ts';

let tmp: TmpDataDir;
let settings: AppSettings;
let log: MemoryLog;
const managers: RereadManager[] = [];

const demo: SourceInput[] = ['insights', 'orders', 'sandbox'].map((n) => ({
  sourceId: `demo:${n}`,
  kind: 'demo-fixture',
  location: join(DEMO_ROOT, n),
}));

beforeEach(async () => {
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
  log = memoryLogger();
  settings = await openAppSettings({ dataDir: tmp.dataDir, logger: log.logger });
});
afterEach(() => {
  for (const m of managers.splice(0)) m.close();
  tmp.cleanup();
});

function deferred() {
  let release!: () => void;
  const promise = new Promise<void>((r) => {
    release = r;
  });
  return { promise, release };
}

const noGit: RereadDeps['git'] = {
  sync: async () => {
    throw new Error('network must not be used');
  },
  cloneDir: (id) => join(tmp.dataDir, 'repos', id),
  isUsable: async (id) => existsSync(join(tmp.dataDir, 'repos', id)),
  abort: () => undefined,
  removeClone: async (id) =>
    rmSync(join(tmp.dataDir, 'repos', id), { recursive: true, force: true }),
};

function manager(extra: Partial<RereadDeps> = {}) {
  const m = new RereadManager({
    settings,
    demoSources: async () => demo,
    git: noGit,
    logger: log.logger,
    readOptions: { claudeHome: join(tmp.base, 'none') },
    ...extra,
  });
  managers.push(m);
  return m;
}

/** A read that waits for `gate` (or a stop signal) before reading for real. */
function gatedRead(gate: Promise<void>, calls: string[] = []) {
  return async (sources: readonly SourceInput[], options: ReadOptions) => {
    calls.push(sources.map((s) => s.sourceId).join(','));
    await Promise.race([
      gate,
      new Promise<void>((r) =>
        options.signal?.addEventListener('abort', () => r(), { once: true }),
      ),
    ]);
    return readSources(sources, options);
  };
}

async function addLocal(name: string) {
  const root = buildWorkspace(tmp.base, name, [
    { slug: `${name}-intent`, dirName: `261001-${name}` },
  ]);
  const id = `local-${String(managers.length + name.length).padStart(12, '0')}`;
  await settings.addSource({
    sourceId: id,
    kind: 'local',
    location: root,
    tokenEnvVar: null,
    registeredAt: new Date().toISOString(),
  });
  return { id, root };
}

describe('re-read manager', () => {
  it('answers a button press during a read with busy (BR11.2, AC1.3.3)', async () => {
    const gate = deferred();
    const m = manager({ read: gatedRead(gate.promise) });
    expect(m.request('button')).toBe('started');
    expect(m.request('button')).toBe('busy');
    expect(m.status().state).toBe('reading');
    gate.release();
    await m.idle();
    expect(m.status().state).toBe('idle');
  });

  it('skips an automatic read while one is running', async () => {
    const gate = deferred();
    const calls: string[] = [];
    const m = manager({ read: gatedRead(gate.promise, calls) });
    m.request('startup');
    expect(m.request('auto')).toBe('skipped');
    gate.release();
    await m.idle();
    expect(calls).toHaveLength(1);
  });

  it('runs once more after source changes, however many arrive', async () => {
    const gate = deferred();
    const calls: string[] = [];
    const m = manager({ read: gatedRead(gate.promise, calls) });
    m.request('startup');
    expect([
      m.request('sources-change'),
      m.request('sources-change'),
      m.request('sources-change'),
    ]).toEqual(['queued', 'queued', 'queued']);
    gate.release();
    await m.idle();
    expect(calls).toHaveLength(2);
  });

  it('discards the running read on a mode change and shows the new mode within 3 s (NFR1.14)', async () => {
    const { id } = await addLocal('real-ws');
    // The first (demo) read never finishes on its own; only the stop signal ends it.
    const never = new Promise<void>(() => undefined);
    const blocked = gatedRead(never);
    let reads = 0;
    const m = manager({
      read: (sources, options) =>
        reads++ === 0 ? blocked(sources, options) : readSources(sources, options),
    });
    m.request('startup');
    const started = performance.now();
    const before = settings.getSettings();
    const after = await settings.updateSettings({ dataMode: 'real' });
    m.settingsChanged(before, after);
    await m.idle();
    expect(performance.now() - started).toBeLessThan(3_000);
    expect(m.get().dataMode).toBe('real');
    expect(m.get().sources.map((s) => s.sourceId)).toEqual([id]);
    const rereads = log.lines().filter((l) => l.event === 'reread');
    expect(rereads[0]).toMatchObject({ trigger: 'startup', discarded: true });
    expect(rereads[1]).toMatchObject({ trigger: 'mode-change', mode: 'real' });
  });

  it('keeps the previous snapshot when a read throws (NFR6.13)', async () => {
    let fail = false;
    const m = manager({
      read: async (sources, options) => {
        if (fail) throw new Error('disk exploded (simulated)');
        return readSources(sources, options);
      },
    });
    m.request('startup');
    await m.idle();
    const first = m.get().snapshotId;
    fail = true;
    m.request('button');
    await m.idle();
    expect(m.get().snapshotId).toBe(first);
    expect(m.status()).toMatchObject({ state: 'failed', lastFailureAt: expect.any(String) });
    expect(log.lines().some((l) => l.msg === 're-read failed')).toBe(true);
  });

  it('treats all sources failing as a failure: same mode keeps, other mode empties (NFR6.14, BR10.5)', async () => {
    const { root } = await addLocal('gone');
    const m = manager();
    m.request('startup');
    await m.idle();
    expect(m.get().dataMode).toBe('demo');
    rmSync(root, { recursive: true });
    const before = settings.getSettings();
    m.settingsChanged(before, await settings.updateSettings({ dataMode: 'real' }));
    await m.idle();
    expect(m.status().state).toBe('failed');
    expect(m.get()).toMatchObject({ dataMode: 'real', intents: [], workspaceCount: 0 });
    expect(m.get().failedSources).toEqual([expect.objectContaining({ reason: 'folder-missing' })]);
    const empty = m.get();
    m.request('button');
    await m.idle();
    // U31 (BR311.7): the same mode rebuilds the snapshot from the same table - a new id over the
    // same (here empty) data and the same failed source - instead of keeping the old object.
    expect(m.get()).toMatchObject({
      dataMode: empty.dataMode,
      intents: empty.intents,
      failedSources: empty.failedSources,
    });
  });

  it('drops a source removed during a sync and deletes its clone afterwards (BR8.4)', async () => {
    const gitId = 'git-00000000beef';
    const cloneDir = join(tmp.dataDir, 'repos', gitId);
    buildWorkspace(join(tmp.dataDir, 'repos'), gitId, [
      { slug: 'cloned', dirName: '261001-cloned' },
    ]);
    await settings.addSource({
      sourceId: gitId,
      kind: 'git-hosting',
      location: 'https://git.example.com/demo/r',
      tokenEnvVar: null,
      registeredAt: '2026-01-01T00:00:00Z',
    });
    await addLocal('kept');
    await settings.updateSettings({ dataMode: 'real' });
    const syncGate = deferred();
    const m = manager({
      git: {
        ...noGit,
        sync: async (source) => {
          await syncGate.promise;
          return {
            sourceId: source.sourceId,
            result: 'fetch',
            bytes: 0,
            durationMs: 1,
            usable: true,
          } satisfies SyncResult;
        },
      },
    });
    m.request('button');
    await settings.removeSource(gitId);
    m.sourceRemoved(gitId);
    syncGate.release();
    await m.idle();
    expect(m.get().sources.map((s) => s.sourceId)).not.toContain(gitId);
    expect(m.get().intents.map((i) => i.label)).toEqual(['kept-intent']);
    expect(existsSync(cloneDir)).toBe(false);
  });

  it('uses no network at start-up even with a Git hosting source (NFR6.10, BR11.1)', async () => {
    await settings.addSource({
      sourceId: 'git-00000000cafe',
      kind: 'git-hosting',
      location: 'https://git.example.com/demo/x',
      tokenEnvVar: null,
      registeredAt: '2026-01-01T00:00:00Z',
    });
    await addLocal('local-one');
    await settings.updateSettings({ dataMode: 'real' });
    let syncs = 0;
    const m = manager({
      git: {
        ...noGit,
        sync: async (s) => {
          syncs += 1;
          return {
            sourceId: s.sourceId,
            result: 'failed',
            reason: 'timeout',
            message: 'x',
            bytes: 0,
            durationMs: 1,
            usable: false,
          };
        },
      },
    });
    m.request('startup');
    await m.idle();
    expect(syncs).toBe(0);
    expect(m.sourceState('git-00000000cafe').status).toBe('not-read-yet');
    expect(m.status().state).toBe('idle');
    m.request('post-startup');
    await m.idle();
    expect(syncs).toBe(1);
    expect(m.sourceState('git-00000000cafe')).toMatchObject({
      status: 'failed',
      failureReason: 'timeout',
    });
  });

  it('shows a change to non-audit files on the next read (AC1.3.1)', async () => {
    await addLocal('grows');
    await settings.updateSettings({ dataMode: 'real' });
    const m = manager();
    m.request('startup');
    await m.idle();
    expect(m.get().intents.map((i) => i.label)).toEqual(['grows-intent']);
    // No audit file moves: only intents.json and a new intent folder change.
    buildWorkspace(tmp.base, 'grows', [
      { slug: 'grows-intent', dirName: '261001-grows' },
      { slug: 'grows-second', dirName: '261002-grows-second' },
    ]);
    m.request('button');
    await m.idle();
    expect(
      m
        .get()
        .intents.map((i) => i.label)
        .sort(),
    ).toEqual(['grows-intent', 'grows-second']);
  });

  it('logs one reread line per read with files, sources and no paths (NFR6.16)', async () => {
    const m = manager();
    m.request('startup');
    await m.idle();
    m.request('button');
    await m.idle();
    const lines = log.lines().filter((l) => l.event === 'reread');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({
      level: 30,
      trigger: 'startup',
      mode: 'demo',
      durationMs: expect.any(Number),
      unreadable: 0,
      sources: expect.arrayContaining([{ sourceId: 'demo:orders', status: 'ok', role: 'primary' }]),
    });
    expect((lines[1]?.files as { full: number; reused: number }).full).toBe(0);
    expect((lines[1]?.files as { reused: number }).reused).toBeGreaterThan(0);
    expect(JSON.stringify(lines)).not.toContain(DEMO_ROOT);
  });
});
