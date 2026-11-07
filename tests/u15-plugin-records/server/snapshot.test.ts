// U15 snapshot (BR107.5, BR111.1, BR112.1, BR113.1; NFR6.153, NFR6.155, NFR2.157,
// NFR7.151): pluginFolders, no role / project key / workspace count for plugin folder sources,
// the unreadable record formula (one table, first and second read), the sample source in demo
// mode and the read summary log line.
import { mkdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import type { Logger } from 'pino';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { logReadSummary } from '../../../src/server/main.ts';
import {
  isHarnessPluginFile,
  readSources,
  type SourceInput,
} from '../../../src/server/record-reader/index.ts';
import { snapshotFromOutcome } from '../../../src/server/snapshot/load.ts';
import {
  DEMO_PLUGINS_SOURCE_ID,
  listDemoSources,
} from '../../../src/server/u1-walking-skeleton/demo-sources.ts';
import {
  claudeWorkspace,
  graphNode,
  pluginSource,
  removeDir,
  stageMd,
  stampJson,
  tempDir,
  workspaceSource,
  writeFiles,
  writePlugin,
} from '../fixtures/plugins.ts';

let tmp: string;
let plugins: string;
let workspace: string;
beforeEach(() => {
  tmp = tempDir();
  plugins = join(tmp, 'plugins');
  writePlugin(plugins, 'prd-doc', {
    version: '0.2.0',
    stages: { 'operation/a.md': stageMd('prd-doc-a') },
  });
  writePlugin(plugins, 'review-kit', { version: '0.3.1' });
  workspace = claudeWorkspace(tmp, 'ws', {
    'plugin-compose-prd-doc.json': stampJson('prd-doc'),
    'harness.json': '{"plugins":["aidlc","prd-doc"]}',
    'stage-graph.json': JSON.stringify([graphNode({})]),
  });
});
afterEach(() => removeDir(tmp));

const sourcesOf = (pluginLocation = plugins): SourceInput[] => [
  { sourceId: 'local-aaaaaaaaaaaa', kind: 'local', location: workspace },
  pluginSource(pluginLocation),
];

async function snapshotOf(sources: readonly SourceInput[], mode: 'real' | 'demo' = 'real') {
  const outcome = await readSources(sources, { claudeHome: join(tmp, 'home') });
  return { outcome, ...snapshotFromOutcome(outcome, { dataMode: mode }) };
}

describe('snapshot shape (BR107.5, BR112.1)', () => {
  it('carries one plugin folder record and keeps the source out of roles, keys and workspaces', async () => {
    const { snapshot, roles, projectKeys } = await snapshotOf(sourcesOf());
    expect(snapshot.pluginFolders).toEqual([
      expect.objectContaining({
        sourceId: 'plugin-0123456789ab',
        label: 'plugins',
        sample: false,
        status: 'ok',
        issues: [],
      }),
    ]);
    expect(snapshot.pluginFolders?.[0]?.plugins.map((p) => [p.name, p.version])).toEqual([
      ['prd-doc', '0.2.0'],
      ['review-kit', '0.3.1'],
    ]);
    expect(snapshot.sources.find((s) => s.kind === 'plugin-folder')).toEqual({
      sourceId: 'plugin-0123456789ab',
      kind: 'plugin-folder',
      status: 'ok',
      failureReason: null,
      role: null,
      projectKey: null,
      durationMs: expect.any(Number),
      spaceCount: 0,
      intentCount: 0,
    });
    expect(roles.has('plugin-0123456789ab')).toBe(false);
    expect(projectKeys.has('plugin-0123456789ab')).toBe(false);
    expect(snapshot.workspaceCount).toBe(1);
    expect(snapshot.workspaces.map((w) => w.sourceId)).toEqual(['local-aaaaaaaaaaaa']);
    expect(snapshot.projects).toHaveLength(1);
    const harness = snapshot.workspaces[0]?.harnesses?.[0];
    expect(harness?.pluginSelection).toEqual({ state: 'list', plugins: ['aidlc', 'prd-doc'] });
    expect(harness?.composeStamps?.map((s) => s.name)).toEqual(['prd-doc']);
    expect(harness?.pluginStageNodes?.map((n) => n.slug)).toEqual(['prd-doc-generate']);
  });

  it('shows a missing plugin folder as failed with folder-unreadable, outside Snapshot.issues', async () => {
    const { snapshot } = await snapshotOf(sourcesOf(join(tmp, 'gone')));
    expect(snapshot.pluginFolders).toEqual([
      {
        sourceId: 'plugin-0123456789ab',
        label: 'gone',
        sample: false,
        status: 'failed',
        plugins: [],
        issues: [{ file: '.', reason: 'folder-unreadable' }],
      },
    ]);
    expect(snapshot.failedSources).toEqual([
      { sourceId: 'plugin-0123456789ab', reason: 'folder-missing' },
    ]);
    expect(snapshot.workspaceCount).toBe(1);
    expect(snapshot.issues).toEqual([]);
  });
});

describe('unreadable records (BR111.1, NFR6.153)', () => {
  type Case = readonly [label: string, change: () => void, lines: number, failed: number];
  const outside = (): string => {
    const dir = join(tmp, 'outside');
    writeFiles(dir, { 'file.json': '{}', 'p/.aidlc-plugin/plugin.json': '{}' });
    return dir;
  };
  const cases: Case[] = [
    [
      'plugin.json broken',
      () => writeFiles(plugins, { 'prd-doc/.aidlc-plugin/plugin.json': '{' }),
      1,
      0,
    ],
    [
      'frontmatter unclosed',
      () =>
        writeFiles(plugins, { 'prd-doc/stages/operation/a.md': `---\n${'x: y\n'.repeat(5000)}` }),
      1,
      0,
    ],
    [
      'compose stamp broken',
      () => writeFiles(workspace, { '.claude/tools/data/plugin-compose-prd-doc.json': '[' }),
      1,
      0,
    ],
    [
      'graph not a list',
      () => writeFiles(workspace, { '.claude/tools/data/stage-graph.json': '{}' }),
      1,
      0,
    ],
    [
      'harness.json broken',
      () => writeFiles(workspace, { '.claude/tools/data/harness.json': '{' }),
      1,
      0,
    ],
    [
      'plugin child link outside',
      () => symlinkSync(join(outside(), 'p'), join(plugins, 'evil')),
      1,
      0,
    ],
    [
      '.claude harness.json link outside',
      () => {
        const target = join(outside(), 'file.json');
        removeDir(join(workspace, '.claude/tools/data/harness.json'));
        symlinkSync(target, join(workspace, '.claude/tools/data/harness.json'));
      },
      1,
      0,
    ],
    ['plugin folder missing', () => removeDir(plugins), 0, 1],
    [
      'other harness harness.json link outside',
      () => {
        mkdirSync(join(workspace, '.kiro/tools/data'), { recursive: true });
        symlinkSync(join(outside(), 'file.json'), join(workspace, '.kiro/tools/data/harness.json'));
      },
      0,
      0,
    ],
  ];

  it('adds exactly the expected count per file kind, the same on the second read', async () => {
    const base = await snapshotOf(sourcesOf());
    expect(base.snapshot.unreadableLines).toBe(0);
    for (const [label, change, lines, failed] of cases) {
      removeDir(tmp);
      mkdirSync(tmp, { recursive: true });
      writePlugin(plugins, 'prd-doc', {
        version: '0.2.0',
        stages: { 'operation/a.md': stageMd('prd-doc-a') },
      });
      writePlugin(plugins, 'review-kit', { version: '0.3.1' });
      claudeWorkspace(tmp, 'ws', {
        'plugin-compose-prd-doc.json': stampJson('prd-doc'),
        'harness.json': '{"plugins":["aidlc","prd-doc"]}',
        'stage-graph.json': JSON.stringify([graphNode({})]),
      });
      change();
      const first = await snapshotOf(sourcesOf());
      expect(first.snapshot.unreadableLines, label).toBe(lines);
      expect(first.snapshot.failedSources, label).toHaveLength(failed);
      // Every plugin issue of Snapshot.issues is in exactly one of the two views.
      const views =
        (first.snapshot.pluginFolders ?? [])
          .filter((f) => f.status === 'ok')
          .flatMap((f) => f.issues).length +
        first.snapshot.workspaces
          .flatMap((w) => w.harnesses ?? [])
          .flatMap((h) => h.pluginRecordIssues ?? []).length;
      const pluginIssues = first.snapshot.issues.filter(
        (i) => i.sourceId === 'plugin-0123456789ab' || isHarnessPluginFile(i.filePath),
      );
      expect(pluginIssues.length, label).toBe(views);
      const second = await readSources(sourcesOf(), {
        claudeHome: join(tmp, 'home'),
        state: first.outcome.state!,
      });
      expect(
        snapshotFromOutcome(second, { dataMode: 'real' }).snapshot.unreadableLines,
        `${label} (2nd)`,
      ).toBe(lines);
    }
  });
});

describe('sample source in demo mode (BR113.1)', () => {
  it('lists demo:plugins after the demo workspaces only when demo/plugins exists', async () => {
    const appRoot = join(tmp, 'app');
    mkdirSync(join(appRoot, 'demo', 'workspaces', 'one'), { recursive: true });
    expect((await listDemoSources(appRoot, { includeSelf: true })).map((s) => s.sourceId)).toEqual([
      'demo:one',
      'demo:self',
    ]);
    mkdirSync(join(appRoot, 'demo', 'plugins'));
    expect(await listDemoSources(appRoot, { includeSelf: true })).toEqual([
      {
        sourceId: 'demo:one',
        kind: 'demo-fixture',
        location: join(appRoot, 'demo', 'workspaces', 'one'),
      },
      {
        sourceId: DEMO_PLUGINS_SOURCE_ID,
        kind: 'demo-plugin-folder',
        location: join(appRoot, 'demo', 'plugins'),
      },
      { sourceId: 'demo:self', kind: 'demo-self', location: appRoot },
    ]);
  });

  it('gives the sample folder no role and keeps the workspace count in demo mode', async () => {
    const demo = await snapshotOf(
      [
        workspaceSource(workspace),
        pluginSource(plugins, 'demo-plugin-folder', DEMO_PLUGINS_SOURCE_ID),
      ],
      'demo',
    );
    const row = demo.snapshot.sources.find((s) => s.sourceId === DEMO_PLUGINS_SOURCE_ID);
    expect(row).toMatchObject({
      kind: 'demo-plugin-folder',
      status: 'ok',
      role: null,
      projectKey: null,
    });
    expect(demo.snapshot.sources.find((s) => s.sourceId === 'demo:ws')?.role).toBe('primary');
    expect(demo.snapshot.workspaceCount).toBe(1);
    expect(demo.snapshot.pluginFolders?.[0]).toMatchObject({
      sourceId: DEMO_PLUGINS_SOURCE_ID,
      sample: true,
    });
  });
});

describe('read summary log (NFR6.155, NFR2.157)', () => {
  it('adds the plugin folder and plugin counts to the totals line, without names, paths or messages', async () => {
    symlinkSync(join(tmp, 'ws'), join(plugins, 'escape'));
    const { snapshot } = await snapshotOf(sourcesOf());
    const lines: Array<{ obj: object; msg: string }> = [];
    const logger = {
      info: (obj: object, msg: string) => lines.push({ obj, msg }),
    } as unknown as Logger;
    logReadSummary(logger, snapshot, 12);
    const totals = lines.at(-1)!;
    expect(totals.msg).toMatch(/ ms=12 pluginFolders=1 plugins=2$/);
    expect(totals.obj).toMatchObject({ pluginFolders: 1, plugins: 2 });
    const all = JSON.stringify(lines);
    for (const secret of [tmp, 'prd-doc', 'review-kit', 'Demo Author', 'escape']) {
      expect(all).not.toContain(secret);
    }
    expect(snapshot.unreadableLines).toBe(1);
  });
});
