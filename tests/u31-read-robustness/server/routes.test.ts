// U31 routes (BR314.3, BR315.5, AC7.3.5, AC7.5.3; C57; security-design.md SC-7, S6) through the
// real app with its Host / Origin hook and a real manager over hand-driven read handles: the two
// new POST routes refuse another Origin or Host (403), a body over 1 KiB (413), a non-JSON body
// (415), a path not exactly in the source's large-file list (400, also .., absolute and the same
// path in another Unicode form), an unknown source (404) and a busy read (409); an allowance is
// saved, survives a restart and reaches the next read; GET /sources and /status show largeFiles,
// reading and progress; a clear empties read-cache/.
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import {
  createReadCacheStore,
  openAppSettings,
  READ_CACHE_DIR,
  type AppSettings,
} from '../../../src/server/app-settings/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import type { SourceReadResult } from '../../../src/server/record-reader/index.ts';
import { RereadManager } from '../../../src/server/reread/manager.ts';
import { u2Routes } from '../../../src/server/u2-ingestion/routes.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';
import {
  demoResults,
  fakeHandle,
  local,
  resultFor,
  type FakeHandle,
} from './helpers/manager-world.ts';
import { manualClock } from './helpers/reader-fs.ts';

const PORT = 4791;
const HOST = `127.0.0.1:${PORT}`;
const ORIGIN = `http://${HOST}`;
const BIG = 'aidlc/spaces/default/intents/261001-a/audit/café.md';
const BIG_NFD = BIG.normalize('NFD');
let orders: SourceReadResult;
let tmp: TmpDataDir;
let settings: AppSettings;
let manager: RereadManager;
let app: FastifyInstance;
let handles: FakeHandle[][];
let time: ReturnType<typeof manualClock>;
const reg = () => local(1, tmp.base);

beforeAll(async () => {
  ({ orders } = await demoResults());
});
beforeEach(async () => {
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
  const log = memoryLogger();
  settings = await openAppSettings({ dataDir: tmp.dataDir, logger: log.logger });
  await settings.updateSettings({ dataMode: 'real' });
  await settings.addSource(reg());
  time = manualClock();
  handles = [];
  const iso = () => new Date(Date.UTC(2026, 10, 14) + time.now()).toISOString();
  manager = new RereadManager({
    settings,
    demoSources: async () => [],
    git: {
      sync: async () => {
        throw new Error('unused');
      },
      cloneDir: (id) => join(tmp.dataDir, 'repos', id),
      isUsable: async () => false,
      abort: () => undefined,
      removeClone: async () => undefined,
    },
    logger: log.logger,
    clock: time.clock,
    readCache: createReadCacheStore({ dataDir: tmp.dataDir, logger: log.logger }),
    startReads: (sources) => {
      const made = sources.map((s) => fakeHandle(s, time.now, iso));
      handles.push(made);
      return made;
    },
  });
  manager.request('startup');
  await new Promise((r) => setImmediate(r));
  handles[0]![0]!.finish(resultFor({ ...reg(), kind: 'local' }, orders), {
    largeFiles: [{ relPath: BIG, size: 70 * 1024 * 1024 }],
  });
  await manager.idle();
  await manager.settled();
  app = await createApp({
    port: PORT,
    logger: log.logger,
    routes: [
      { plugin: u2Routes, options: { manager, settings, afterResponse: (t: () => void) => t() } },
    ],
  });
});
afterEach(async () => {
  manager.close();
  await app.close();
  tmp.cleanup();
});

const post = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  app.inject({
    method: 'POST',
    url: `/api/v1${url}`,
    headers: { host: HOST, origin: ORIGIN, 'content-type': 'application/json', ...headers },
    payload: typeof body === 'string' ? body : JSON.stringify(body),
  });
const largeFilesUrl = () => `/sources/${reg().sourceId}/large-files`;

describe('U31 POST routes refuse what they must (S6)', () => {
  it('answers 403 to another Origin or Host on both routes', async () => {
    for (const url of [largeFilesUrl(), '/read-cache/clear']) {
      expect(
        (await post(url, { relPath: BIG }, { origin: 'http://evil.example' })).statusCode,
      ).toBe(403);
      expect((await post(url, { relPath: BIG }, { host: 'evil.example' })).statusCode).toBe(403);
    }
  });

  it('answers 413 to a body over 1 KiB and 415 to a body that is not JSON', async () => {
    const big = await post(largeFilesUrl(), { relPath: 'x'.repeat(2_000) });
    expect(big.statusCode).toBe(413);
    const text = await post(largeFilesUrl(), 'relPath=x', { 'content-type': 'text/plain' });
    expect(text.statusCode).toBe(415);
    const clearText = await post('/read-cache/clear', 'x', { 'content-type': 'text/plain' });
    expect(clearText.statusCode).toBe(415);
  });

  it('answers 400 to a path not exactly in the list (.., absolute, another Unicode form)', async () => {
    for (const relPath of ['aidlc/other.md', `aidlc/../${BIG}`, `/${BIG}`, BIG_NFD]) {
      const res = await post(largeFilesUrl(), { relPath });
      expect(res.statusCode, relPath).toBe(400);
    }
    expect((await post(largeFilesUrl(), { relPath: '' })).statusCode).toBe(400);
    expect(settings.listLargeFiles()).toEqual([]);
  });

  it('answers 404 to an unknown source and 409 outside real mode', async () => {
    expect(
      (await post('/sources/local-0000000000aa/large-files', { relPath: BIG })).statusCode,
    ).toBe(404);
    expect((await post('/sources/not-an-id/large-files', { relPath: BIG })).statusCode).toBe(404);
    await settings.updateSettings({ dataMode: 'demo' });
    expect((await post(largeFilesUrl(), { relPath: BIG })).statusCode).toBe(409);
  });

  it('sample mode clear -> 409, no read-cache folder (review Minor 1)', async () => {
    await settings.updateSettings({ dataMode: 'demo' });
    await manager.idle();
    await manager.settled();
    const cacheDir = join(tmp.dataDir, READ_CACHE_DIR);
    // The real-mode read in beforeEach made the folder; take it away to see none is made again.
    rmSync(cacheDir, { recursive: true, force: true });
    const res = await post('/read-cache/clear', {});
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ error: { code: 'CONFLICT' } });
    await manager.idle();
    await manager.settled();
    expect(existsSync(cacheDir)).toBe(false);
  });

  it('answers 409 to a clear while a read is in its on-time window, 202 after', async () => {
    manager.request('button');
    expect((await post('/read-cache/clear', {})).statusCode).toBe(409);
    await new Promise((r) => setImmediate(r));
    handles.at(-1)![0]!.finish(resultFor({ ...reg(), kind: 'local' }, orders));
    await manager.idle();
    const res = await post('/read-cache/clear', {});
    expect(res.statusCode).toBe(202);
    expect(res.json()).toMatchObject({ data: { accepted: true } });
  });
});

describe('U31 routes do their work (BR314.3, BR315.5)', () => {
  it('saves an allowance that survives a restart and reaches the next read', async () => {
    const res = await post(largeFilesUrl(), { relPath: BIG });
    expect(res.statusCode).toBe(202);
    expect(settings.listLargeFiles()).toEqual([
      expect.objectContaining({ sourceId: reg().sourceId, relPath: BIG, size: 70 * 1024 * 1024 }),
    ]);
    const reopened = await openAppSettings({ dataDir: tmp.dataDir, logger: memoryLogger().logger });
    expect(reopened.listLargeFiles().map((a) => a.relPath)).toEqual([BIG]);
    expect(manager.isReading()).toBe(true);
    await new Promise((r) => setImmediate(r));
    const read = handles.at(-1)!;
    expect(read.map((h) => h.source.sourceId)).toEqual([reg().sourceId]);
  });

  it('shows largeFiles and reading in GET /sources and progress in GET /status', async () => {
    const sources = await app.inject({
      method: 'GET',
      url: '/api/v1/sources',
      headers: { host: HOST },
    });
    expect(sources.json().data[0]).toMatchObject({
      largeFiles: [{ relPath: BIG, size: 70 * 1024 * 1024 }],
    });
    const idle = await app.inject({
      method: 'GET',
      url: '/api/v1/status',
      headers: { host: HOST },
    });
    expect(idle.json().data).not.toHaveProperty('progress');
    manager.request('button');
    await new Promise((r) => setImmediate(r));
    handles.at(-1)![0]!.setProgress({ filesSeen: 2, filesDone: 1, bytesSeen: 20, bytesDone: 10 });
    time.advance(9_000);
    handles.at(-1)![0]!.tick();
    time.advance(1_000);
    await manager.idle();
    const status = await app.inject({
      method: 'GET',
      url: '/api/v1/status',
      headers: { host: HOST },
    });
    expect(status.json().data.progress).toEqual([
      {
        sourceId: reg().sourceId,
        phase: 'continuing',
        filesSeen: 2,
        filesDone: 1,
        bytesSeen: 20,
        bytesDone: 10,
      },
    ]);
    const reading = await app.inject({
      method: 'GET',
      url: '/api/v1/sources',
      headers: { host: HOST },
    });
    expect(reading.json().data[0].status).toBe('reading');
    expect(reading.json().meta.staleSources).toEqual([
      expect.objectContaining({ sourceId: reg().sourceId, cause: 'reading' }),
    ]);
  });

  it('empties read-cache/ on a clear and reads every source from the start', async () => {
    expect(readdirSync(join(tmp.dataDir, READ_CACHE_DIR))).toHaveLength(1);
    const res = await post('/read-cache/clear', {});
    expect(res.statusCode).toBe(202);
    expect(readdirSync(join(tmp.dataDir, READ_CACHE_DIR))).toEqual([]);
    expect(manager.get().intents).toEqual([]);
    expect(manager.isReading()).toBe(true);
  });
});
