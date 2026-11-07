// U1 API routes (BR4.4, BR4.6, C1, C2, NFR1.4, NFR1.7, NFR1.8).
// U3 took the C2 base paths over (BR24.1): the app below registers U1 (/health, /status) and
// the U3 routes, which need the U2 app settings on a temporary app data folder.
import { mkdirSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { openAppSettings } from '../../../src/server/app-settings/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import { createU3 } from '../../../src/server/u3-hierarchy-people/register.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';
import { buildBaseDirectory as buildDirectory } from '../../../src/server/u3-hierarchy-people/directory/base.ts';
import type { ReadOutcome, WorkspaceRecord } from '../../../src/server/record-reader/index.ts';
import {
  buildSnapshot,
  createSnapshotStore,
  type Snapshot,
} from '../../../src/server/snapshot/index.ts';
import { loadSnapshot } from '../../../src/server/snapshot/load.ts';
import { projectKeyFor } from '../../../src/server/source-registry/normalize.ts';
import { listDemoSources } from '../../../src/server/u1-walking-skeleton/demo-sources.ts';
import { u1Routes } from '../../../src/server/u1-walking-skeleton/routes.ts';
import { APP_ROOT } from './helpers/demo.ts';
import { memoryLogger } from './helpers/log.ts';
import { intentRecord, okOutcome, spaceRecord, workspaceRecord } from './helpers/records.ts';

const HOST = { host: '127.0.0.1:4780' };

function snapshotFrom(outcome: ReadOutcome): Snapshot {
  const keyed = outcome.results.flatMap((r) =>
    r.status === 'ok' && r.resultKind !== 'plugin-folder'
      ? [
          {
            projectKey: projectKeyFor(r.workspace.remote, r.workspace.realRootPath),
            workspace: r.workspace,
          },
        ]
      : [],
  );
  return buildSnapshot(outcome, buildDirectory(keyed), { snapshotId: 'snap-test' });
}

/** 48 intents in one project, plus a Korean-named local project without a remote. */
function syntheticWorkspaces(): WorkspaceRecord[] {
  const many = Array.from({ length: 48 }, (_, i) =>
    intentRecord({
      slug: `intent-${String(i).padStart(2, '0')}`,
      startedAt: `2026-09-${String((i % 28) + 1).padStart(2, '0')}T00:00:00.000Z`,
    }),
  );
  return [
    workspaceRecord({
      sourceId: 'demo:big',
      remote: 'https://github.com/demo-team/big',
      spaces: [spaceRecord('default', many)],
    }),
    workspaceRecord({
      sourceId: 'demo:local',
      realRootPath: '/work/한글 폴더',
      folderName: '한글 폴더',
      spaces: [
        spaceRecord('팀 하나', [intentRecord({ slug: '첫-인텐트', dirName: '261001-첫-인텐트' })]),
      ],
    }),
  ];
}

const dataDirs: TmpDataDir[] = [];
afterEach(() => {
  for (const dir of dataDirs.splice(0)) dir.cleanup();
});

async function appFor(snapshot: Snapshot) {
  const logger = memoryLogger().logger;
  const tmp = makeTmpDataDir();
  dataDirs.push(tmp);
  mkdirSync(tmp.dataDir);
  const settings = await openAppSettings({ dataDir: tmp.dataDir, logger });
  const store = createSnapshotStore(snapshot);
  return createApp({
    port: 4780,
    logger,
    routes: [
      { plugin: u1Routes, options: { store, appVersion: '0.1.0' } },
      createU3({ store, settings, appRoot: APP_ROOT, logger }).routes,
    ],
  });
}

const get = async (app: Awaited<ReturnType<typeof appFor>>, url: string) => {
  const res = await app.inject({ url, headers: HOST });
  return {
    status: res.statusCode,
    body: res.json() as { data: unknown; meta: Record<string, unknown> },
  };
};

async function demoApp() {
  const sources = await listDemoSources(APP_ROOT, { includeSelf: false });
  return appFor((await loadSnapshot(sources)).snapshot);
}

describe('U1 API routes', () => {
  it('lists organizations with unassigned last', async () => {
    const app = await demoApp();
    const { status, body } = await get(app, '/api/v1/orgs');
    expect(status).toBe(200);
    const orgs = body.data as Array<{ orgKey: string; isUnassigned: boolean }>;
    expect(orgs.map((o) => o.orgKey)).toEqual([
      'github.com/demo-data',
      'github.com/demo-platform',
      'unassigned',
    ]);
    expect(body.meta).toMatchObject({ dataMode: 'demo', partial: false, failedSources: [] });
  });

  it('pages /intents by 20 with the total (NFR1.7)', async () => {
    const app = await appFor(snapshotFrom(okOutcome(syntheticWorkspaces())));
    const page = async (n: number) => (await get(app, `/api/v1/intents?page=${n}`)).body;
    const first = await page(1);
    expect((first.data as unknown[]).length).toBe(20);
    expect(first.meta.page).toEqual({ page: 1, pageSize: 20, total: 49 });
    const spaceKey = encodeURIComponent('github.com/demo-team/big/default');
    const space = await get(app, `/api/v1/spaces/${spaceKey}/intents?page=3`);
    expect((space.body.data as unknown[]).length).toBe(8);
    expect(space.body.meta.page).toEqual({ page: 3, pageSize: 20, total: 48 });
    const beyond = await page(9);
    expect(beyond.data).toEqual([]);
    expect(beyond.meta.page).toEqual({ page: 9, pageSize: 20, total: 49 });
    expect((first.data as Array<Record<string, unknown>>)[0]).not.toHaveProperty('phaseProgress');
  });

  it('rejects page values below 1 or not integers with 400 INVALID_INPUT', async () => {
    const app = await demoApp();
    for (const value of ['0', '-1', 'abc', '1.5']) {
      const res = await app.inject({ url: `/api/v1/intents?page=${value}`, headers: HOST });
      expect(res.statusCode, value).toBe(400);
      expect(res.json()).toMatchObject({ error: { code: 'INVALID_INPUT' } });
    }
  });

  // U3 made status and scope real filters (C2, BR21.1); unknown parameters are still ignored.
  it('ignores query parameters it does not know (foo, bar, ...)', async () => {
    const app = await demoApp();
    const plain = await get(app, '/api/v1/intents');
    const extra = await get(app, '/api/v1/intents?bar=complete&baz=mvp&foo=bar');
    expect(extra.status).toBe(200);
    expect(extra.body.data).toEqual(plain.body.data);
    expect((plain.body.data as unknown[]).length).toBe(10); // U15: + the studio intent
  });

  // U3 raised the key limit from 2048 to 4096 characters (NFR2.16).
  it('accepts encoded path: and Korean keys, and rejects keys over 4096 characters', async () => {
    const app = await appFor(snapshotFrom(okOutcome(syntheticWorkspaces())));
    const projectKey = 'path:/work/한글 폴더';
    const spaceKey = `${projectKey}/팀 하나`;
    const intentKey = `${spaceKey}/261001-첫-인텐트`;
    const spaces = await get(app, `/api/v1/projects/${encodeURIComponent(projectKey)}/spaces`);
    expect(spaces.status).toBe(200);
    expect(spaces.body.data).toEqual([expect.objectContaining({ spaceKey, name: '팀 하나' })]);
    const list = await get(app, `/api/v1/spaces/${encodeURIComponent(spaceKey)}/intents`);
    expect((list.body.data as Array<{ label: string }>).map((i) => i.label)).toEqual(['첫-인텐트']);
    const detail = await get(app, `/api/v1/intents/${encodeURIComponent(intentKey)}`);
    expect(detail.body.data).toMatchObject({ intentKey, phaseProgress: { Inception: 'Active' } });
    const filtered = await get(app, `/api/v1/intents?projectKey=${encodeURIComponent(projectKey)}`);
    expect((filtered.body.data as unknown[]).length).toBe(1);
    const long = encodeURIComponent('x'.repeat(4097));
    expect((await app.inject({ url: `/api/v1/intents/${long}`, headers: HOST })).statusCode).toBe(
      400,
    );
  });

  it('answers 404 NOT_FOUND for unknown keys but an empty list for unknown filters', async () => {
    const app = await demoApp();
    for (const url of [
      '/api/v1/orgs/nope/projects',
      '/api/v1/projects/nope/spaces',
      '/api/v1/spaces/nope/intents',
      '/api/v1/intents/nope',
      `/api/v1/intents/${encodeURIComponent('constructor')}`,
    ]) {
      const res = await app.inject({ url, headers: HOST });
      expect(res.statusCode, url).toBe(404);
      expect(res.json()).toMatchObject({ error: { code: 'NOT_FOUND' } });
    }
    const empty = await get(app, '/api/v1/intents?orgKey=nope');
    expect(empty.status).toBe(200);
    expect(empty.body.data).toEqual([]);
    const projects = await get(
      app,
      `/api/v1/orgs/${encodeURIComponent('github.com/demo-platform')}/projects`,
    );
    // U15: the studio sample workspace belongs to demo-platform too.
    expect(projects.body.data).toEqual([
      expect.objectContaining({ name: 'billing', spaceCount: 1, intentCount: 2 }),
      expect.objectContaining({ name: 'orders', spaceCount: 2, intentCount: 3 }),
      expect.objectContaining({ name: 'studio', spaceCount: 1, intentCount: 1 }),
    ]);
  });

  it('marks responses partial and lists failed sources; /status reports the read', async () => {
    const outcome = okOutcome([workspaceRecord({ sourceId: 'demo:ok' })]);
    const snapshot = snapshotFrom({
      ...outcome,
      results: [
        ...outcome.results,
        {
          source: { sourceId: 'demo:gone', kind: 'demo-fixture', location: '/gone' },
          status: 'failed',
          failureReason: 'folder-missing',
          issues: [],
          durationMs: 1,
        },
      ],
    });
    const app = await appFor(snapshot);
    const orgs = await get(app, '/api/v1/orgs');
    expect(orgs.body.meta).toMatchObject({
      partial: true,
      failedSources: [{ sourceId: 'demo:gone', reason: 'folder-missing' }],
      snapshotId: 'snap-test',
      readAt: '2026-11-01T00:00:01.000Z',
    });
    const status = await get(app, '/api/v1/status');
    expect(status.body.data).toEqual({
      state: 'idle',
      lastStartedAt: '2026-11-01T00:00:00.000Z',
      lastSuccessAt: '2026-11-01T00:00:01.000Z',
      lastFailureAt: null,
      autoIntervalMinutes: 5,
      unreadableLines: 0,
      settingsDataMode: 'demo',
    });
  });

  it('answers list and hierarchy requests within 200 ms on the demo data (NFR1.4)', async () => {
    const app = await demoApp();
    await get(app, '/api/v1/orgs'); // warm up route compilation
    for (const url of [
      '/api/v1/orgs',
      '/api/v1/intents?page=1',
      `/api/v1/intents?orgKey=${encodeURIComponent('github.com/demo-platform')}`,
      `/api/v1/orgs/${encodeURIComponent('github.com/demo-data')}/projects`,
      `/api/v1/projects/${encodeURIComponent('github.com/demo-platform/orders')}/spaces`,
    ]) {
      const started = performance.now();
      const { status } = await get(app, url);
      expect(status).toBe(200);
      expect(performance.now() - started, url).toBeLessThan(200);
    }
  });

  it('serves 10 concurrent requests, all 200 (NFR1.8)', async () => {
    const app = await demoApp();
    const urls = [
      '/api/v1/health',
      '/api/v1/status',
      '/api/v1/orgs',
      '/api/v1/intents',
      '/api/v1/intents?page=2',
      `/api/v1/intents?spaceKey=${encodeURIComponent('github.com/demo-platform/orders/payments')}`,
      `/api/v1/orgs/${encodeURIComponent('unassigned')}/projects`,
      `/api/v1/projects/${encodeURIComponent('github.com/demo-data/insights')}/spaces`,
      `/api/v1/spaces/${encodeURIComponent('github.com/demo-data/insights/default')}/intents`,
      `/api/v1/intents/${encodeURIComponent('github.com/demo-data/insights/default/261025-weekly-digest')}`,
    ];
    const results = await Promise.all(urls.map((url) => app.inject({ url, headers: HOST })));
    expect(results.map((r) => r.statusCode)).toEqual(Array(10).fill(200));
    expect(results[0]?.json()).toEqual({ ok: true, appVersion: '0.1.0' });
  });
});
