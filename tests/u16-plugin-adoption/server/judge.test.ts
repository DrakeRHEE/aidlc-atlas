// BR126.1-BR126.4 (AC5.1.1-AC5.1.8, AC5.2.1-AC5.2.2, AC5.3.1-AC5.3.3): the whole FR5.3
// first-match table of one cell, the version axis of Q1 A, the FR5.4 type order, the evidence
// key, records-disagree in either direction, and the boundary inputs of a total function
// (catalog entries 0 / 1 / 2, the four pluginSelection states, an empty plugins list, a
// missing pluginFolders field, an unreadable stamp or harness.json).
import { describe, expect, it } from 'vitest';
import type {
  HarnessPluginSelection,
  PluginComposeStamp,
  PluginStageNode,
} from '../../../src/shared/contracts/index.ts';
import {
  adoptionLineOf,
  buildAdoptionCatalog,
  judgeAdoptionCell,
  sameAdoptionRecords,
  typeOfKeys,
  versionMarkOf,
  type AdoptionLine,
  type CatalogPlugin,
} from '../../../src/server/u6-governance/adoption/judge.ts';

const plugin = (
  name: string,
  version: string,
  extra: Partial<CatalogPlugin> = {},
): CatalogPlugin => ({
  name,
  version,
  pluginDir: `demo-plugins/${name}`,
  contributionKeys: ['stages'],
  addedStages: [{ slug: `${name}-generate`, phase: 'operation' }],
  ...extra,
});

const stamp = (name: string, version: string): PluginComposeStamp => ({
  stampFile: `tools/data/plugin-compose-${name}.json`,
  name,
  version,
  sourceHash: 'sha256:demo',
});

const node = (plugin: string, enabled = true): PluginStageNode => ({
  nodeKey: `src|.claude|${plugin}-generate`,
  slug: `${plugin}-generate`,
  plugin,
  name: `${plugin} generation`,
  phase: 'operation',
  leadAgent: null,
  produces: [],
  scopes: [],
  enabled,
});

const line = (overrides: Partial<AdoptionLine> = {}): AdoptionLine => ({
  harness: 'claude',
  harnessDir: '.claude',
  reason: null,
  reasonFile: null,
  stamps: new Map(),
  selection: { state: 'no-key' },
  nodes: new Map(),
  clonesDiffer: false,
  recordIssues: [],
  ...overrides,
});

const withStamps = (
  stamps: readonly PluginComposeStamp[],
  selection: HarnessPluginSelection = { state: 'no-key' },
  nodes: readonly PluginStageNode[] = [],
): AdoptionLine =>
  line({
    stamps: new Map(stamps.map((s) => [s.name, s])),
    selection,
    nodes: new Map(nodes.map((n) => [n.plugin, [n]])),
  });

const catalog = (plugins: readonly CatalogPlugin[][]) =>
  buildAdoptionCatalog(plugins.map((p) => ({ plugins: p })));

const PRD = plugin('prd-doc', '0.2.0');

describe('U16 adoption table (BR126.1)', () => {
  it('row 1: an unjudgeable harness line is unknown with its reason, whatever the records say', () => {
    const reasons = ['no-harness-folder', 'unknown-harness', 'harness-unsupported'] as const;
    for (const reason of reasons) {
      const cell = judgeAdoptionCell(
        'prd-doc',
        catalog([[PRD]]),
        line({ reason, stamps: new Map([['prd-doc', stamp('prd-doc', '0.2.0')]]) }),
      );
      expect(cell, reason).toMatchObject({
        state: 'unknown',
        reason,
        versionMark: null,
        evidence: 'line-unreadable',
      });
    }
    const unreadable = judgeAdoptionCell(
      'prd-doc',
      catalog([[PRD]]),
      line({ reason: 'record-unreadable', reasonFile: 'tools/data/harness.json' }),
    );
    expect(unreadable).toMatchObject({
      state: 'unknown',
      reason: 'record-unreadable',
      reasonFile: 'tools/data/harness.json',
    });
  });

  it('rows 2 and 3: no stamp is not-applied in the catalog and NO CELL outside it (AC5.1.7)', () => {
    const inCatalog = judgeAdoptionCell('prd-doc', catalog([[PRD]]), line());
    expect(inCatalog).toMatchObject({
      state: 'not-applied',
      versionMark: null,
      composedVersion: null,
      evidence: 'compose-stamp-missing',
      pluginType: 'stages',
    });
    expect(judgeAdoptionCell('prd-doc', catalog([[]]), line())).toBeNull();
    // A name that exists only in another project's stamps has no cell here either.
    expect(judgeAdoptionCell('other-plugin', catalog([[PRD]]), line())).toBeNull();
  });

  it('rows 4 and 5: a stamp with no plugins key or no file, or a listed name, is enabled', () => {
    const stamps = [stamp('prd-doc', '0.2.0')];
    expect(judgeAdoptionCell('prd-doc', catalog([[PRD]]), withStamps(stamps))).toMatchObject({
      state: 'enabled',
      evidence: 'harness-no-key',
      composedVersion: '0.2.0',
      versionMark: 'same',
    });
    expect(
      judgeAdoptionCell('prd-doc', catalog([[PRD]]), withStamps(stamps, { state: 'absent-file' })),
    ).toMatchObject({ state: 'enabled', evidence: 'harness-absent-file' });
    expect(
      judgeAdoptionCell(
        'prd-doc',
        catalog([[PRD]]),
        withStamps(stamps, { state: 'list', plugins: ['aidlc', 'prd-doc'] }),
      ),
    ).toMatchObject({ state: 'enabled', evidence: 'harness-plugins-listed' });
  });

  it('row 6: a stamp the plugins list leaves out is composed-disabled, an empty list too', () => {
    const stamps = [stamp('prd-doc', '0.2.0')];
    expect(
      judgeAdoptionCell(
        'prd-doc',
        catalog([[PRD]]),
        withStamps(stamps, { state: 'list', plugins: ['aidlc'] }),
      ),
    ).toMatchObject({
      state: 'composed-disabled',
      evidence: 'harness-plugins-missing',
      versionMark: 'same',
    });
    expect(
      judgeAdoptionCell(
        'prd-doc',
        catalog([[PRD]]),
        withStamps(stamps, { state: 'list', plugins: [] }),
      ),
    ).toMatchObject({ state: 'composed-disabled' });
  });

  it('matches names exactly: no NFKC or lower-case folding (BR126.1)', () => {
    const cell = judgeAdoptionCell(
      'PRD-Doc',
      catalog([[PRD]]),
      withStamps([stamp('prd-doc', '0.2.0')]),
    );
    expect(cell).toBeNull();
  });
});

describe('U16 version axis (BR126.2, Q1 A)', () => {
  it('marks same, diff and unknown, and gives the authored version and folder only when unique', () => {
    const one = catalog([[PRD]]);
    expect(
      judgeAdoptionCell('prd-doc', one, withStamps([stamp('prd-doc', '0.1.0')])),
    ).toMatchObject({
      versionMark: 'diff',
      authoredVersion: '0.2.0',
      catalogPluginDir: 'demo-plugins/prd-doc',
    });
    expect(
      judgeAdoptionCell('prd-doc', one, withStamps([stamp('prd-doc', '0.2.0')])),
    ).toMatchObject({ versionMark: 'same', authoredVersion: '0.2.0' });
    // Two entries of the same name (two folders, or the same one): not unique -> unknown.
    const two = catalog([[PRD], [plugin('prd-doc', '0.9.9')]]);
    expect(
      judgeAdoptionCell('prd-doc', two, withStamps([stamp('prd-doc', '0.2.0')])),
    ).toMatchObject({ versionMark: 'unknown', authoredVersion: null, catalogPluginDir: null });
    const sameFolder = catalog([[PRD, plugin('prd-doc', '0.3.0')]]);
    expect(
      judgeAdoptionCell('prd-doc', sameFolder, withStamps([stamp('prd-doc', '0.2.0')])),
    ).toMatchObject({ versionMark: 'unknown' });
    // No catalog entry at all but a stamp: the column exists, the authored version does not.
    expect(
      judgeAdoptionCell('review-kit', catalog([[PRD]]), withStamps([stamp('review-kit', '0.3.1')])),
    ).toMatchObject({ versionMark: 'unknown', authoredVersion: null, composedVersion: '0.3.1' });
    expect(versionMarkOf('1.0.0', [])).toEqual({
      mark: 'unknown',
      authoredVersion: null,
      catalogPluginDir: null,
    });
  });

  it('never marks a version for not-applied or unknown cells, and never judges source-changed', () => {
    expect(judgeAdoptionCell('prd-doc', catalog([[PRD]]), line())?.versionMark).toBeNull();
    expect(
      judgeAdoptionCell('prd-doc', catalog([[PRD]]), line({ reason: 'no-harness-folder' }))
        ?.versionMark,
    ).toBeNull();
    // Q2 A: a differing sourceHash is not a state of its own.
    const cell = judgeAdoptionCell(
      'prd-doc',
      catalog([[PRD]]),
      withStamps([{ ...stamp('prd-doc', '0.2.0'), sourceHash: 'sha256:changed' }]),
    );
    expect(cell).toMatchObject({ state: 'enabled', versionMark: 'same' });
    expect(Object.keys(cell!)).not.toContain('sourceChanged');
  });
});

describe('U16 plugin type and added stages (BR126.3, FR5.4)', () => {
  it('reads the manifest keys first, then a graph node, then unknown', () => {
    expect(typeOfKeys(['stages'])).toBe('stages');
    expect(typeOfKeys(['overlays'])).toBe('overlays');
    expect(typeOfKeys(['stages', 'overlays'])).toBe('both');
    expect(typeOfKeys(['agents', 'sensors'])).toBe('other');
    expect(typeOfKeys([])).toBe('other');
    const overlay = plugin('design-handoff', '0.1.0', {
      contributionKeys: ['overlays'],
      addedStages: [],
    });
    expect(
      judgeAdoptionCell(
        'design-handoff',
        catalog([[overlay]]),
        withStamps([stamp('design-handoff', '0.1.0')]),
      ),
    ).toMatchObject({ pluginType: 'overlays', addedStages: [] });
    // No manifest: a graph node of that name makes it a stage plugin, else unknown.
    expect(
      judgeAdoptionCell(
        'ghost',
        catalog([[]]),
        withStamps([stamp('ghost', '1.0.0')], { state: 'no-key' }, [node('ghost')]),
      ),
    ).toMatchObject({
      pluginType: 'stages',
      addedStages: [{ slug: 'ghost-generate', phase: 'operation' }],
    });
    expect(
      judgeAdoptionCell('ghost', catalog([[]]), withStamps([stamp('ghost', '1.0.0')])),
    ).toMatchObject({ pluginType: 'unknown', addedStages: [] });
  });

  it('takes the added stages from the project graph when it has them, else from the manifest', () => {
    const fromGraph = judgeAdoptionCell(
      'prd-doc',
      catalog([[PRD]]),
      withStamps([stamp('prd-doc', '0.2.0')], { state: 'no-key' }, [node('prd-doc')]),
    );
    expect(fromGraph?.addedStages).toEqual([{ slug: 'prd-doc-generate', phase: 'operation' }]);
    const fromManifest = judgeAdoptionCell(
      'prd-doc',
      catalog([
        [plugin('prd-doc', '0.2.0', { addedStages: [{ slug: 'written', phase: 'operation' }] })],
      ]),
      withStamps([stamp('prd-doc', '0.2.0')]),
    );
    expect(fromManifest?.addedStages).toEqual([{ slug: 'written', phase: 'operation' }]);
  });
});

describe('U16 records-disagree (BR126.1)', () => {
  it('counts a graph node that contradicts the harness verdict in either direction', () => {
    const stamps = [stamp('prd-doc', '0.2.0')];
    // Enabled by harness.json, the node says false.
    expect(
      judgeAdoptionCell(
        'prd-doc',
        catalog([[PRD]]),
        withStamps(stamps, { state: 'no-key' }, [node('prd-doc', false)]),
      ),
    ).toMatchObject({ state: 'enabled', disagrees: true });
    // Disabled by harness.json, the node says true.
    expect(
      judgeAdoptionCell(
        'prd-doc',
        catalog([[PRD]]),
        withStamps(stamps, { state: 'list', plugins: [] }, [node('prd-doc', true)]),
      ),
    ).toMatchObject({ state: 'composed-disabled', disagrees: true });
    // Agreeing nodes never count.
    expect(
      judgeAdoptionCell(
        'prd-doc',
        catalog([[PRD]]),
        withStamps(stamps, { state: 'no-key' }, [node('prd-doc', true)]),
      ),
    ).toMatchObject({ disagrees: false });
    expect(
      judgeAdoptionCell(
        'prd-doc',
        catalog([[PRD]]),
        withStamps(stamps, { state: 'list', plugins: [] }, [node('prd-doc', false)]),
      ),
    ).toMatchObject({ disagrees: false });
  });
});

describe('U16 harness line preparation (BR126.1 row 1)', () => {
  it('keeps the internal-tool reasons but never settings-unreadable, and indexes the records', () => {
    const records = {
      composeStamps: [stamp('prd-doc', '0.1.0'), stamp('prd-doc', '0.2.0')],
      pluginSelection: { state: 'list', plugins: ['prd-doc'] } as HarnessPluginSelection,
      pluginStageNodes: [node('prd-doc'), node('prd-doc', false)],
      pluginRecordIssues: [],
    };
    const prepared = adoptionLineOf({
      harness: 'claude',
      harnessDir: '.claude',
      baseReason: 'settings-unreadable',
      records,
      others: [{ pluginSelection: { state: 'no-key' } }],
    });
    expect(prepared.reason).toBeNull();
    expect(prepared.reasonFile).toBeNull();
    expect(prepared.clonesDiffer).toBe(true);
    // The first stamp of a name wins (the reader sorts by name then file).
    expect(prepared.stamps.get('prd-doc')?.version).toBe('0.1.0');
    expect(prepared.nodes.get('prd-doc')).toHaveLength(2);
    expect(
      adoptionLineOf({
        harness: 'kiro',
        harnessDir: '.kiro',
        baseReason: 'harness-unsupported',
        records: {},
      }),
    ).toMatchObject({ reason: 'harness-unsupported', reasonFile: null });
    // No records at all: the optional fields are absent (a pre-U15 record), not a failure.
    const empty = adoptionLineOf({
      harness: 'claude',
      harnessDir: '.claude',
      baseReason: null,
      records: {},
    });
    expect(empty.reason).toBeNull();
    expect(empty.selection).toEqual({ state: 'absent-file' });
    expect(empty.stamps.size).toBe(0);
  });

  it('says clones differ when another clone composes or selects differently (C33)', () => {
    const base = {
      composeStamps: [stamp('prd-doc', '0.2.0')],
      pluginSelection: { state: 'list', plugins: ['prd-doc'] } as HarnessPluginSelection,
    };
    const lineOf = (others: Parameters<typeof adoptionLineOf>[0]['others']) =>
      adoptionLineOf({
        harness: 'claude',
        harnessDir: '.claude',
        baseReason: null,
        records: base,
        others,
      });
    // The same records are not a difference.
    expect(
      lineOf([
        {
          composeStamps: [stamp('prd-doc', '0.2.0')],
          pluginSelection: { state: 'list', plugins: ['prd-doc'] },
        },
      ]).clonesDiffer,
    ).toBe(false);
    // A different composed version is.
    expect(
      lineOf([
        {
          composeStamps: [stamp('prd-doc', '0.1.0')],
          pluginSelection: { state: 'list', plugins: ['prd-doc'] },
        },
      ]).clonesDiffer,
    ).toBe(true);
    // So is another plugin selection.
    expect(
      lineOf([{ composeStamps: [stamp('prd-doc', '0.2.0')], pluginSelection: { state: 'no-key' } }])
        .clonesDiffer,
    ).toBe(true);
    expect(lineOf([]).clonesDiffer).toBe(false);
    expect(sameAdoptionRecords({}, {})).toBe(true);
  });

  it('makes the whole harness unknown for an unreadable harness.json or compose stamp', () => {
    const harnessJson = adoptionLineOf({
      harness: 'claude',
      harnessDir: '.claude',
      baseReason: null,
      records: { pluginSelection: { state: 'unreadable' } },
    });
    expect(harnessJson).toMatchObject({
      reason: 'record-unreadable',
      reasonFile: 'tools/data/harness.json',
    });
    const stampIssue = adoptionLineOf({
      harness: 'claude',
      harnessDir: '.claude',
      baseReason: null,
      records: {
        pluginSelection: { state: 'no-key' },
        pluginRecordIssues: [
          { file: '.claude/tools/data/plugin-compose-prd-doc.json', reason: 'compose-invalid' },
        ],
      },
    });
    expect(stampIssue).toMatchObject({
      reason: 'record-unreadable',
      reasonFile: 'tools/data/plugin-compose-prd-doc.json',
    });
    // A stage-graph failure never changes the state (C33).
    const graph = adoptionLineOf({
      harness: 'claude',
      harnessDir: '.claude',
      baseReason: null,
      records: {
        pluginSelection: { state: 'no-key' },
        pluginRecordIssues: [
          { file: '.claude/tools/data/stage-graph.json', reason: 'graph-invalid' },
        ],
      },
    });
    expect(graph.reason).toBeNull();
    const graphLink = adoptionLineOf({
      harness: 'claude',
      harnessDir: '.claude',
      baseReason: null,
      records: {
        pluginSelection: { state: 'no-key' },
        pluginRecordIssues: [
          { file: '.claude/tools/data/stage-graph.json', reason: 'symlink-outside-root' },
        ],
      },
    });
    expect(graphLink.reason).toBeNull();
    // A harness without a folder keeps its own reason and leaves the file alone.
    const noFolder = adoptionLineOf({
      harness: 'unknown',
      harnessDir: null,
      baseReason: 'no-harness-folder',
      records: {},
    });
    expect(noFolder).toMatchObject({ reason: 'no-harness-folder', reasonFile: null });
    // An issue path outside the harness folder is kept as written.
    const outside = adoptionLineOf({
      harness: 'claude',
      harnessDir: '.claude',
      baseReason: null,
      records: {
        pluginSelection: { state: 'no-key' },
        pluginRecordIssues: [{ file: 'other/harness.json', reason: 'harness-invalid' }],
      },
    });
    expect(outside.reasonFile).toBe('other/harness.json');
  });
});

describe('U16 catalog index (BR125.1)', () => {
  it('lists same-name plugins of different folders both, in folder order', () => {
    const index = buildAdoptionCatalog([
      { plugins: [plugin('prd-doc', '0.2.0'), plugin('review-kit', '0.3.1')] },
      { plugins: [plugin('prd-doc', '0.9.9')] },
    ]);
    expect(index.byName.get('prd-doc')?.map((p) => p.version)).toEqual(['0.2.0', '0.9.9']);
    expect(index.byName.get('review-kit')).toHaveLength(1);
    expect(index.byName.get('nope')).toBeUndefined();
    // No folder at all (the snapshot has no pluginFolders field): an empty index, no throw.
    expect(buildAdoptionCatalog([]).byName.size).toBe(0);
  });
});
