// U2 API routes (C1, C3, BR7.1, BR8.1-BR8.4, BR11.2, NFR1.15, NFR2.9, NFR2.11, NFR6.18).
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openAppSettings, type AppSettings } from '../../../src/server/app-settings/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import {
  readSources,
  type ReadOptions,
  type SourceInput,
} from '../../../src/server/record-reader/index.ts';
import { RereadManager } from '../../../src/server/reread/manager.ts';
import { u1Routes } from '../../../src/server/u1-walking-skeleton/routes.ts';
import { u2Routes } from '../../../src/server/u2-ingestion/routes.ts';
import { createU3 } from '../../../src/server/u3-hierarchy-people/register.ts';
import { APP_ROOT, DEMO_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  makeTestToken,
  makeTmpDataDir,
  TEST_TOKEN_VAR,
  type TmpDataDir,
} from '../fixtures/tmp-data-dir.ts';
import { buildWorkspace } from '../fixtures/workspace-builder.ts';

const HOST = '127.0.0.1:4780';
const ORIGIN = `http://${HOST}`;
let tmp: TmpDataDir;
let settings: AppSettings;
let manager: RereadManager;
let deferredTasks: Array<() => void>;
const token = makeTestToken();

const demo: SourceInput[] = ['orders'].map((n) => ({
  sourceId: `demo:${n}`,
  kind: 'demo-fixture',
  location: join(DEMO_ROOT, n),
}));

async function setup(
  read?: (
    s: readonly SourceInput[],
    o: ReadOptions,
  ) => Promise<Awaited<ReturnType<typeof readSources>>>,
) {
  const log = memoryLogger();
  settings = await openAppSettings({
    dataDir: tmp.dataDir,
    logger: log.logger,
    env: { [TEST_TOKEN_VAR]: token },
  });
  manager = new RereadManager({
    settings,
    demoSources: async () => demo,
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
    readOptions: { claudeHome: join(tmp.base, 'none') },
    ...(read ? { read } : {}),
  });
  manager.request('startup');
  await manager.idle();
  deferredTasks = [];
  const app = await createApp({
    port: 4780,
    logger: log.logger,
    routes: [
      { plugin: u1Routes, options: { store: manager, appVersion: '0.1.0', serveStatus: false } },
      {
        plugin: u2Routes,
        options: { manager, settings, afterResponse: (t: () => void) => deferredTasks.push(t) },
      },
      // U3 took the C2 hierarchy routes over from U1 (BR24.1).
      createU3({ store: manager, settings, appRoot: APP_ROOT, logger: log.logger }).routes,
    ],
  });
  return { app, log };
}

const send = (
  app: Awaited<ReturnType<typeof setup>>['app'],
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  url: string,
  payload?: object,
  origin: string | null = ORIGIN,
) =>
  app.inject({
    method,
    url,
    headers: { host: HOST, ...(origin ? { origin } : {}) },
    ...(payload ? { payload } : {}),
  });

beforeEach(() => {
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
});
afterEach(() => {
  manager?.close();
  tmp.cleanup();
});

describe('U2 API routes', () => {
  it('reports the real read status with the snapshot in meta (C1, NFR6.18)', async () => {
    const { app } = await setup();
    const res = await send(app, 'GET', '/api/v1/status');
    expect(res.statusCode).toBe(200);
    const body = res.json() as { data: Record<string, unknown>; meta: Record<string, unknown> };
    expect(body.data).toEqual({
      state: 'idle',
      lastStartedAt: expect.any(String),
      lastSuccessAt: expect.any(String),
      lastFailureAt: null,
      autoIntervalMinutes: 5,
      unreadableLines: 0,
      settingsDataMode: 'demo',
    });
    expect(body.meta).toMatchObject({
      dataMode: 'demo',
      snapshotId: manager.get().snapshotId,
      partial: false,
    });
  });

  it('starts a reload with 202 and refuses a second with 409 READ_IN_PROGRESS (AC1.3.3)', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    let reads = 0;
    const { app } = await setup(async (s, o) => {
      if (reads++ > 0) await gate;
      return readSources(s, o);
    });
    expect((await send(app, 'POST', '/api/v1/reload')).statusCode).toBe(202);
    const busy = await send(app, 'POST', '/api/v1/reload');
    expect(busy.statusCode).toBe(409);
    expect(busy.json()).toMatchObject({ error: { code: 'READ_IN_PROGRESS' } });
    release();
    await manager.idle();
  });

  it('registers sources: 201 new, 200 repeated, 400 with field reasons (BR8.1-BR8.3)', async () => {
    const { app } = await setup();
    const root = buildWorkspace(tmp.base, 'ws', [{ slug: 'one', dirName: '261001-one' }]);
    const created = await send(app, 'POST', '/api/v1/sources', { kind: 'local', location: root });
    expect(created.statusCode).toBe(201);
    expect(created.json()).toMatchObject({
      data: { kind: 'local', status: 'not-read-yet', role: null, tokenEnvVar: null },
    });
    expect(deferredTasks).toHaveLength(1);
    expect(
      (await send(app, 'POST', '/api/v1/sources', { kind: 'local', location: root })).statusCode,
    ).toBe(200);
    const bad = await send(app, 'POST', '/api/v1/sources', {
      kind: 'git-hosting',
      location: 'http://git.example.com/a/b',
    });
    expect(bad.statusCode).toBe(400);
    expect(bad.json()).toMatchObject({
      error: {
        code: 'INVALID_INPUT',
        details: { reason: 'invalid-url', fields: [{ field: 'location', reason: 'invalid-url' }] },
      },
    });
    const listed = (await send(app, 'GET', '/api/v1/sources')).json() as { data: unknown[] };
    expect(listed.data).toHaveLength(1);
  });

  it('answers 404 for an unknown source and 204 for a removal', async () => {
    const { app } = await setup();
    expect((await send(app, 'DELETE', '/api/v1/sources/local-000000000000')).statusCode).toBe(404);
    expect((await send(app, 'DELETE', '/api/v1/sources/..%2Fetc')).statusCode).toBe(404);
    const root = buildWorkspace(tmp.base, 'ws', [{ slug: 'one', dirName: '261001-one' }]);
    const id = (
      (await send(app, 'POST', '/api/v1/sources', { kind: 'local', location: root })).json() as {
        data: { sourceId: string };
      }
    ).data.sourceId;
    expect((await send(app, 'DELETE', `/api/v1/sources/${id}`)).statusCode).toBe(204);
    expect(settings.listSources()).toEqual([]);
  });

  it('validates settings with 400 and saves valid ones within 200 ms (BR7.1, NFR1.15)', async () => {
    const { app } = await setup();
    const bad = await send(app, 'PUT', '/api/v1/settings', { autoIntervalMinutes: 0 });
    expect(bad.statusCode).toBe(400);
    expect(
      (bad.json() as { error: { details: { fields: unknown[] } } }).error.details.fields.length,
    ).toBeGreaterThan(0);
    expect(settings.getSettings().autoIntervalMinutes).toBe(5);
    await send(app, 'PUT', '/api/v1/settings', { theme: 'light' }); // warm up
    const started = performance.now();
    const ok = await send(app, 'PUT', '/api/v1/settings', {
      language: 'en',
      autoIntervalMinutes: 15,
      unknown: 1,
    });
    const elapsed = performance.now() - started;
    expect(ok.statusCode).toBe(200);
    expect(ok.json()).toMatchObject({
      data: {
        language: 'en',
        autoIntervalMinutes: 15,
        theme: 'light',
        dataMode: 'demo',
        recoveredSections: [],
      },
    });
    expect(elapsed).toBeLessThan(200);
  });

  it('refuses state changes from another origin or without one (NFR2.11)', async () => {
    const { app } = await setup();
    const routes: Array<['POST' | 'PUT' | 'DELETE', string, object | undefined]> = [
      ['POST', '/api/v1/sources', { kind: 'local', location: '/x' }],
      ['DELETE', '/api/v1/sources/local-000000000001', undefined],
      ['PUT', '/api/v1/settings', { language: 'en' }],
      ['POST', '/api/v1/reload', undefined],
    ];
    for (const [method, url, payload] of routes) {
      for (const origin of ['http://evil.example.com', null]) {
        const res = await send(app, method, url, payload, origin);
        expect(res.statusCode, `${method} ${url} ${origin}`).toBe(403);
      }
    }
    expect(settings.getSettings().language).toBe('ko');
  });

  it('returns token variable names, never token values (NFR2.9)', async () => {
    const { app } = await setup();
    const created = await send(app, 'POST', '/api/v1/sources', {
      kind: 'git-hosting',
      location: 'https://git.example.com/demo/records',
      tokenEnvVar: TEST_TOKEN_VAR,
    });
    expect(created.statusCode).toBe(201);
    const bodies = [
      created.body,
      (await send(app, 'GET', '/api/v1/sources')).body,
      (await send(app, 'GET', '/api/v1/settings')).body,
    ];
    for (const body of bodies) expect(body).not.toContain(token);
    expect(created.json()).toMatchObject({ data: { tokenEnvVar: TEST_TOKEN_VAR } });
    const leak = await send(app, 'POST', '/api/v1/sources', {
      kind: 'git-hosting',
      location: `https://git.example.com/${token}`,
    });
    expect(leak.statusCode).toBe(400);
    expect(leak.body).not.toContain(token);
  });

  it('keeps the hierarchy routes (U1, now U3) working on the managed snapshot', async () => {
    const { app } = await setup();
    const res = await send(app, 'GET', '/api/v1/intents');
    expect(res.statusCode).toBe(200);
    expect((res.json() as { data: unknown[] }).data).toHaveLength(3);
  });
});
