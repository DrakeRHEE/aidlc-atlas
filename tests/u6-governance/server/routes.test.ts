// C7 routes through Fastify inject (functional-spec.md section 4 and 6; NFR2.32-NFR2.34,
// NFR5.8): answer shapes on the demo records, the write guards, 400 / 404 / 409 shapes, paging,
// the cell detail, and no route that installs or applies anything.
import { afterEach, describe, expect, it } from 'vitest';
import {
  GOVERNANCE_REQUIRED_FIELDS,
  type CatalogEntry,
  type CatalogView,
  type HarnessVersion,
  type IntentVersionEstimate,
  type PluginCell,
  type PluginStatusPage,
  type ReferenceDocument,
  type VersionGroup,
} from '../../../src/shared/contracts/index.ts';
import { demoSnapshot } from '../../u3-hierarchy-people/fixtures/app.ts';
import { governanceSnapshot, harness } from '../fixtures/governance-builder.ts';
import { call, enc, u6App, type U6App } from '../fixtures/u6-setup.ts';

const apps: U6App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

async function demoApp(): Promise<U6App> {
  const a = await u6App(await demoSnapshot('demo'));
  apps.push(a);
  return a;
}

const ORDERS = 'github.com/demo-platform/orders';
const INSIGHTS = 'github.com/demo-data/insights';
const CHECKOUT = `${ORDERS}/default/261015-checkout-redesign`;
const missing = (item: object, fields: readonly string[]) =>
  fields.filter((f) => !Object.hasOwn(item, f));

describe('U6 routes', () => {
  it('answers every GET path with the C7 fields and the demo values (functional-spec.md 6)', async () => {
    const { app } = await demoApp();
    const catalog = await call(app, 'GET', '/api/v1/catalog');
    const view = catalog.body.data as CatalogView;
    expect(missing(view, GOVERNANCE_REQUIRED_FIELDS.CatalogView)).toEqual([]);
    expect(missing(catalog.body.meta!, GOVERNANCE_REQUIRED_FIELDS.CatalogMetaExtra)).toEqual([]);
    for (const e of view.entries)
      expect(missing(e, GOVERNANCE_REQUIRED_FIELDS.CatalogEntry)).toEqual([]);
    expect(view.isDemoBase).toBe(true);

    const status = await call(app, 'GET', '/api/v1/plugin-status');
    const page = status.body.data as PluginStatusPage;
    expect(missing(status.body.meta!, GOVERNANCE_REQUIRED_FIELDS.PluginStatusMetaExtra)).toEqual(
      [],
    );
    expect(page.entries.map((e) => e.name)).toEqual([
      'confluence-publish',
      'figma-handoff',
      'jira-sync',
      'slack-digest',
    ]);
    const orders = page.rows.find((r) => r.projectKey === ORDERS)!;
    expect(missing(orders, GOVERNANCE_REQUIRED_FIELDS.PluginStatusRow)).toEqual([]);
    expect(orders.cells.map((c) => c.map((l) => `${l.h}:${l.s}`))).toEqual([
      ['claude:n'],
      ['claude:d'],
      ['claude:e'],
      ['claude:n'],
    ]);
    expect(orders.summary).toEqual({ enabled: 1, offered: 4, unknownReason: null });
    // U15 (BR114.1, BR114.5): insights now has a .claude harness folder (plugin records only,
    // no settings.json), so its cells are judged "not applied" instead of "no harness folder";
    // only sandbox's four cells remain without a harness folder.
    const insights = page.rows.find((r) => r.projectKey === INSIGHTS)!;
    expect(insights.cells[0]).toEqual([{ h: 'claude', s: 'n' }]);
    expect(insights.summary.unknownReason).toBe(null);
    expect(status.body.meta!.unknownByReason).toMatchObject({ 'no-harness-folder': 4 });

    const groups = (await call(app, 'GET', '/api/v1/versions/summary')).body.data as VersionGroup[];
    for (const g of groups) expect(missing(g, GOVERNANCE_REQUIRED_FIELDS.VersionGroup)).toEqual([]);
    // U15: insights and studio have a .claude folder without an aidlc-stamp.json (version row
    // "claude, unknown version"); only sandbox stays without a harness.
    expect(groups.map((g) => [g.frameworkVersion, g.harness, g.projectCount])).toEqual([
      ['2.11.2', 'claude', 1],
      [null, 'claude', 2],
      ['2.10.4', 'kiro', 1],
      [null, 'unknown', 1],
    ]);
    const versions = (await call(app, 'GET', `/api/v1/projects/${enc(ORDERS)}/versions`)).body
      .data as HarnessVersion[];
    expect(missing(versions[0]!, GOVERNANCE_REQUIRED_FIELDS.HarnessVersion)).toEqual([]);
    expect(versions[0]).toMatchObject({
      harness: 'claude',
      frameworkVersion: '2.11.2',
      isOlder: false,
    });
    const estimate = (await call(app, 'GET', `/api/v1/intents/${enc(CHECKOUT)}/version`)).body
      .data as IntentVersionEstimate[];
    expect(missing(estimate[0]!, GOVERNANCE_REQUIRED_FIELDS.IntentVersionEstimate)).toEqual([]);
    expect(estimate[0]).toMatchObject({ isEstimate: true, versionAtStart: '2.11.2' });

    const docs = (await call(app, 'GET', `/api/v1/documents?spaceKey=${enc(`${ORDERS}/default`)}`))
      .body.data as ReferenceDocument[];
    for (const d of docs)
      expect(missing(d, GOVERNANCE_REQUIRED_FIELDS.ReferenceDocument)).toEqual([]);
    expect(docs.map((d) => [d.scope, d.linkedIntents.map((l) => l.label)])).toEqual([
      ['intents', ['checkout-redesign']],
      ['space', []],
    ]);
    const forIntent = (await call(app, 'GET', `/api/v1/documents?intentKey=${enc(CHECKOUT)}`)).body
      .data as ReferenceDocument[];
    expect(forIntent).toHaveLength(2);
    const payments = await call(
      app,
      'GET',
      `/api/v1/documents?spaceKey=${enc(`${ORDERS}/payments`)}`,
    );
    expect(payments.body.data).toEqual([]);
  });

  it('guards the four write routes: Origin 403, form body 415, over 64 KB 413 (C1 shape)', async () => {
    const { app } = await demoApp();
    const body = { entry: { name: 'x', tool: 'y' }, baseUpdatedAt: null };
    const writes: Array<['POST' | 'PUT' | 'DELETE', string]> = [
      ['POST', '/api/v1/catalog'],
      ['PUT', '/api/v1/catalog/cat-demojirasync'],
      ['DELETE', '/api/v1/catalog/cat-demojirasync'],
      ['DELETE', '/api/v1/catalog?scope=demo-section'],
    ];
    for (const [method, url] of writes) {
      const payload = method === 'DELETE' ? undefined : body;
      for (const origin of ['http://evil.example.com', null]) {
        const res = await call(app, method, url, { ...(payload ? { payload } : {}), origin });
        expect(res.status, `${method} ${url} ${String(origin)}`).toBe(403);
        expect(res.body.error).toMatchObject({ code: 'FORBIDDEN_ORIGIN' });
      }
    }
    for (const [method, url] of writes.slice(0, 2)) {
      const form = await call(app, method, url, {
        payload: 'name=x&tool=y',
        contentType: 'application/x-www-form-urlencoded',
      });
      expect(form.status).toBe(415);
      expect(form.body.error).toMatchObject({ code: 'INVALID_INPUT' });
      const big = await call(app, method, url, {
        payload: {
          entry: { name: 'x', tool: 'y', description: 'a'.repeat(70_000) },
          baseUpdatedAt: null,
        },
      });
      expect(big.status).toBe(413);
      expect(
        (big.body.error as { details?: { requestId?: unknown } }).details?.requestId,
      ).toBeTypeOf('string');
    }
    // Nothing was saved by any refused request.
    expect(((await call(app, 'GET', '/api/v1/catalog')).body.data as CatalogView).isDemoBase).toBe(
      true,
    );
  });

  it('answers 400 with field and reason only, never the value sent', async () => {
    const { app } = await demoApp();
    const secret = 'javascript:alert(document.cookie)';
    const res = await call(app, 'POST', '/api/v1/catalog', {
      payload: { entry: { name: '', tool: 'ok', docLink: secret }, baseUpdatedAt: null },
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({
      code: 'INVALID_INPUT',
      details: {
        fields: [
          { field: 'name', reason: 'required' },
          { field: 'docLink', reason: 'not-http-url' },
        ],
      },
    });
    expect(res.text).not.toContain('alert');
    const proto = await call(app, 'POST', '/api/v1/catalog', {
      payload:
        '{"entry":{"name":"p","tool":"t","harnessAvailability":{"__proto__":{"x":1}}},"baseUpdatedAt":null}',
    });
    // Fastify's JSON parser already refuses a __proto__ key (400) before the field checks;
    // validate.test.ts covers the unknown-harness answer for bodies that get through.
    expect(proto.status).toBe(400);
    expect(proto.body.error).toMatchObject({ code: 'INVALID_INPUT' });
    expect(((await call(app, 'GET', '/api/v1/catalog')).body.data as CatalogView).isDemoBase).toBe(
      true,
    );
    const unknownKey = await call(app, 'POST', '/api/v1/catalog', {
      payload: { entry: { name: 'p', tool: 't', pluginIds: { vim: 'x@y' } }, baseUpdatedAt: null },
    });
    expect(unknownKey.body.error).toMatchObject({
      details: { fields: [{ field: 'pluginIds', reason: 'unknown-harness' }] },
    });
    expect(unknownKey.text).not.toContain('vim');
    const shape = await call(app, 'POST', '/api/v1/catalog', {
      payload: { entry: 'x', baseUpdatedAt: null },
    });
    expect(shape.status).toBe(400);
    const notDemo = await u6App(governanceSnapshot([{ name: 'r' }], { dataMode: 'real' }));
    apps.push(notDemo);
    const reset = await call(notDemo.app, 'DELETE', '/api/v1/catalog?scope=demo-section');
    expect(reset.status).toBe(400);
    expect(reset.body.error).toMatchObject({ details: { reason: 'not-demo-mode' } });
  });

  it('answers 404 for unknown keys and 409 for a stale catalog', async () => {
    const { app } = await demoApp();
    for (const url of [
      `/api/v1/projects/${enc('github.com/no/such')}/versions`,
      `/api/v1/intents/${enc(`${ORDERS}/default/nope`)}/version`,
      `/api/v1/documents?spaceKey=${enc(`${ORDERS}/nope`)}`,
      `/api/v1/documents?intentKey=${enc('x/y/z')}`,
      `/api/v1/plugin-status?projectKey=${enc('github.com/no/such')}`,
      `/api/v1/plugin-status?orgKey=${enc('github.com/nobody')}`,
      `/api/v1/plugin-status/cell?projectKey=${enc(ORDERS)}&catalogId=cat-000000000000`,
    ]) {
      const res = await call(app, 'GET', url);
      expect(res.status, url).toBe(404);
      expect(res.body.error).toMatchObject({ code: 'NOT_FOUND' });
      expect(res.text).not.toContain('nope');
    }
    const put = await call(app, 'PUT', '/api/v1/catalog/cat-000000000000', {
      payload: { entry: { name: 'a', tool: 'b' }, baseUpdatedAt: null },
    });
    expect(put.status).toBe(404);
    const first = await call(app, 'POST', '/api/v1/catalog', {
      payload: { entry: { name: 'new-one', tool: 't' }, baseUpdatedAt: null },
    });
    expect(first.status).toBe(201);
    expect(first.body.data as CatalogEntry).toMatchObject({ name: 'new-one', docLink: null });
    const stale = await call(app, 'POST', '/api/v1/catalog', {
      payload: { entry: { name: 'other', tool: 't' }, baseUpdatedAt: null },
    });
    expect(stale.status).toBe(409);
    expect(stale.body.error).toMatchObject({
      code: 'CONFLICT',
      details: { reason: 'stale-catalog' },
    });
  });

  it('pages /plugin-status by 50 projects, ordered by organization then name', async () => {
    const projects = Array.from({ length: 60 }, (_, i) => ({
      name: `p${String(i).padStart(2, '0')}`,
      org: i % 2 === 0 ? 'demo-b' : 'demo-a',
    }));
    const a = await u6App(governanceSnapshot(projects));
    apps.push(a);
    const first = await call(a.app, 'GET', '/api/v1/plugin-status');
    const page1 = first.body.data as PluginStatusPage;
    expect(page1.rows).toHaveLength(50);
    expect(first.body.meta!.page).toEqual({ page: 1, pageSize: 50, totalRows: 60 });
    expect(page1.rows[0]).toMatchObject({ label: 'p01', orgName: 'demo-a' });
    expect(page1.rows[30]).toMatchObject({ label: 'p00', orgName: 'demo-b' });
    const second = await call(a.app, 'GET', '/api/v1/plugin-status?page=2');
    expect((second.body.data as PluginStatusPage).rows.map((r) => r.label).at(-1)).toBe('p58');
    const org = await call(
      a.app,
      'GET',
      `/api/v1/plugin-status?orgKey=${enc('github.com/demo-a')}`,
    );
    expect(org.body.meta!.page).toEqual({ page: 1, pageSize: 50, totalRows: 30 });
    const bad = await call(a.app, 'GET', '/api/v1/plugin-status?page=0');
    expect(bad.status).toBe(400);
  });

  it('gives the full lines of one cell with the matched key (/plugin-status/cell)', async () => {
    const a = await u6App(
      governanceSnapshot([
        {
          name: 'orders',
          harnesses: [
            harness('.claude', {
              enabledPlugins: ['jira-sync@demo-market'],
              installedHere: ['jira-sync@demo-market'],
            }),
            harness('.kiro'),
          ],
        },
      ]),
    );
    apps.push(a);
    const res = await call(
      a.app,
      'GET',
      `/api/v1/plugin-status/cell?projectKey=${enc('github.com/demo-sample/orders')}&catalogId=cat-demojirasync`,
    );
    expect(res.status).toBe(200);
    const lines = res.body.data as PluginCell[];
    for (const l of lines) expect(missing(l, GOVERNANCE_REQUIRED_FIELDS.PluginCell)).toEqual([]);
    expect(lines).toEqual([
      expect.objectContaining({
        harness: 'claude',
        state: 'enabled',
        matchedBy: 'id',
        pluginKey: 'jira-sync@demo-market',
        installedHere: true,
      }),
      expect.objectContaining({ harness: 'kiro', state: 'unknown', reason: 'harness-unsupported' }),
    ]);
  });

  it('updates, deletes and resets through the routes (AC4.1.1, AC4.1.3)', async () => {
    const { app } = await demoApp();
    const base = (await call(app, 'GET', '/api/v1/catalog')).body.data as CatalogView;
    const put = await call(app, 'PUT', '/api/v1/catalog/cat-demojirasync', {
      payload: {
        entry: { name: 'jira-sync', tool: '지라', harnessAvailability: { claude: true } },
        baseUpdatedAt: base.updatedAt,
      },
    });
    expect(put.status).toBe(200);
    const saved = (await call(app, 'GET', '/api/v1/catalog')).body.data as CatalogView;
    expect(saved.isDemoBase).toBe(false);
    expect(saved.entries.find((e) => e.catalogId === 'cat-demojirasync')?.docLink).toBeNull();
    const del = await call(
      app,
      'DELETE',
      `/api/v1/catalog/cat-demoslackdig?baseUpdatedAt=${enc(saved.updatedAt!)}`,
    );
    expect(del.status).toBe(204);
    const status = (await call(app, 'GET', '/api/v1/plugin-status')).body.data as PluginStatusPage;
    expect(status.entries.map((e) => e.name)).not.toContain('slack-digest');
    const reset = await call(app, 'DELETE', '/api/v1/catalog?scope=demo-section');
    expect(reset.status).toBe(200);
    expect((reset.body.data as CatalogView).entries).toHaveLength(4);
    expect((reset.body.data as CatalogView).isDemoBase).toBe(true);
  });

  it('has no route that installs, enables or applies a plugin (BR46.4, AC4.2.4)', async () => {
    const { app } = await demoApp();
    for (const [method, url] of [
      ['POST', '/api/v1/plugin-status'],
      ['PUT', '/api/v1/plugin-status'],
      ['DELETE', '/api/v1/plugin-status'],
      ['POST', '/api/v1/plugin-status/cell'],
      ['POST', '/api/v1/plugins/install'],
    ] as const) {
      const res = await call(app, method, url, method === 'DELETE' ? {} : { payload: {} });
      expect(res.status, `${method} ${url}`).toBe(404);
    }
    const routes = app.printRoutes({ commonPrefix: false });
    expect(routes).not.toMatch(/install|enable|apply/i);
  });
});
