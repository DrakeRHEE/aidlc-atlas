// U15 harness plugin files (BR110.1-BR110.5, BR111.2; NFR1.153, NFR1.157, NFR6.151): compose
// stamps, the harness.json selection from the one existing read, the plugin nodes of the stage
// graph, and nothing read outside the Claude Code harness. Real temporary workspaces.
import { symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  MAX_COMPOSE_STAMP_BYTES,
  MAX_COMPOSE_STAMPS,
  MAX_STAGE_GRAPH_BYTES,
  readSources,
  type HarnessRecord,
  type ReadOptions,
} from '../../../src/server/record-reader/index.ts';
import { isHarnessPluginFile } from '../../../src/server/record-reader/index.ts';
import {
  claudeWorkspace,
  countingFs,
  graphNode,
  readOne,
  removeDir,
  stampJson,
  tempDir,
  workspaceSource,
  writeFiles,
} from '../fixtures/plugins.ts';

let tmp: string;
beforeEach(() => {
  tmp = tempDir();
});
afterEach(() => removeDir(tmp));

async function readHarness(root: string, options: ReadOptions = {}, dir = '.claude') {
  const result = await readOne(workspaceSource(root), options);
  if (result.status !== 'ok' || result.resultKind === 'plugin-folder') {
    throw new Error(`expected a workspace: ${JSON.stringify(result)}`);
  }
  const harness = result.workspace.harnesses?.find((h) => h.harnessDir === dir);
  return { result, harness: harness as HarnessRecord };
}

const issuesOf = (r: { issues: readonly { filePath: string; reason: string }[] }) =>
  r.issues.map((i) => [i.filePath, i.reason]);

describe('compose stamps (BR110.2)', () => {
  it('reads every stamp by its name field, sorted by name, with a harness-relative stampFile', async () => {
    const root = claudeWorkspace(tmp, 'ws', {
      'plugin-compose-prd-doc.json': stampJson('prd-doc', '0.1.0', 'sha256:aa'),
      'plugin-compose-old-file-name.json': stampJson('design-handoff', '0.1.0', 'sha256:bb'),
      'plugin-owned-prd-doc.json': '{"files":[]}',
      'aidlc-stamp.json': '{"frameworkVersion":"2.11.2"}',
    });
    const { harness, result } = await readHarness(root);
    expect(harness.composeStamps).toEqual([
      {
        stampFile: 'tools/data/plugin-compose-old-file-name.json',
        name: 'design-handoff',
        version: '0.1.0',
        sourceHash: 'sha256:bb',
      },
      {
        stampFile: 'tools/data/plugin-compose-prd-doc.json',
        name: 'prd-doc',
        version: '0.1.0',
        sourceHash: 'sha256:aa',
      },
    ]);
    expect(harness.pluginRecordIssues).toEqual([]);
    expect(result.issues).toEqual([]);
  });

  it('skips each broken stamp with one issue and keeps the good one (NFR6.151)', async () => {
    const root = claudeWorkspace(tmp, 'ws', {
      'plugin-compose-a.json': '{ broken',
      'plugin-compose-b.json': JSON.stringify({ name: 'b', version: '1.0.0' }),
      'plugin-compose-c.json': JSON.stringify({
        name: 'c',
        version: '1',
        sourceHash: 'x'.repeat(MAX_COMPOSE_STAMP_BYTES),
      }),
      'plugin-compose-d.json': stampJson('d'),
    });
    const { harness, result } = await readHarness(root);
    expect(harness.composeStamps?.map((s) => s.name)).toEqual(['d']);
    expect(issuesOf(result)).toEqual([
      ['.claude/tools/data/plugin-compose-a.json', 'invalid-json'],
      ['.claude/tools/data/plugin-compose-b.json', 'unsupported-format'],
      ['.claude/tools/data/plugin-compose-c.json', 'too-large'],
    ]);
    expect(harness.pluginRecordIssues?.map((i) => i.reason)).toEqual([
      'compose-invalid',
      'compose-invalid',
      'compose-invalid',
    ]);
  });

  it('reads the first 200 stamps by file name and adds one too-many-files issue', async () => {
    const data: Record<string, string> = {};
    for (let i = 0; i <= MAX_COMPOSE_STAMPS; i += 1) {
      const name = `p${String(i).padStart(3, '0')}`;
      data[`plugin-compose-${name}.json`] = stampJson(name);
    }
    const { harness, result } = await readHarness(claudeWorkspace(tmp, 'ws', data));
    expect(harness.composeStamps).toHaveLength(MAX_COMPOSE_STAMPS);
    expect(issuesOf(result)).toEqual([['.claude/tools/data', 'too-many-files']]);
    expect(harness.pluginRecordIssues).toEqual([
      { file: '.claude/tools/data', reason: 'compose-invalid' },
    ]);
  });

  it('refuses a stamp linked outside the workspace with one unsafe-path issue', async () => {
    const root = claudeWorkspace(tmp, 'ws', { 'harness.json': '{}' });
    writeFiles(tmp, { 'elsewhere/stamp.json': stampJson('evil') });
    symlinkSync(
      join(tmp, 'elsewhere', 'stamp.json'),
      join(root, '.claude/tools/data/plugin-compose-evil.json'),
    );
    const { harness, result } = await readHarness(root);
    expect(harness.composeStamps).toEqual([]);
    expect(issuesOf(result)).toEqual([
      ['.claude/tools/data/plugin-compose-evil.json', 'unsafe-path'],
    ]);
    expect(harness.pluginRecordIssues?.[0]?.reason).toBe('symlink-outside-root');
  });
});

describe('harness.json selection (BR110.3)', () => {
  it('tells absent-file, no-key and list apart', async () => {
    const absent = await readHarness(claudeWorkspace(tmp, 'absent', {}));
    expect(absent.harness.pluginSelection).toEqual({ state: 'absent-file' });
    const noKey = await readHarness(
      claudeWorkspace(tmp, 'nokey', { 'harness.json': '{"schemaVersion":1}' }),
    );
    expect(noKey.harness.pluginSelection).toEqual({ state: 'no-key' });
    const list = await readHarness(
      claudeWorkspace(tmp, 'list', { 'harness.json': '{"plugins":["aidlc",5,"prd-doc"]}' }),
    );
    expect(list.harness.pluginSelection).toEqual({ state: 'list', plugins: ['aidlc', 'prd-doc'] });
    expect(list.harness.selectedPlugins).toEqual(['aidlc', 'prd-doc']);
    const empty = await readHarness(
      claudeWorkspace(tmp, 'empty', { 'harness.json': '{"plugins":[]}' }),
    );
    expect(empty.harness.pluginSelection).toEqual({ state: 'list', plugins: [] });
    for (const r of [absent, noKey, list, empty]) expect(r.result.issues).toEqual([]);
  });

  it('is unreadable with exactly one issue for broken JSON, a non-object and a non-list plugins', async () => {
    const broken = await readHarness(claudeWorkspace(tmp, 'broken', { 'harness.json': '{ nope' }));
    expect(broken.harness.pluginSelection).toEqual({ state: 'unreadable' });
    // Today's single unreadable-file issue stays the only one.
    expect(issuesOf(broken.result)).toEqual([
      ['.claude/tools/data/harness.json', 'unreadable-file'],
    ]);
    expect(broken.harness.pluginRecordIssues).toEqual([
      { file: '.claude/tools/data/harness.json', reason: 'harness-invalid' },
    ]);
    for (const [name, text] of [
      ['array', '["aidlc"]'],
      ['nonlist', '{"plugins":"aidlc"}'],
    ] as const) {
      const r = await readHarness(claudeWorkspace(tmp, name, { 'harness.json': text }));
      expect(r.harness.pluginSelection).toEqual({ state: 'unreadable' });
      expect(issuesOf(r.result)).toEqual([
        ['.claude/tools/data/harness.json', 'unsupported-format'],
      ]);
      expect(r.harness.pluginRecordIssues?.map((i) => i.reason)).toEqual(['harness-invalid']);
    }
  });
});

describe('stage graph (BR110.4)', () => {
  it('keeps only nodes with a plugin field, with enabled, leadAgent and a node key', async () => {
    const nodes = [
      { slug: 'requirements-analysis', name: 'Requirements', phase: 'inception' },
      graphNode({}),
      graphNode({
        slug: 'prd-doc-review',
        name: 'PRD Review',
        enabled: false,
        lead_agent: undefined,
      }),
      graphNode({ slug: 'prd-doc-bad', phase: 7 }),
      graphNode({ slug: 'prd-doc-empty', plugin: '' }),
      'not a node',
    ];
    const root = claudeWorkspace(tmp, 'ws', { 'stage-graph.json': JSON.stringify(nodes) });
    const { harness, result } = await readHarness(root);
    expect(harness.pluginStageNodes).toEqual([
      {
        nodeKey: 'demo:ws|.claude|prd-doc-generate',
        slug: 'prd-doc-generate',
        plugin: 'prd-doc',
        name: 'PRD Document Generation',
        phase: 'operation',
        leadAgent: 'aidlc-product-agent',
        produces: ['prd-doc-prd-document'],
        scopes: ['feature', 'mvp'],
        enabled: true,
      },
      expect.objectContaining({ slug: 'prd-doc-review', enabled: false, leadAgent: null }),
    ]);
    // A single bad node is skipped without an issue.
    expect(result.issues).toEqual([]);
  });

  it('gives no nodes and one issue for a graph that is not a list or is over 2 MB', async () => {
    const notList = await readHarness(
      claudeWorkspace(tmp, 'a', { 'stage-graph.json': '{"nodes":[]}' }),
    );
    expect(notList.harness.pluginStageNodes).toEqual([]);
    expect(issuesOf(notList.result)).toEqual([
      ['.claude/tools/data/stage-graph.json', 'unsupported-format'],
    ]);
    expect(notList.harness.pluginRecordIssues).toEqual([
      { file: '.claude/tools/data/stage-graph.json', reason: 'graph-invalid' },
    ]);
    const big = `[${JSON.stringify(graphNode({ name: 'x'.repeat(MAX_STAGE_GRAPH_BYTES) }))}]`;
    const tooLarge = await readHarness(claudeWorkspace(tmp, 'b', { 'stage-graph.json': big }));
    expect(tooLarge.harness.pluginStageNodes).toEqual([]);
    expect(issuesOf(tooLarge.result)).toEqual([
      ['.claude/tools/data/stage-graph.json', 'too-large'],
    ]);
  });

  it('parses no stamp or graph again on the second read of unchanged files (NFR1.153)', async () => {
    const root = claudeWorkspace(tmp, 'ws', {
      'plugin-compose-prd-doc.json': stampJson('prd-doc'),
      'plugin-compose-broken.json': '{',
      'stage-graph.json': JSON.stringify([graphNode({})]),
    });
    const fs = countingFs();
    const source = workspaceSource(root);
    const first = await readSources([source], { fsFor: () => fs });
    const opened = fs.opens.filter((p) => p.includes('tools/data')).length;
    expect(opened).toBe(3);
    const second = await readSources([source], { fsFor: () => fs, state: first.state! });
    expect(fs.opens.filter((p) => p.includes('tools/data')).length).toBe(opened);
    const harnessOf = (o: typeof first) => {
      const r = o.results[0];
      return r?.status === 'ok' && r.resultKind !== 'plugin-folder'
        ? r.workspace.harnesses?.[0]
        : undefined;
    };
    expect(harnessOf(second)?.composeStamps).toEqual(harnessOf(first)?.composeStamps);
    expect(harnessOf(second)?.pluginStageNodes).toEqual(harnessOf(first)?.pluginStageNodes);
    expect(second.results[0]?.issues).toEqual(first.results[0]?.issues);
  });
});

describe('harness scope (BR110.1, NFR1.157)', () => {
  it('reads no plugin file outside .claude: a .kiro harness gets empty lists and absent-file', async () => {
    const root = claudeWorkspace(
      tmp,
      'ws',
      {
        'plugin-compose-prd-doc.json': stampJson('prd-doc'),
        'stage-graph.json': JSON.stringify([graphNode({})]),
        'harness.json': '{"plugins":"not a list"}',
      },
      '.kiro',
    );
    const fs = countingFs();
    const { harness, result } = await readHarness(root, { fsFor: () => fs }, '.kiro');
    expect(harness).toMatchObject({
      composeStamps: [],
      pluginSelection: { state: 'absent-file' },
      pluginStageNodes: [],
      pluginRecordIssues: [],
    });
    expect(fs.opens.some((p) => p.includes('plugin-compose') || p.includes('stage-graph'))).toBe(
      false,
    );
    // Another harness's harness.json keeps today's rule: no new issue.
    expect(result.issues).toEqual([]);
    expect(isHarnessPluginFile('.kiro/tools/data/harness.json')).toBe(false);
    expect(isHarnessPluginFile('.claude/tools/data/harness.json')).toBe(true);
    expect(isHarnessPluginFile('.claude/tools/data/plugin-compose-x.json')).toBe(true);
    expect(isHarnessPluginFile('.claude/tools/data/sub/plugin-compose-x.json')).toBe(false);
  });
});
