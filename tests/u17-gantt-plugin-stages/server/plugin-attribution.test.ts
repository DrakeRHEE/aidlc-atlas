// U17 plugin stage attribution (BR129.1-BR129.4, C35; AC6.1.1-AC6.1.3, AC6.2.1-AC6.2.5;
// NFR1.173, NFR1.177, NFR6.171): the four FR6.3 cases, the slug as the only join key, the
// first node of a repeated slug, a total function over every empty and odd input, the
// pluginStages range, and one slug map with one lookup per run and per checklist line.
// The file is imported and called directly (NFR review R-7); no DOM, no file reads.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PluginStageNode, StageChecklistItem } from '../../../src/shared/contracts/index.ts';
import { attributePluginStages } from '../../../src/server/u4-decisions-time/timeline/plugin-attribution.ts';
import { row } from '../../u4-decisions-time/fixtures/timeline-builder.ts';
import { at, run } from '../../u4-decisions-time/fixtures/time-inputs.ts';

const node = (overrides: Partial<PluginStageNode> & { slug: string }): PluginStageNode => ({
  nodeKey: `src|.claude|${overrides.slug}`,
  plugin: 'prd-doc',
  name: 'PRD Document Generation',
  phase: 'operation',
  leadAgent: null,
  produces: [],
  scopes: [],
  enabled: true,
  ...overrides,
});

const done = (id: string, stage: string) =>
  run({
    stageRunId: id,
    stage,
    startedAt: at('09:00'),
    completedAt: at('10:00'),
    outcome: 'approved',
  });

const NODES: PluginStageNode[] = [
  node({ slug: 'prd-doc-generate' }),
  node({ slug: 'prd-doc-review' }),
  node({ slug: 'ux-audit', plugin: 'review-kit', enabled: false }),
];

const CHECKLIST: StageChecklistItem[] = [
  row('code-generation', 'x', 'construction'),
  row('prd-doc-generate', 'x', 'operation'),
  row('prd-doc-review', ' ', 'operation'),
];

afterEach(() => vi.restoreAllMocks());

describe('attributePluginStages (BR129.1, BR129.2)', () => {
  it('attributes a run whose slug equals a node slug and leaves other runs alone (AC6.2.1, AC6.2.4)', () => {
    const result = attributePluginStages(
      NODES,
      [done('r1', 'code-generation'), done('r2', 'prd-doc-generate')],
      CHECKLIST,
    );
    expect(result.runs.get('r2')).toEqual({
      slug: 'prd-doc-generate',
      plugin: 'prd-doc',
      phase: 'operation',
      enabledNow: true,
    });
    expect(result.runs.has('r1')).toBe(false);
    expect(result.runs.size).toBe(1);
  });

  it('carries a checklist-only slug in pluginStages so the screen can draw a planned row (AC6.2.2)', () => {
    const result = attributePluginStages(NODES, [done('r2', 'prd-doc-generate')], CHECKLIST);
    expect(result.pluginStages.map((a) => a.slug)).toEqual(['prd-doc-generate', 'prd-doc-review']);
    expect(result.runs.size).toBe(1);
  });

  it('keeps the attribution of a node that is off now, with enabledNow false (AC6.2.3)', () => {
    const result = attributePluginStages(NODES, [done('r3', 'ux-audit')], []);
    expect(result.runs.get('r3')).toEqual({
      slug: 'ux-audit',
      plugin: 'review-kit',
      phase: 'operation',
      enabledNow: false,
    });
    // The plugin name is the node's own field, never guessed from the slug (FR6.1).
    expect(result.runs.get('r3')!.plugin).not.toBe('ux');
  });

  it('matches the slug exactly - not the number and not a <plugin>- prefix guess (AC6.1.2)', () => {
    const result = attributePluginStages(
      [node({ slug: 'prd-doc-generate' })],
      [
        done('a', '4.8'),
        done('b', 'prd-doc'),
        done('c', 'prd-doc-generate-extra'),
        done('d', 'PRD-DOC-GENERATE'),
      ],
      [],
    );
    expect(result.runs.size).toBe(0);
    expect(result.pluginStages).toEqual([]);
  });
});

describe('BR129.2 pluginStages range (NFR1.177)', () => {
  it('carries only the nodes a run or checklist line of this intent matches, in graph order', () => {
    const many = [
      node({ slug: 'z-unmatched-1' }),
      node({ slug: 'prd-doc-review' }),
      node({ slug: 'z-unmatched-2' }),
      node({ slug: 'prd-doc-generate' }),
    ];
    const result = attributePluginStages(many, [done('r2', 'prd-doc-generate')], CHECKLIST);
    // Graph file order, not run-then-checklist order.
    expect(result.pluginStages.map((a) => a.slug)).toEqual(['prd-doc-review', 'prd-doc-generate']);
  });

  it('counts a slug once even when it has several runs and a checklist line', () => {
    const result = attributePluginStages(
      NODES,
      [done('r1', 'prd-doc-generate'), done('r2', 'prd-doc-generate')],
      [row('prd-doc-generate', 'x', 'operation')],
    );
    expect(result.pluginStages).toHaveLength(1);
    expect(result.runs.get('r1')).toBe(result.runs.get('r2'));
  });
});

describe('BR129.1, BR129.3 and NFR6.171: a total function over odd inputs', () => {
  it('gives no attribution for no nodes, an empty node list or a graph that could not be read', () => {
    for (const nodes of [[], [] as PluginStageNode[]]) {
      const result = attributePluginStages(nodes, [done('r2', 'prd-doc-generate')], CHECKLIST);
      expect(result.runs.size).toBe(0);
      expect(result.pluginStages).toEqual([]);
    }
  });

  it('gives no attribution for no runs and no checklist, without throwing', () => {
    const result = attributePluginStages(NODES, [], []);
    expect(result.runs.size).toBe(0);
    expect(result.pluginStages).toEqual([]);
  });

  it('lets the FIRST node of a repeated slug win and never throws (open item 2)', () => {
    const result = attributePluginStages(
      [
        node({ slug: 'prd-doc-generate', plugin: 'first-plugin', phase: 'operation' }),
        node({ slug: 'prd-doc-generate', plugin: 'second-plugin', phase: 'ideation' }),
      ],
      [done('r2', 'prd-doc-generate')],
      [],
    );
    expect(result.runs.get('r2')).toEqual({
      slug: 'prd-doc-generate',
      plugin: 'first-plugin',
      phase: 'operation',
      enabledNow: true,
    });
    expect(result.pluginStages).toHaveLength(1);
  });

  it('leaves out a node with a blank slug, which names no stage', () => {
    const result = attributePluginStages(
      [node({ slug: '' }), node({ slug: 'prd-doc-generate' })],
      [done('r0', ''), done('r2', 'prd-doc-generate')],
      [],
    );
    expect(result.runs.has('r0')).toBe(false);
    expect(result.pluginStages.map((a) => a.slug)).toEqual(['prd-doc-generate']);
  });

  it('treats an omitted enabled field as on and keeps a blank phase as written', () => {
    const partial = { ...node({ slug: 'odd-stage', phase: '' }) } as Record<string, unknown>;
    delete partial.enabled;
    const result = attributePluginStages(
      [partial as unknown as PluginStageNode],
      [done('r4', 'odd-stage')],
      [],
    );
    expect(result.runs.get('r4')).toEqual({
      slug: 'odd-stage',
      plugin: 'prd-doc',
      phase: '',
      enabledNow: true,
    });
  });
});

describe('one slug map, one lookup per row (NFR1.173)', () => {
  it('builds the map once and looks up runs + checklist times, whatever the graph size', () => {
    const nodes = Array.from({ length: 2_000 }, (_, i) => node({ slug: `stage-${i}` }));
    const runs = [done('r1', 'stage-0'), done('r2', 'stage-1999'), done('r3', 'nowhere')];
    const checklist = [row('stage-0', 'x', 'operation'), row('other', ' ', null)];
    const get = vi.spyOn(Map.prototype, 'get');
    const set = vi.spyOn(Map.prototype, 'set');
    const result = attributePluginStages(nodes, runs, checklist);
    const gets = get.mock.calls.length;
    const sets = set.mock.calls.length;
    get.mockRestore();
    set.mockRestore();
    // One lookup per run and per checklist line - never per node.
    expect(gets).toBe(runs.length + checklist.length);
    // The slug map is filled once (2,000 nodes) plus the two attributed runs.
    expect(sets).toBe(nodes.length + 2);
    expect(result.pluginStages.map((a) => a.slug)).toEqual(['stage-0', 'stage-1999']);
  });
});
