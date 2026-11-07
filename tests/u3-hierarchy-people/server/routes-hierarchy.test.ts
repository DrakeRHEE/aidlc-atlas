// C2 routes owned by U3 (BR19.1, BR20.1, BR20.3, BR21.1, BR22.1, BR24.1, NFR2.16, NFR9.8,
// NFR11.3) through Fastify inject on the demo dataset.
import { afterEach, describe, expect, it } from 'vitest';
import {
  HIERARCHY_REQUIRED_FIELDS,
  type DashboardCounts,
  type OrgSummary,
  type ProjectDetail,
  type SearchHit,
} from '../../../src/shared/contracts/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import { createSnapshotStore } from '../../../src/server/snapshot/index.ts';
import { u1Routes } from '../../../src/server/u1-walking-skeleton/routes.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { call, demoSnapshot, enc, u3App, type U3App } from '../fixtures/app.ts';
import { snapshotOf, spaceRecord, workspaceRecord } from '../fixtures/snapshot-builder.ts';

const apps: U3App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});
async function demo(options: Parameters<typeof u3App>[0] = {}) {
  const app = await u3App(options);
  apps.push(app);
  return app;
}

const ORDERS = 'github.com/demo-platform/orders';

function hasFields(item: unknown, fields: readonly string[]): string[] {
  const record = item as Record<string, unknown>;
  return fields.filter((f) => !Object.hasOwn(record, f));
}

describe('U3 hierarchy routes', () => {
  it('answers /dashboard with the hierarchy counts and organizations that add up (BR19.1)', async () => {
    const { app } = await demo();
    const res = await call(app, 'GET', '/api/v1/dashboard');
    expect(res.status).toBe(200);
    const data = res.body.data as DashboardCounts;
    // U15 (BR114.1): + the studio project, team and in-flight intent.
    expect(data).toMatchObject({
      orgCount: 2,
      projectCount: 5,
      spaceCount: 7,
      intentCount: 10,
      inFlightCount: 6,
      unassignedProjectCount: 1,
    });
    expect(data.orgs.map((o) => o.displayName)).toEqual(['demo-data', 'demo-platform', '미분류']);
    expect(data.orgs.reduce((n, o) => n + o.intentCount, 0)).toBe(data.intentCount);
    expect(res.body.meta).toMatchObject({ dataMode: 'demo', partial: false });
  });

  it('answers /projects/{key} with 200, 404 for unknown keys, and works with 200-character keys (NFR2.16)', async () => {
    const { app } = await demo();
    const ok = await call(app, 'GET', `/api/v1/projects/${enc(ORDERS)}`);
    expect(ok.status).toBe(200);
    expect(ok.body.data).toMatchObject({
      name: 'orders',
      orgKey: 'github.com/demo-platform',
      orgSource: 'auto',
      autoOrgKey: 'github.com/demo-platform',
      unassignedReason: null,
      repositories: [ORDERS],
      sources: [{ sourceId: 'demo:orders', kind: 'demo-fixture', role: 'primary' }],
      spaces: [
        expect.objectContaining({ name: 'default' }),
        expect.objectContaining({ name: 'payments' }),
      ],
    });
    expect((await call(app, 'GET', '/api/v1/projects/nope')).status).toBe(404);
    const longRoot = `/work/${'긴'.repeat(190)}`;
    const long = await demo({
      snapshot: snapshotOf([
        workspaceRecord({
          sourceId: 'long',
          rootPath: longRoot,
          realRootPath: longRoot,
          spaces: [spaceRecord('default')],
        }),
      ]),
    });
    const key = `path:${longRoot}`;
    expect(key.length).toBeGreaterThanOrEqual(200);
    expect((await call(long.app, 'GET', `/api/v1/projects/${enc(key)}`)).status).toBe(200);
    expect(
      (await call(long.app, 'PUT', '/api/v1/org-assignments', { projectKey: key, orgName: 'Long' }))
        .status,
    ).toBe(200);
    expect((await call(long.app, 'DELETE', `/api/v1/org-assignments/${enc(key)}`)).status).toBe(
      204,
    );
  });

  it('answers /spaces/{key} with its project, organization and first page of intents (BR20.3)', async () => {
    const { app } = await demo();
    const res = await call(app, 'GET', `/api/v1/spaces/${enc(`${ORDERS}/payments`)}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      name: 'payments',
      projectName: 'orders',
      orgName: 'demo-platform',
      intents: [expect.objectContaining({ label: 'refund-automation' })],
    });
    expect(res.body.meta?.page).toEqual({ page: 1, pageSize: 20, total: 1 });
    expect((await call(app, 'GET', `/api/v1/spaces/${enc('nope/x')}`)).status).toBe(404);
  });

  it('refuses bad /intents filters with field reasons, and gives empty lists for unknown values (BR21.1)', async () => {
    const { app } = await demo();
    const reasons = async (query: string) => {
      const res = await call(app, 'GET', `/api/v1/intents?${query}`);
      expect(res.status, query).toBe(400);
      expect(res.body.error).toMatchObject({
        code: 'INVALID_INPUT',
        message: '요청 값이 올바르지 않습니다.',
      });
      return (res.body.error?.details as { fields: Array<{ field: string }> }).fields.map(
        (f) => f.field,
      );
    };
    expect(await reasons('page=0')).toEqual(['/page']);
    expect(await reasons('page=10001')).toEqual(['/page']);
    expect(await reasons('status=paused')).toEqual(['/status']);
    expect(await reasons('from=2026-1-01')).toEqual(['/from']);
    expect(await reasons('from=2026-02-30')).toEqual(['from']);
    expect(await reasons('from=2026-10-20&to=2026-10-01')).toEqual(['from']);
    expect(await reasons(`scope=${'x'.repeat(4097)}`)).toEqual(['/scope']);
    const empty = await call(
      app,
      'GET',
      '/api/v1/intents?orgKey=github.com%2Fnobody&status=complete',
    );
    expect(empty.status).toBe(200);
    expect(empty.body.data).toEqual([]);
    const filtered = await call(
      app,
      'GET',
      `/api/v1/intents?status=complete&projectKey=${enc(ORDERS)}`,
    );
    expect((filtered.body.data as Array<{ label: string }>).map((i) => i.label)).toEqual([
      'order-history-export',
    ]);
  });

  it('answers /intents/facets with the values of the current snapshot (BR21.2)', async () => {
    const { app } = await demo();
    const res = await call(app, 'GET', '/api/v1/intents/facets');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      orgs: [
        { value: 'github.com/demo-data', label: 'demo-data' },
        { value: 'github.com/demo-platform', label: 'demo-platform' },
        { value: 'unassigned', label: '미분류' },
      ],
      statuses: ['in-flight', 'complete'],
    });
    expect((res.body.data as { spaces: unknown[] }).spaces).toHaveLength(7); // U15: + studio
  });

  it('refuses empty and over-long search words, and finds every kind (BR22.1)', async () => {
    const { app } = await demo();
    for (const q of ['', '%20%20', 'x'.repeat(201)]) {
      const res = await call(app, 'GET', `/api/v1/search?q=${q}`);
      expect(res.status, q).toBe(400);
    }
    expect((await call(app, 'GET', '/api/v1/search')).status).toBe(400);
    const res = await call(app, 'GET', '/api/v1/search?q=or');
    const hits = res.body.data as SearchHit[];
    // 'orders' starts with the word, so it comes first; other projects may match their key
    // (a local path) somewhere in the middle.
    expect(hits.filter((h) => h.kind === 'project').map((h) => h.label)[0]).toBe('orders');
    expect(hits.map((h) => h.kind)).toEqual(
      [...hits.map((h) => h.kind)].sort(
        (a, b) =>
          ['org', 'project', 'space', 'intent', 'person'].indexOf(a) -
          ['org', 'project', 'space', 'intent', 'person'].indexOf(b),
      ),
    );
    expect(hits.filter((h) => h.kind === 'intent').map((h) => h.label)).toContain(
      'order-history-export',
    );
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('answers every C2 route with the contract fields on every item (NFR9.8)', async () => {
    const { app } = await demo();
    const missing: string[] = [];
    const check = (label: string, items: unknown[], fields: readonly string[]) => {
      for (const item of items)
        for (const f of hasFields(item, fields)) missing.push(`${label}.${f}`);
    };
    const get = async (url: string) => (await call(app, 'GET', url)).body.data;
    const dash = (await get('/api/v1/dashboard')) as DashboardCounts;
    check('dashboard', [dash], HIERARCHY_REQUIRED_FIELDS.DashboardCounts);
    check('dashboard.orgs', [...dash.orgs], HIERARCHY_REQUIRED_FIELDS.OrgSummary);
    check(
      'orgs',
      (await get('/api/v1/orgs')) as OrgSummary[],
      HIERARCHY_REQUIRED_FIELDS.OrgSummary,
    );
    check(
      'projects',
      (await get(`/api/v1/orgs/${enc('github.com/demo-platform')}/projects`)) as unknown[],
      HIERARCHY_REQUIRED_FIELDS.ProjectSummary,
    );
    const project = (await get(`/api/v1/projects/${enc(ORDERS)}`)) as ProjectDetail;
    check('project', [project], HIERARCHY_REQUIRED_FIELDS.ProjectDetail);
    check('project.spaces', [...project.spaces], HIERARCHY_REQUIRED_FIELDS.SpaceSummary);
    check(
      'space',
      [await get(`/api/v1/spaces/${enc(`${ORDERS}/default`)}`)],
      HIERARCHY_REQUIRED_FIELDS.SpaceDetail,
    );
    check(
      'intents',
      (await get('/api/v1/intents')) as unknown[],
      HIERARCHY_REQUIRED_FIELDS.IntentSummary,
    );
    check('facets', [await get('/api/v1/intents/facets')], HIERARCHY_REQUIRED_FIELDS.IntentFacets);
    check(
      'search',
      (await get('/api/v1/search?q=a')) as unknown[],
      HIERARCHY_REQUIRED_FIELDS.SearchHit,
    );
    expect(missing).toEqual([]);
  });

  it('leaves no C2 route in the U1 registration (NFR11.3)', async () => {
    const snapshot = await demoSnapshot();
    const app = await createApp({
      port: 4780,
      logger: memoryLogger().logger,
      routes: [
        { plugin: u1Routes, options: { store: createSnapshotStore(snapshot), appVersion: '0' } },
      ],
    });
    for (const url of [
      '/orgs',
      '/orgs/:orgKey/projects',
      '/projects/:projectKey/spaces',
      '/spaces/:spaceKey/intents',
      '/intents',
      '/intents/:intentKey',
      '/dashboard',
      '/search',
    ]) {
      expect(app.hasRoute({ method: 'GET', url: `/api/v1${url}` }), url).toBe(false);
    }
    expect(app.hasRoute({ method: 'GET', url: '/api/v1/health' })).toBe(true);
    await app.close();
    const withU3 = (await demo()).app;
    expect(withU3.hasRoute({ method: 'GET', url: '/api/v1/orgs' })).toBe(true);
    expect(withU3.hasRoute({ method: 'GET', url: '/api/v1/intents/:intentKey' })).toBe(true);
  });
});
