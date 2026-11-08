// C33 GET /plugin-status?kind=aidlc and its cell (BR126, BR127.1; AC5.1.1-AC5.1.9,
// AC5.2.1-AC5.2.2, AC5.3.1-AC5.3.3, AC5.4.3), plus the two guarantees of the old path:
//   - WITHOUT kind the answer is byte-for-byte the captured fixed answer (NFR7, C33), and its
//     meta.unknownByReason keeps exactly the four UNKNOWN_REASONS keys (review M2);
//   - nothing of the adoption path runs for a queryless request (NFR1.163), so the first
//     queryless answer never pays for the judgement; concurrent first aidlc requests share one.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import type { PluginCell, PluginStatusPage } from '../../../src/shared/contracts/index.ts';
import { AIDLC_STATUS_REQUIRED_FIELDS } from '../../../src/shared/contracts/index.ts';
import { aidlcCatalogId } from '../../../src/server/u6-governance/index.ts';
import { governanceSnapshot } from '../../u6-governance/fixtures/governance-builder.ts';
import { call, enc, u6App, type U6App } from '../../u6-governance/fixtures/u6-setup.ts';
import {
  adoptionWorld,
  claudeWithPlugins,
  demoManifests,
  graphNode,
  manifest,
  pluginFolder,
  stamp,
  HANDOFF,
  PRD,
  REVIEW_KIT,
} from '../fixtures/adoption-world.ts';

const apps: U6App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

const ORDERS = 'github.com/demo-platform/orders';
const STUDIO = 'github.com/demo-platform/studio';
const INSIGHTS = 'github.com/demo-data/insights';
const BILLING = 'github.com/demo-data/billing';
const GHOST = 'github.com/demo-data/ghost';

async function world(snapshot = adoptionWorld()): Promise<U6App> {
  const a = await u6App(snapshot);
  apps.push(a);
  return a;
}

const pageOf = async (app: U6App['app'], query = '?kind=aidlc') => {
  const res = await call(app, 'GET', `/api/v1/plugin-status${query}`);
  return { res, data: res.body.data as PluginStatusPage, meta: res.body.meta! };
};

const cellsOf = (data: PluginStatusPage, projectKey: string, name: string) => {
  const row = data.rows.find((r) => r.projectKey === projectKey)!;
  const column = data.entries.findIndex((e) => e.name === name);
  return row.cells[column] ?? [];
};

describe('U16 /plugin-status?kind=aidlc columns and cells (C33)', () => {
  it('makes one column per name of the catalog and the stamps, with the C33 catalog ids', async () => {
    const { res, data } = await pageOf((await world()).app);
    expect(res.status).toBe(200);
    expect(data.entries.map((e) => e.name)).toEqual([HANDOFF, 'ghost-plugin', PRD, REVIEW_KIT]);
    expect(data.entries.map((e) => e.catalogId)).toEqual(
      [HANDOFF, 'ghost-plugin', PRD, REVIEW_KIT].map(aidlcCatalogId),
    );
    expect(data.entries[0]!.catalogId).toMatch(/^aidlc-[0-9a-f]{12}$/);
    expect(data.rows.map((r) => r.projectKey)).toEqual([BILLING, GHOST, INSIGHTS, ORDERS, STUDIO]);
  });

  it('judges the six table rows with the version and type add-ons (AC5.1.1-AC5.1.7)', async () => {
    const { data } = await pageOf((await world()).app);
    // orders: enabled through "no plugins key", composed 0.1.0 against the authored 0.2.0.
    expect(cellsOf(data, ORDERS, PRD)).toEqual([
      {
        h: 'claude',
        s: 'e',
        v: '0.1.0',
        a: '0.2.0',
        m: 'diff',
        t: 's',
        g: ['prd-doc-generate|operation'],
      },
    ]);
    // An overlay plugin: type o, no added stages.
    expect(cellsOf(data, ORDERS, HANDOFF)).toEqual([
      { h: 'claude', s: 'e', v: '0.1.0', a: '0.1.0', m: 'same', t: 'o' },
    ]);
    // In the catalog but not composed here: 미합성.
    expect(cellsOf(data, ORDERS, REVIEW_KIT)).toEqual([{ h: 'claude', s: 'n', t: 'x' }]);
    // studio: enabled through the plugins list.
    expect(cellsOf(data, STUDIO, PRD)).toEqual([
      {
        h: 'claude',
        s: 'e',
        v: '0.2.0',
        a: '0.2.0',
        m: 'same',
        t: 's',
        g: ['prd-doc-generate|operation'],
      },
    ]);
    // insights: composed but left out of the list.
    expect(cellsOf(data, INSIGHTS, PRD)).toEqual([
      {
        h: 'claude',
        s: 'c',
        v: '0.2.0',
        a: '0.2.0',
        m: 'same',
        t: 's',
        g: ['prd-doc-generate|operation'],
      },
    ]);
    // A stamp of a name no folder offers: the authored version is unknown.
    expect(cellsOf(data, GHOST, 'ghost-plugin')).toEqual([
      { h: 'claude', s: 'e', v: '9.9.9', m: 'unknown', t: '?' },
    ]);
    // A Kiro-only project: unknown with its reason, every column.
    expect(cellsOf(data, BILLING, PRD)).toEqual([{ h: 'kiro', s: 'u', r: 'hu', t: 's' }]);
    // NO CELL: ghost-plugin is neither composed in orders nor in any folder (AC5.1.7).
    expect(cellsOf(data, ORDERS, 'ghost-plugin')).toEqual([]);
  });

  it('never produces installed-* or not-offered and never looks at this computer (AC5.1.8)', async () => {
    const { res } = await pageOf((await world()).app);
    expect(res.text).not.toContain('"s":"d"');
    expect(res.text).not.toContain('"s":"x"');
    expect(res.text).not.toContain('"i":');
  });

  it('carries the FR9 adoption summary and the row summary of each project (BR127.2)', async () => {
    const { data } = await pageOf((await world()).app);
    const orders = data.rows.find((r) => r.projectKey === ORDERS)!;
    expect(orders.adoption).toEqual({
      enabled: [
        { name: HANDOFF, version: '0.1.0', versionMark: 'same', authoredVersion: '0.1.0' },
        { name: PRD, version: '0.1.0', versionMark: 'diff', authoredVersion: '0.2.0' },
      ],
      disabledCount: 0,
      unknown: false,
    });
    expect(orders.summary).toEqual({ enabled: 2, offered: 3, unknownReason: null });
    const insights = data.rows.find((r) => r.projectKey === INSIGHTS)!;
    expect(insights.adoption).toMatchObject({ enabled: [], disabledCount: 1, unknown: false });
    const billing = data.rows.find((r) => r.projectKey === BILLING)!;
    expect(billing.adoption).toEqual({ enabled: [], disabledCount: 0, unknown: true });
    expect(billing.summary.unknownReason).toBe('harness-unsupported');
    const ghost = data.rows.find((r) => r.projectKey === GHOST)!;
    expect(ghost.adoption!.enabled).toEqual([
      { name: 'ghost-plugin', version: '9.9.9', versionMark: 'unknown', authoredVersion: null },
    ]);
  });

  it('counts record-unreadable and records-disagree only in the aidlc answer (review M2)', async () => {
    const snapshot = governanceSnapshot(
      [
        {
          name: 'broken',
          harnesses: [
            claudeWithPlugins({
              stamps: [stamp(PRD, '0.2.0')],
              selection: { state: 'unreadable' },
              issues: [{ file: '.claude/tools/data/harness.json', reason: 'harness-invalid' }],
            }),
          ],
        },
        {
          name: 'disagreeing',
          harnesses: [
            claudeWithPlugins({
              stamps: [stamp(PRD, '0.2.0')],
              selection: { state: 'no-key' },
              nodes: [graphNode(PRD, { enabled: false })],
            }),
          ],
        },
      ],
      { pluginFolders: [pluginFolder('demo-plugins', demoManifests())] },
    );
    const { data, meta } = await pageOf((await world(snapshot)).app);
    const broken = data.rows.find((r) => r.projectKey.endsWith('/broken'))!;
    expect(broken.cells[data.entries.findIndex((e) => e.name === PRD)]).toEqual([
      { h: 'claude', s: 'u', r: 'ru', f: 'tools/data/harness.json', t: 's' },
    ]);
    expect(meta['unknownByReason']).toMatchObject({ 'record-unreadable': 3 });
    const issues = meta['readIssues'] as Array<{ sourceLabel: string; reason: string }>;
    expect(issues.filter((i) => i.reason === 'records-disagree')).toEqual([
      {
        sourceLabel: 'disagreeing',
        file: 'tools/data/stage-graph.json (prd-doc)',
        reason: 'records-disagree',
      },
    ]);
    expect(issues.some((i) => i.reason === 'harness-invalid')).toBe(true);
  });

  it('answers an empty page when no project has a plugin record (AC5.1.9)', async () => {
    const snapshot = governanceSnapshot([{ name: 'plain' }], { pluginFolders: [] });
    const { res, data } = await pageOf((await world(snapshot)).app);
    expect(res.status).toBe(200);
    expect(data.entries).toEqual([]);
    expect(data.rows[0]?.cells).toEqual([]);
    expect(data.rows[0]?.adoption).toEqual({ enabled: [], disabledCount: 0, unknown: true });
  });

  it('pages, filters and refuses unknown keys like the old path', async () => {
    const a = await world();
    const filtered = await pageOf(a.app, `?kind=aidlc&projectKey=${enc(ORDERS)}`);
    expect(filtered.data.rows.map((r) => r.projectKey)).toEqual([ORDERS]);
    expect(filtered.meta['page']).toEqual({ page: 1, pageSize: 50, totalRows: 1 });
    const org = await pageOf(a.app, `?kind=aidlc&orgKey=${enc('github.com/demo-data')}`);
    expect(org.data.rows).toHaveLength(3);
    for (const query of [
      `?kind=aidlc&projectKey=${enc('github.com/no/such')}`,
      `?kind=aidlc&orgKey=${enc('github.com/nobody')}`,
    ]) {
      const res = await call(a.app, 'GET', `/api/v1/plugin-status${query}`);
      expect(res.status, query).toBe(404);
      expect(res.body.error).toMatchObject({ code: 'NOT_FOUND' });
    }
    const bad = await call(a.app, 'GET', '/api/v1/plugin-status?kind=internal');
    expect(bad.status).toBe(400);
    expect(bad.body.error).toMatchObject({ code: 'INVALID_INPUT' });
    expect(bad.text).not.toContain('internal');
  });
});

describe('U16 /plugin-status/cell?kind=aidlc (C33)', () => {
  it('gives the full lines with the aidlc fields and the deciding record', async () => {
    const a = await world();
    const res = await call(
      a.app,
      'GET',
      `/api/v1/plugin-status/cell?kind=aidlc&projectKey=${enc(ORDERS)}&catalogId=${aidlcCatalogId(PRD)}`,
    );
    expect(res.status).toBe(200);
    const lines = res.body.data as PluginCell[];
    for (const line of lines)
      expect(AIDLC_STATUS_REQUIRED_FIELDS.filter((f) => !Object.hasOwn(line, f))).toEqual([]);
    expect(lines).toEqual([
      {
        projectKey: ORDERS,
        catalogId: aidlcCatalogId(PRD),
        harness: 'claude',
        state: 'enabled',
        matchedBy: null,
        pluginKey: PRD,
        installedHere: null,
        reason: null,
        reasonFile: null,
        clonesDiffer: false,
        composedVersion: '0.1.0',
        authoredVersion: '0.2.0',
        versionMark: 'diff',
        pluginType: 'stages',
        catalogPluginDir: PRD,
        addedStages: [{ slug: 'prd-doc-generate', phase: 'operation' }],
        evidence: 'harness-no-key',
      },
    ]);
  });

  it('answers 404 for a kind/id mismatch in either direction (C33)', async () => {
    const a = await world();
    for (const query of [
      // aidlc id without kind
      `?projectKey=${enc(ORDERS)}&catalogId=${aidlcCatalogId(PRD)}`,
      // internal-tool id with kind=aidlc
      `?kind=aidlc&projectKey=${enc(ORDERS)}&catalogId=cat-demojirasync`,
      `?kind=aidlc&projectKey=${enc('github.com/no/such')}&catalogId=${aidlcCatalogId(PRD)}`,
    ]) {
      const res = await call(a.app, 'GET', `/api/v1/plugin-status/cell${query}`);
      expect(res.status, query).toBe(404);
    }
  });

  it('shows the authored version and folder as unknown when two folders offer the name (Q1 A)', async () => {
    const snapshot = adoptionWorld({
      folders: [
        pluginFolder('demo-plugins', demoManifests()),
        pluginFolder('team-plugins', [manifest(PRD, '0.9.9', { pluginDir: 'team/prd-doc' })]),
      ],
    });
    const a = await world(snapshot);
    const res = await call(
      a.app,
      'GET',
      `/api/v1/plugin-status/cell?kind=aidlc&projectKey=${enc(ORDERS)}&catalogId=${aidlcCatalogId(PRD)}`,
    );
    expect((res.body.data as PluginCell[])[0]).toMatchObject({
      versionMark: 'unknown',
      authoredVersion: null,
      catalogPluginDir: null,
      composedVersion: '0.1.0',
    });
  });
});

describe('U16 the queryless answer is unchanged (C33, NFR1.163, NFR7)', () => {
  const FIXED = new URL('../fixtures/queryless-plugin-status.json', import.meta.url);

  it('is byte-identical to the captured fixed answer', async () => {
    const a = await u6App(
      governanceSnapshot([{ name: 'orders', org: 'demo-platform' }], {
        snapshotId: 'snap-fixed',
        pluginFolders: [pluginFolder('demo-plugins', demoManifests())],
      }),
    );
    apps.push(a);
    const res = await call(a.app, 'GET', '/api/v1/plugin-status');
    expect(res.status).toBe(200);
    // The capture holds readAt and snapshotId of the fixture, so the whole text is comparable.
    expect(res.text).toBe(readFileSync(FIXED, 'utf8').trimEnd());
  });

  it('keeps exactly the four unknown reasons of the old answer (review M2)', async () => {
    const a = await world();
    const res = await call(a.app, 'GET', '/api/v1/plugin-status');
    expect(Object.keys(res.body.meta!['unknownByReason'] as object)).toEqual([
      'no-harness-folder',
      'settings-unreadable',
      'unknown-harness',
      'harness-unsupported',
    ]);
    expect(res.body.meta!['readIssues']).toBeUndefined();
  });

  it('never computes the adoption fields for a queryless request (NFR1.163)', async () => {
    const a = await world();
    await call(a.app, 'GET', '/api/v1/plugin-status');
    await call(a.app, 'GET', '/api/v1/plugin-status?page=1');
    expect(a.u6.governance.aidlcBuilds).toBe(0);
    await call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc');
    expect(a.u6.governance.aidlcBuilds).toBe(1);
  });

  it('shares one computation between concurrent first aidlc requests (review M-1)', async () => {
    const a = await world();
    const answers = await Promise.all([
      call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc'),
      call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc&page=1'),
      call(
        a.app,
        'GET',
        `/api/v1/plugin-status/cell?kind=aidlc&projectKey=${enc(ORDERS)}&catalogId=${aidlcCatalogId(PRD)}`,
      ),
    ]);
    expect(answers.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(a.u6.governance.aidlcBuilds).toBe(1);
  });

  it('does not keep a failed computation on the slot (review m-2)', async () => {
    const a = await world();
    // White-box: reach the per-slot memo with a view whose snapshot cannot be prepared, then
    // ask again under the SAME slot key. A sticky rejection would replay the first failure.
    const governance = a.u6.governance as unknown as {
      aidlcOf(view: unknown): Promise<unknown>;
      view(): Promise<{ judgement: { key: string } }>;
      aidlcSlot: unknown;
    };
    const good = await governance.view();
    const key = good.judgement.key;
    const broken = { ...good, judgement: { ...good.judgement, key }, snapshot: {}, projects: [] };
    await expect(governance.aidlcOf(broken)).rejects.toThrow();
    expect(governance.aidlcSlot).toBeNull();
    await expect(governance.aidlcOf(good)).resolves.toBeDefined();
    const res = await call(a.app, 'GET', '/api/v1/plugin-status?kind=aidlc');
    expect(res.status).toBe(200);
  });
});
