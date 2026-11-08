// C32 GET /aidlc-plugins (BR125.1, BR125.2; AC4.1.3-AC4.1.6, AC4.2.1-AC4.2.3): the folders and
// their manifests, same-name plugins of two folders both listed, the answer-layer limits, the
// read-issue box with its 50 cap, and the empty states (no source, an empty folder, a folder
// that failed to read).
import { afterEach, describe, expect, it } from 'vitest';
import {
  AIDLC_PLUGIN_REQUIRED_FIELDS,
  MAX_AIDLC_DESCRIPTION_LENGTH,
  MAX_AIDLC_NAME_LENGTH,
  type AidlcPluginCatalog,
  type PluginFolderRecord,
} from '../../../src/shared/contracts/index.ts';
import { call, u6App, type U6App } from '../../u6-governance/fixtures/u6-setup.ts';
import {
  adoptionWorld,
  demoManifests,
  manifest,
  pluginFolder,
  HANDOFF,
  PRD,
  REVIEW_KIT,
} from '../fixtures/adoption-world.ts';

const apps: U6App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

const missing = (item: object, fields: readonly string[]) =>
  fields.filter((f) => !Object.hasOwn(item, f));

async function catalogOf(folders?: readonly PluginFolderRecord[]) {
  const a = await u6App(adoptionWorld(folders ? { folders } : {}));
  apps.push(a);
  const res = await call(a.app, 'GET', '/api/v1/aidlc-plugins');
  return { res, data: res.body.data as AidlcPluginCatalog, meta: res.body.meta! };
}

describe('U16 /aidlc-plugins (C32)', () => {
  it('lists every folder and manifest with the C32 fields and the FR5.4 type', async () => {
    const { res, data, meta } = await catalogOf();
    expect(res.status).toBe(200);
    expect(missing(data, AIDLC_PLUGIN_REQUIRED_FIELDS.AidlcPluginCatalog)).toEqual([]);
    expect(missing(meta, AIDLC_PLUGIN_REQUIRED_FIELDS.AidlcCatalogMetaExtra)).toEqual([]);
    expect(data.folders).toEqual([
      { sourceId: 'plugin-demo-plugins', label: 'demo-plugins', sample: false, pluginCount: 3 },
    ]);
    for (const p of data.plugins)
      expect(missing(p, AIDLC_PLUGIN_REQUIRED_FIELDS.AidlcPluginView)).toEqual([]);
    expect(data.plugins.map((p) => [p.name, p.version, p.pluginType])).toEqual([
      [PRD, '0.2.0', 'stages'],
      [HANDOFF, '0.1.0', 'overlays'],
      [REVIEW_KIT, '0.3.1', 'other'],
    ]);
    expect(data.plugins[0]).toMatchObject({
      sourceLabel: 'demo-plugins',
      authorName: 'Demo Plugin Team',
      dependencies: ['core'],
      contributionKeys: ['stages'],
      addedStages: [{ slug: 'prd-doc-generate', phase: 'operation' }],
      truncated: false,
    });
    expect(data.plugins[1]?.overlayTargets).toEqual([
      { phase: 'inception', target: 'refined-mockups' },
    ]);
    expect(res.body.meta!['readIssues']).toEqual([]);
    expect(res.body.meta!['readIssuesTruncated']).toBe(false);
  });

  it('lists a name that is in two folders twice, each with its own folder (BR125.1)', async () => {
    const { data } = await catalogOf([
      pluginFolder('demo-plugins', demoManifests()),
      pluginFolder('team-plugins', [
        manifest(PRD, '0.9.9', { pluginDir: 'team/prd-doc', folderName: 'prd-doc-fork' }),
      ]),
    ]);
    const prd = data.plugins.filter((p) => p.name === PRD);
    expect(prd).toHaveLength(2);
    expect(prd.map((p) => [p.sourceLabel, p.version, p.folderName])).toEqual([
      ['demo-plugins', '0.2.0', PRD],
      ['team-plugins', '0.9.9', 'prd-doc-fork'],
    ]);
    expect(data.folders.map((f) => f.pluginCount)).toEqual([3, 1]);
  });

  it('cuts over-long texts at the answer limits and says so (C30/C32)', async () => {
    const { data } = await catalogOf([
      pluginFolder('long-plugins', [
        manifest('n'.repeat(MAX_AIDLC_NAME_LENGTH + 10), '0.1.0', {
          description: 'd'.repeat(MAX_AIDLC_DESCRIPTION_LENGTH + 5),
        }),
      ]),
    ]);
    const plugin = data.plugins[0]!;
    expect(plugin.name).toHaveLength(MAX_AIDLC_NAME_LENGTH);
    expect(plugin.description).toHaveLength(MAX_AIDLC_DESCRIPTION_LENGTH);
    expect(plugin.truncated).toBe(true);
  });

  it('keeps a failed or empty folder in the list and carries at most 50 read issues', async () => {
    const many = Array.from({ length: 60 }, (_, i) => ({
      file: `broken-${i}/.aidlc-plugin/plugin.json`,
      reason: 'manifest-invalid-json' as const,
    }));
    const { data, meta } = await catalogOf([
      pluginFolder('demo-plugins', demoManifests(), { issues: many }),
      pluginFolder('empty-plugins', []),
      pluginFolder('gone-plugins', [], {
        status: 'failed',
        issues: [{ file: '.', reason: 'folder-unreadable' }],
      }),
    ]);
    expect(data.folders.map((f) => [f.label, f.pluginCount])).toEqual([
      ['demo-plugins', 3],
      ['empty-plugins', 0],
      ['gone-plugins', 0],
    ]);
    // The other folders' plugins still show (BR125.2).
    expect(data.plugins).toHaveLength(3);
    const issues = meta['readIssues'] as Array<{ sourceLabel: string; reason: string }>;
    expect(issues).toHaveLength(50);
    expect(meta['readIssuesTruncated']).toBe(true);
    expect(issues[0]).toMatchObject({
      sourceLabel: 'demo-plugins',
      reason: 'manifest-invalid-json',
    });
  });

  it('answers empty folders and plugins when no plugin-folder source is registered (BR125.2)', async () => {
    const { res, data, meta } = await catalogOf([]);
    expect(res.status).toBe(200);
    expect(data).toEqual({ folders: [], plugins: [] });
    expect(meta['readIssues']).toEqual([]);
    expect(meta['snapshotId']).toBe('snap-u16');
  });

  it('is a GET-only path: no write route installs or composes anything (FR5.6)', async () => {
    const a = await u6App(adoptionWorld());
    apps.push(a);
    for (const method of ['POST', 'PUT', 'DELETE'] as const) {
      const res = await call(a.app, method, '/api/v1/aidlc-plugins', { payload: {} });
      expect(res.status, method).toBe(404);
    }
    const routes = a.app.printRoutes({ commonPrefix: false });
    expect(routes).toContain('aidlc-plugins');
    expect(routes).not.toMatch(/install|compose|enable|apply/i);
  });
});
