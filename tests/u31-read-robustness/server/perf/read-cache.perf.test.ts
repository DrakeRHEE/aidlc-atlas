// U31 read cache timings (NFR1.315, NFR1.316; performance-design.md sections 1 and 5) with the
// real clock in the perf group (one file at a time): loading the caches of the 10-source synthetic
// world (the U2 first-read world, 20,000 entries) gives the first snapshot (stale, cached) within
// 2 s; parsing and checking a 64 MiB cache text, and making one, take at most 1 s each. Each is
// the median of five runs after one warm-up; CI gets the design's 2x allowance. The 64 MiB text
// lives in memory only - no file of that size is written. The limits are never raised.
import { mkdirSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createReadCacheStore,
  openAppSettings,
  type AppSettings,
} from '../../../../src/server/app-settings/index.ts';
import type {
  AuditCursor,
  AuditEntry,
  SourceReadResult,
} from '../../../../src/server/record-reader/index.ts';
import {
  decodeCache,
  encodeCache,
  MAX_CACHE_BYTES,
  type CacheContent,
} from '../../../../src/server/reread/cache-codec.ts';
import { RereadManager } from '../../../../src/server/reread/manager.ts';
import { memoryLogger } from '../../../u1-walking-skeleton/server/helpers/log.ts';
import { synthWorkspaces } from '../../../u2-ingestion/fixtures/synth.ts';
import { makeTmpDir, removeDir } from '../../../u2-ingestion/fixtures/workspace-builder.ts';
import { demoResults } from '../helpers/manager-world.ts';

const ALLOW = process.env.CI ? 2 : 1;
let tmp: string;
let dataDir: string;
let settings: AppSettings;

/** The median of five runs after one warm-up (ms). */
async function median(run: () => Promise<unknown> | unknown): Promise<number> {
  await run();
  const times: number[] = [];
  for (let i = 0; i < 5; i += 1) {
    const started = performance.now();
    await run();
    times.push(performance.now() - started);
  }
  return times.sort((a, b) => a - b)[2]!;
}

function manager(): RereadManager {
  const log = memoryLogger('warn');
  return new RereadManager({
    settings,
    demoSources: async () => [],
    git: {
      sync: async () => {
        throw new Error('no network');
      },
      cloneDir: (id) => join(dataDir, 'repos', id),
      isUsable: async () => false,
      abort: () => undefined,
      removeClone: async () => undefined,
    },
    logger: log.logger,
    readCache: createReadCacheStore({ dataDir, logger: log.logger }),
    readOptions: { claudeHome: join(tmp, 'none') },
  });
}

beforeAll(async () => {
  tmp = realpathSync(makeTmpDir());
  dataDir = join(tmp, 'app-data');
  mkdirSync(dataDir, { mode: 0o700 });
  settings = await openAppSettings({ dataDir, logger: memoryLogger('warn').logger });
  await settings.updateSettings({ dataMode: 'real' });
  const workspaces = synthWorkspaces(tmp);
  for (const [i, w] of workspaces.entries()) {
    await settings.addSource({
      sourceId: `local-${String(i).padStart(12, '0')}`,
      kind: 'local',
      location: w.root,
      tokenEnvVar: null,
      registeredAt: `2026-11-01T00:00:${String(i).padStart(2, '0')}.000Z`,
    });
  }
  // One full read writes the ten cache files the start-up timings load.
  const first = manager();
  first.request('startup');
  await first.idle();
  await first.settled();
  first.close();
}, 300_000);
afterAll(() => removeDir(tmp), 60_000);

/** A made-up cache of about 64 MiB: one source, many audit entries in its cursor and result. */
async function bigContent(): Promise<CacheContent> {
  const { orders } = await demoResults();
  if (orders.status !== 'ok' || orders.resultKind === 'plugin-folder')
    throw new Error('no workspace');
  const entry = (n: number): AuditEntry => ({
    recordId: `demo:orders:aidlc/spaces/default/intents/261015-x/audit/c.md#${n}`,
    cloneId: 'c',
    stage: 'requirements-analysis',
    timestamp: '2026-10-01T00:00:00.000Z',
    event: 'DECISION_RECORDED',
    fields: { Decision: `Decision ${n}`, Options: 'A,B,C', Timestamp: '2026-10-01T00:00:00Z' },
    line: n * 8,
  });
  const make = (count: number): CacheContent => {
    const entries = Array.from({ length: count }, (_, n) => entry(n + 1));
    const cursor: AuditCursor = {
      kind: 'audit',
      size: count * 300,
      mtimeMs: 1,
      ino: '42',
      readOffset: count * 300,
      tailDigest: 'a'.repeat(64),
      tailLength: 16_384,
      entryCount: count,
      lineAtOffset: count * 8 + 1,
      lastStage: 'requirements-analysis',
      entries,
      issues: [],
    };
    const [space] = orders.workspace.spaces;
    const intent = { ...space!.intents[0]!, auditEntries: entries };
    const result: SourceReadResult = {
      ...orders,
      workspace: { ...orders.workspace, spaces: [{ ...space!, intents: [intent] }] },
    };
    return {
      sourceId: 'demo:orders',
      location: '/x',
      realPath: '/x',
      savedAt: '2026-11-14T00:00:00.000Z',
      lastGood: { at: '2026-11-14T00:00:00.000Z', result },
      cursors: new Map([['demo:orders:aidlc/spaces/default/intents/261015-x/audit/c.md', cursor]]),
      git: undefined,
    };
  };
  const probe = encodeCache(make(1_000)).length;
  const count = Math.floor(((MAX_CACHE_BYTES * 0.98) / probe) * 1_000);
  return make(count);
}

describe('U31 read cache timings (NFR1.315, NFR1.316)', () => {
  it('gives the first snapshot from the caches of the 10-source world within 2 s', async () => {
    const ms = await median(async () => {
      const m = manager();
      await m.loadCache();
      expect(m.get().staleSources?.every((s) => s.cause === 'cached')).toBe(true);
      expect(m.get().staleSources).toHaveLength(10);
      m.close();
    });
    console.info(`U31 perf: cache start ${Math.round(ms)} ms`);
    expect(ms).toBeLessThan(2_000 * ALLOW);
  }, 120_000);

  it('parses and checks a 64 MiB cache within 1 s, and makes one within 1 s', async () => {
    const content = await bigContent();
    const text = encodeCache(content);
    expect(text.length).toBeGreaterThan(60 * 1024 * 1024);
    expect(text.length).toBeLessThanOrEqual(MAX_CACHE_BYTES);
    const expected = { sourceId: 'demo:orders', location: '/x', realPath: '/x' };
    expect(decodeCache(text, expected).ok).toBe(true);
    const parse = await median(() => decodeCache(text, expected));
    const stringify = await median(() => encodeCache(content));
    // The measured medians, for the code summary.
    console.info(
      `U31 perf: parse+check ${Math.round(parse)} ms, stringify ${Math.round(stringify)} ms`,
    );
    expect(parse).toBeLessThan(1_000 * ALLOW);
    expect(stringify).toBeLessThan(1_000 * ALLOW);
  }, 300_000);
});
