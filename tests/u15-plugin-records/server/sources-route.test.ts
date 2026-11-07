// U15 /sources (C31; BR107.1-BR107.3, BR113.2; NFR2.153, NFR2.154): plugin-folder
// registration answers 201 / 200 / 400, the read-only sample row of demo mode with every
// required field and no absolute app path, no sample row in real mode, and 404 for removing it.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SOURCE_REQUIRED_FIELDS, type Source } from '../../../src/shared/contracts/index.ts';
import { openAppSettings, type AppSettings } from '../../../src/server/app-settings/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import type { SourceInput } from '../../../src/server/record-reader/index.ts';
import { RereadManager } from '../../../src/server/reread/manager.ts';
import { DEMO_PLUGINS_SOURCE_ID } from '../../../src/server/u1-walking-skeleton/demo-sources.ts';
import { u2Routes } from '../../../src/server/u2-ingestion/routes.ts';
import { DEMO_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { removeDir, tempDir, writePlugin } from '../fixtures/plugins.ts';

const HOST = '127.0.0.1:4780';
const ORIGIN = `http://${HOST}`;
let tmp: string;
let settings: AppSettings;
let manager: RereadManager;
let samplePlugins: string;

async function setup() {
  const log = memoryLogger();
  settings = await openAppSettings({ dataDir: join(tmp, 'data'), logger: log.logger });
  const demo: SourceInput[] = [
    { sourceId: 'demo:orders', kind: 'demo-fixture', location: join(DEMO_ROOT, 'orders') },
    { sourceId: DEMO_PLUGINS_SOURCE_ID, kind: 'demo-plugin-folder', location: samplePlugins },
  ];
  manager = new RereadManager({
    settings,
    demoSources: async () => demo,
    git: {
      sync: async () => {
        throw new Error('unused');
      },
      cloneDir: (id) => join(tmp, 'repos', id),
      isUsable: async () => false,
      abort: () => undefined,
      removeClone: async () => undefined,
    },
    logger: log.logger,
    readOptions: { claudeHome: join(tmp, 'none') },
  });
  manager.request('startup');
  await manager.idle();
  const app = await createApp({
    port: 4780,
    logger: log.logger,
    routes: [{ plugin: u2Routes, options: { manager, settings, afterResponse: () => undefined } }],
  });
  return app;
}

type App = Awaited<ReturnType<typeof setup>>;
const send = (app: App, method: 'GET' | 'POST' | 'DELETE', url: string, payload?: object) =>
  app.inject({
    method,
    url,
    headers: { host: HOST, origin: ORIGIN },
    ...(payload ? { payload } : {}),
  });
const rows = async (app: App) =>
  (await send(app, 'GET', '/api/v1/sources')).json().data as Source[];

async function switchMode(mode: 'demo' | 'real') {
  const before = settings.getSettings();
  const after = await settings.updateSettings({ dataMode: mode });
  manager.settingsChanged(before, after);
  await manager.idle();
}

beforeEach(() => {
  tmp = tempDir('u15-routes-');
  mkdirSync(join(tmp, 'data'), { mode: 0o700 });
  samplePlugins = join(tmp, 'app', 'demo', 'plugins');
  writePlugin(samplePlugins, 'prd-doc', { version: '0.2.0' });
});
afterEach(() => {
  manager?.close();
  removeDir(tmp);
});

describe('POST /sources with plugin-folder (BR107.1-BR107.3)', () => {
  it('answers 201 with a plugin- id and no project identity, then 200 for the same folder', async () => {
    const app = await setup();
    const folder = join(tmp, 'aidlc-plugin');
    mkdirSync(folder);
    const first = await send(app, 'POST', '/api/v1/sources', {
      kind: 'plugin-folder',
      location: folder,
    });
    expect(first.statusCode).toBe(201);
    expect(first.json().data).toMatchObject({
      sourceId: expect.stringMatching(/^plugin-[0-9a-f]{12}$/),
      kind: 'plugin-folder',
      location: folder,
      tokenEnvVar: null,
      projectKey: null,
      role: null,
      status: 'not-read-yet',
    });
    const again = await send(app, 'POST', '/api/v1/sources', {
      kind: 'plugin-folder',
      location: folder,
    });
    expect(again.statusCode).toBe(200);
    expect(again.json().data.sourceId).toBe(first.json().data.sourceId);
  });

  it('answers 400 with a reason and field names only, never the value (NFR2.153)', async () => {
    const app = await setup();
    const cases: Array<[object, string]> = [
      [{ kind: 'plugin-folder', location: 'relative/secret-path' }, 'invalid-path'],
      [{ kind: 'plugin-folder', location: join(tmp, 'secret-missing') }, 'not-found'],
      [
        { kind: 'plugin-folder', location: tmp, tokenEnvVar: 'AIDLC_ATLAS_SECRET_VAR' },
        'invalid-token-var',
      ],
    ];
    for (const [body, reason] of cases) {
      const res = await send(app, 'POST', '/api/v1/sources', body);
      expect(res.statusCode, reason).toBe(400);
      expect(res.json().error).toMatchObject({ code: 'INVALID_INPUT', details: { reason } });
      expect(res.body).not.toContain('secret');
      expect(res.body).not.toContain('SECRET');
    }
    const unknown = await send(app, 'POST', '/api/v1/sources', {
      kind: 'plugin-dir',
      location: tmp,
    });
    expect(unknown.statusCode).toBe(400);
  });
});

describe('GET /sources sample row (BR113.2)', () => {
  it('appends one read-only sample row with every required field in demo mode', async () => {
    const app = await setup();
    const data = await rows(app);
    const snapshot = manager.get();
    expect(data.at(-1)).toEqual({
      sourceId: DEMO_PLUGINS_SOURCE_ID,
      kind: 'plugin-folder',
      location: 'demo/plugins',
      tokenEnvVar: null,
      projectKey: null,
      role: null,
      status: 'ok',
      failureReason: null,
      failureMessage: null,
      lastReadAt: snapshot.readAt,
      registeredAt: snapshot.readStartedAt,
      sample: true,
    });
    for (const row of data)
      for (const field of SOURCE_REQUIRED_FIELDS) expect(row).toHaveProperty(field);
    const body = (await send(app, 'GET', '/api/v1/sources')).body;
    expect(body).not.toContain(tmp);
    expect(body).not.toContain(join(tmp, 'app'));
  });

  it('shows the sample row as failed when the sample folder could not be read', async () => {
    removeDir(samplePlugins);
    const app = await setup();
    expect((await rows(app)).at(-1)).toMatchObject({
      sourceId: DEMO_PLUGINS_SOURCE_ID,
      status: 'failed',
      failureReason: 'folder-missing',
      lastReadAt: null,
      sample: true,
    });
  });

  it('has no sample row in real mode, where a registered plugin folder has no role after its read', async () => {
    const app = await setup();
    const folder = join(tmp, 'aidlc-plugin');
    writePlugin(folder, 'review-kit');
    await send(app, 'POST', '/api/v1/sources', { kind: 'plugin-folder', location: folder });
    await switchMode('real');
    const data = await rows(app);
    expect(data.some((r) => r.sample === true || r.sourceId === DEMO_PLUGINS_SOURCE_ID)).toBe(
      false,
    );
    expect(data).toEqual([
      expect.objectContaining({
        kind: 'plugin-folder',
        status: 'ok',
        projectKey: null,
        role: null,
      }),
    ]);
    expect(manager.get().pluginFolders?.[0]?.plugins.map((p) => p.name)).toEqual(['review-kit']);
    expect(manager.get().workspaceCount).toBe(0);
  });

  it('answers 404 for removing the sample row, like any unregistered id', async () => {
    const app = await setup();
    const res = await send(
      app,
      'DELETE',
      `/api/v1/sources/${encodeURIComponent(DEMO_PLUGINS_SOURCE_ID)}`,
    );
    expect(res.statusCode).toBe(404);
    expect((await rows(app)).at(-1)?.sourceId).toBe(DEMO_PLUGINS_SOURCE_ID);
  });
});
