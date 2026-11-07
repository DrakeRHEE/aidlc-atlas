// U15 shared shapes (C30, C31, BR112.1, NFR7.151): the required field lists follow the typed
// shapes, an earlier HarnessRecord without the new optional fields stays valid, the reason
// codes are the contract's, and the source id pattern takes the new plugin- prefix only.
import { describe, expect, it } from 'vitest';
import {
  PLUGIN_CONTRIBUTION_KEYS,
  PLUGIN_READ_ISSUE_REASONS,
  PLUGIN_RECORD_REQUIRED_FIELDS,
  SOURCE_ID_PATTERN,
  SOURCE_REQUIRED_FIELDS,
  UNREADABLE_REASONS,
  type HarnessPluginSelection,
  type HarnessRecord,
  type PluginComposeStamp,
  type PluginFolderRecord,
  type PluginManifestRecord,
  type PluginReadIssue,
  type PluginStageNode,
  type Source,
} from '../../../src/shared/contracts/index.ts';
import { harness } from '../../u6-governance/fixtures/governance-builder.ts';

const manifest: PluginManifestRecord = {
  pluginDir: 'prd-doc',
  folderName: 'prd-doc',
  name: 'prd-doc',
  version: '0.2.0',
  description: null,
  authorName: null,
  dependencies: ['core'],
  contributionKeys: ['stages'],
  addedStages: [{ slug: 'prd-doc-generate', phase: 'operation' }],
  overlayTargets: [],
};
const issue: PluginReadIssue = {
  file: 'broken-plugin/.aidlc-plugin/plugin.json',
  reason: 'manifest-invalid-json',
};
const folder: PluginFolderRecord = {
  sourceId: 'demo:plugins',
  label: 'plugins',
  sample: true,
  status: 'ok',
  plugins: [manifest],
  issues: [issue],
};
const stamp: PluginComposeStamp = {
  stampFile: 'tools/data/plugin-compose-prd-doc.json',
  name: 'prd-doc',
  version: '0.1.0',
  sourceHash: 'sha256:00',
};
const node: PluginStageNode = {
  nodeKey: 'demo:orders|.claude|prd-doc-generate',
  slug: 'prd-doc-generate',
  plugin: 'prd-doc',
  name: 'PRD',
  phase: 'operation',
  leadAgent: null,
  produces: [],
  scopes: [],
  enabled: true,
};
const selection: HarnessPluginSelection = { state: 'no-key' };

describe('U15 plugin record contracts (C30)', () => {
  it('lists every required field of each new shape, all present on a typed value', () => {
    const values: Record<keyof typeof PLUGIN_RECORD_REQUIRED_FIELDS, object> = {
      PluginFolderRecord: folder,
      PluginManifestRecord: manifest,
      PluginComposeStamp: stamp,
      HarnessPluginSelection: selection,
      PluginStageNode: node,
      PluginReadIssue: issue,
    };
    for (const [shape, fields] of Object.entries(PLUGIN_RECORD_REQUIRED_FIELDS)) {
      const value = values[shape as keyof typeof values] as Record<string, unknown>;
      expect(fields.length).toBeGreaterThan(0);
      for (const field of fields) expect(value, `${shape}.${field}`).toHaveProperty(field);
    }
    expect(PLUGIN_RECORD_REQUIRED_FIELDS.PluginFolderRecord).toEqual([
      'sourceId',
      'label',
      'sample',
      'status',
      'plugins',
      'issues',
    ]);
  });

  it('keeps an earlier harness record without the new optional fields valid (NFR7.151)', () => {
    const earlier: HarnessRecord = harness('.claude');
    expect(earlier.composeStamps).toBeUndefined();
    expect(earlier.pluginSelection).toBeUndefined();
    expect(Object.keys(earlier)).toEqual([
      'harness',
      'harnessDir',
      'stamp',
      'stampHistory',
      'enabledPlugins',
      'disabledPlugins',
      'selectedPlugins',
      'installedHere',
    ]);
    const filled: HarnessRecord = {
      ...earlier,
      composeStamps: [stamp],
      pluginSelection: { state: 'list', plugins: ['aidlc'] },
      pluginStageNodes: [node],
      pluginRecordIssues: [],
    };
    expect(filled.pluginSelection?.plugins).toEqual(['aidlc']);
  });

  it('uses the contract reason codes and the eight fixed contribution keys in order', () => {
    expect(PLUGIN_READ_ISSUE_REASONS).toEqual([
      'manifest-invalid-json',
      'manifest-missing-field',
      'manifest-too-large',
      'contribution-invalid',
      'symlink-outside-root',
      'folder-unreadable',
      'compose-invalid',
      'graph-invalid',
      'harness-invalid',
      'records-disagree',
    ]);
    expect(PLUGIN_CONTRIBUTION_KEYS).toEqual([
      'stages',
      'overlays',
      'agents',
      'scopes',
      'sensors',
      'knowledge',
      'tools',
      'memory',
    ]);
    // The reader's own reasons stay countable (BR111.1); unsafe-path is added separately.
    expect(UNREADABLE_REASONS).toEqual(
      expect.arrayContaining(['too-large', 'invalid-json', 'too-many-files']),
    );
    expect(UNREADABLE_REASONS).not.toContain('unsafe-path');
  });
});

describe('U15 source contracts (C31)', () => {
  it('takes plugin- ids and still takes local- and git- ids', () => {
    expect(SOURCE_ID_PATTERN.test('plugin-0123456789ab')).toBe(true);
    expect(SOURCE_ID_PATTERN.test('local-0123456789ab')).toBe(true);
    expect(SOURCE_ID_PATTERN.test('git-0123456789ab')).toBe(true);
  });

  it('refuses the sample id, other prefixes and malformed digits', () => {
    for (const id of [
      'demo:plugins',
      'plugins-0123456789ab',
      'plugin-0123456789a',
      'plugin-0123456789abc',
      'plugin-0123456789AB',
      'PLUGIN-0123456789ab',
      'xplugin-0123456789ab',
    ]) {
      expect(SOURCE_ID_PATTERN.test(id), id).toBe(false);
    }
  });

  it('keeps every C3 required Source field and adds sample only as an optional field', () => {
    const row: Source = {
      sourceId: 'plugin-0123456789ab',
      kind: 'plugin-folder',
      location: '/x',
      tokenEnvVar: null,
      projectKey: null,
      role: null,
      status: 'not-read-yet',
      failureReason: null,
      failureMessage: null,
      lastReadAt: null,
      registeredAt: '2026-11-07T00:00:00.000Z',
    };
    expect(Object.keys(row)).toEqual([...SOURCE_REQUIRED_FIELDS]);
    expect(SOURCE_REQUIRED_FIELDS).not.toContain('sample');
    expect({ ...row, sample: true }.sample).toBe(true);
  });
});
