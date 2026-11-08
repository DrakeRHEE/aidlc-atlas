// NFR6.163, NFR5.161, NFR11.161: the three paths that answer adoption numbers read the same
// slot field set, so the C33 page, the C33 cell and the C34 module gate can never disagree; the
// U8 organization comparison is unaffected by the new state value; the app reads only and never
// writes a record (the sample plugin and harness files keep their SHA-256 around the requests);
// the routes carry no write path; and a new snapshot drops the adoption fields with the slot.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { PLUGIN_STATES, type PluginStatusPage } from '../../../src/shared/contracts/index.ts';
import { compareOrganizations } from '../../../src/server/u8-reports-analytics/calc/org-comparison.ts';
import { aidlcCatalogId } from '../../../src/server/u6-governance/index.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { demoSnapshot } from '../../u3-hierarchy-people/fixtures/app.ts';
import { listingsOf } from '../../u6-governance/fixtures/governance-builder.ts';
import { call, enc, u6App, type U6App } from '../../u6-governance/fixtures/u6-setup.ts';
import { adoptionWorld, PRD } from '../fixtures/adoption-world.ts';

const apps: U6App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

const ORDERS = 'github.com/demo-platform/orders';

/** The sample plugin folder files and the harness plugin files of the demo workspaces. */
const WATCHED = [
  'demo/plugins/prd-doc/.aidlc-plugin/plugin.json',
  'demo/plugins/design-handoff/.aidlc-plugin/plugin.json',
  'demo/plugins/review-kit/.aidlc-plugin/plugin.json',
  'demo/workspaces/orders/.claude/tools/data/harness.json',
  'demo/workspaces/orders/.claude/tools/data/stage-graph.json',
  'demo/workspaces/orders/.claude/tools/data/plugin-compose-prd-doc.json',
  'demo/workspaces/insights/.claude/tools/data/harness.json',
  'demo/workspaces/studio/.claude/tools/data/plugin-compose-prd-doc.json',
];

const hashes = (): Record<string, string> =>
  Object.fromEntries(
    WATCHED.map((rel) => [
      rel,
      createHash('sha256')
        .update(readFileSync(join(APP_ROOT, rel)))
        .digest('hex'),
    ]),
  );

describe('U16 the three adoption paths agree (NFR6.163)', () => {
  it('gives the same enabled plugins on the page, in the cell and through the module gate', async () => {
    const a = await u6App(adoptionWorld());
    apps.push(a);
    const page = (await call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc')).body
      .data as PluginStatusPage;
    const summary = await a.u6.governance.aidlcAdoption('snap-u16');
    expect(summary.snapshotId).toBe('snap-u16');
    expect(summary.plugins).toEqual(page.entries.map((e) => e.name));
    for (const row of page.rows) {
      const project = summary.projects.find((p) => p.projectKey === row.projectKey)!;
      expect(project.enabled, row.projectKey).toEqual(row.adoption!.enabled.map((e) => e.name));
      expect(project.unknown, row.projectKey).toBe(row.adoption!.unknown);
      expect(project.orgKey).toBe(row.orgKey);
    }
    // The cell answer of one column says the same as that column of the page.
    const cell = (
      await call(
        a.app,
        'GET',
        `/api/v1/plugin-status/cell?kind=aidlc&projectKey=${enc(ORDERS)}&catalogId=${aidlcCatalogId(PRD)}`,
      )
    ).body.data as Array<{ state: string; composedVersion: string | null }>;
    const column = page.entries.findIndex((e) => e.name === PRD);
    const pageCell = page.rows.find((r) => r.projectKey === ORDERS)!.cells[column]!;
    expect(cell.map((c) => c.state)).toEqual(['enabled']);
    expect(cell[0]!.composedVersion).toBe(pageCell[0]!.v);
  });

  it('refuses a snapshot that is no longer current with the existing 409 (C34)', async () => {
    const a = await u6App(adoptionWorld());
    apps.push(a);
    await expect(a.u6.governance.aidlcAdoption('snap-gone')).rejects.toMatchObject({
      statusCode: 409,
      code: 'READ_IN_PROGRESS',
    });
  });

  it('drops the adoption fields with the slot when the snapshot changes', async () => {
    const a = await u6App(adoptionWorld());
    apps.push(a);
    await call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc');
    expect(a.u6.governance.aidlcBuilds).toBe(1);
    a.store.set(adoptionWorld({ snapshotId: 'snap-u16-next' }));
    const next = await call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc');
    expect(next.status).toBe(200);
    expect(next.body.meta!['snapshotId']).toBe('snap-u16-next');
    expect(a.u6.governance.aidlcBuilds).toBe(2);
  });
});

describe('U16 leaves the U8 organization comparison alone (BR127.2 review M4)', () => {
  it('counts the internal-tool states as before and never sees composed-disabled', async () => {
    const a = await u6App(adoptionWorld());
    apps.push(a);
    // The internal-tool judgement is built by the queryless path; the aidlc fields are separate.
    await call(a.app, 'GET', '/api/v1/plugin-status');
    await call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc');
    const judgement = a.u6.governance.cachedJudgement!;
    const states = [...judgement.states].map((code) => PLUGIN_STATES[code]);
    expect(states).not.toContain('composed-disabled');
    const listings = listingsOf(a.store.get());
    const result = compareOrganizations({
      intents: [],
      orgs: listings.map((l) => ({ orgKey: l.orgKey, orgName: l.orgName })),
      orgOfProject: new Map(listings.map((l) => [l.projectKey, l.orgKey])),
      judgement: {
        entries: judgement.entries.map((e) => e.catalogId),
        projects: new Map(
          [...judgement.projects].map(([key, p]) => [
            key,
            { lines: p.lines.map((l) => l.harness), base: p.base },
          ]),
        ),
        states: judgement.states,
      },
      now: Date.parse('2026-11-08T00:00:00Z'),
    });
    expect(result.rows.every((r) => r.pluginLinesCounted >= 0)).toBe(true);
    expect(result.rows.map((r) => r.pluginAdoptionRate)).toEqual([0, 0]);
  });
});

describe('U16 reads only (NFR5.161)', () => {
  it('leaves every sample plugin and harness file untouched around the three requests', async () => {
    const a = await u6App(await demoSnapshot('demo'));
    apps.push(a);
    const before = hashes();
    const catalog = await call(a.app, 'GET', '/api/v1/aidlc-plugins');
    const status = await call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc');
    const page = status.body.data as PluginStatusPage;
    const first = page.entries[0]!.catalogId;
    const cell = await call(
      a.app,
      'GET',
      `/api/v1/plugin-status/cell?kind=aidlc&projectKey=${enc(ORDERS)}&catalogId=${first}`,
    );
    expect([catalog.status, status.status, cell.status]).toEqual([200, 200, 200]);
    expect(hashes()).toEqual(before);
  });

  it('registers the aidlc paths as GET only (security-design.md 3a)', async () => {
    const a = await u6App(adoptionWorld());
    apps.push(a);
    const routes = a.app.printRoutes({ commonPrefix: false });
    const aidlcLines = routes
      .split('\n')
      .filter((l) => l.includes('aidlc-plugins') || l.includes('plugin-status'));
    expect(aidlcLines.length).toBeGreaterThan(0);
    for (const line of aidlcLines) {
      expect(line, line).not.toMatch(/POST|PUT|DELETE|PATCH/);
    }
    expect(routes).toMatch(/aidlc-plugins \(GET/);
  });
});
