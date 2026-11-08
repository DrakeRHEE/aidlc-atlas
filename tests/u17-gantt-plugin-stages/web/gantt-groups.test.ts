// U17 gantt phase groups (BR130.1, BR130.2; AC8.1.1; NFR1.171, NFR1.176, NFR6.173, NFR6.174):
// the five known phases in their fixed order then one catch-all last, a case-insensitive and
// trimmed comparison, every unknown phase in the one 'other' group, no empty group, and the
// stage count and elapsed sum over the `stage` and `head` rows only. The file is imported and
// called directly (NFR review R-7). Pure function, no DOM - hence .test.ts.
import { describe, expect, it } from 'vitest';
import type { PluginAttribution } from '../../../src/shared/contracts/index.ts';
import {
  buildGanttGroups,
  groupKeyOf,
  OTHER_GROUP,
} from '../../../src/web/u4-decisions-time/timeline/gantt-groups.ts';
import {
  phaseMeaning,
  type GanttBar,
  type GanttRow,
  type GanttRowKind,
} from '../../../src/web/u4-decisions-time/timeline/gantt-rows.ts';

const bar = (elapsedHours: number, id = 'b'): GanttBar => ({
  id,
  start: 0,
  end: elapsedHours * 3_600_000,
  open: false,
  waits: [],
  elapsedHours,
  waitHours: 0,
});

const attribution = (phase: string): PluginAttribution => ({
  slug: 'prd-doc-generate',
  plugin: 'prd-doc',
  phase,
  enabledNow: true,
});

function makeRow(
  id: string,
  phase: string | null,
  overrides: Partial<GanttRow> & { kind?: GanttRowKind } = {},
): GanttRow {
  return {
    id,
    kind: 'stage',
    stage: id,
    unit: null,
    phase,
    meaning: phaseMeaning(phase),
    status: 'complete',
    bars: [],
    unitRowIds: [],
    parentId: null,
    ...overrides,
  };
}

describe('buildGanttGroups order (BR130.1, AC8.1.1)', () => {
  it('gives the five known phases in their fixed order with "other" last', () => {
    const rows = [
      makeRow('op', 'operation'),
      makeRow('other', 'testing'),
      makeRow('ide', 'ideation'),
      makeRow('init', 'initialization'),
      makeRow('con', 'construction'),
      makeRow('inc', 'inception'),
    ];
    const groups = buildGanttGroups(rows);
    expect(groups.map((g) => g.key)).toEqual([
      'initialization',
      'ideation',
      'inception',
      'construction',
      'operation',
      OTHER_GROUP,
    ]);
    expect(groups.map((g) => g.meaning)).toEqual([
      'phase.initialization',
      'phase.ideation',
      'phase.inception',
      'phase.construction',
      'phase.operation',
      'neutral',
    ]);
    // The labels reuse the existing VisualKit message keys: no new key, no new colour.
    expect(groups.map((g) => g.label)).toEqual([
      'u10.visual.meaning.phase.initialization',
      'u10.visual.meaning.phase.ideation',
      'u10.visual.meaning.phase.inception',
      'u10.visual.meaning.phase.construction',
      'u10.visual.meaning.phase.operation',
      'u10.visual.meaning.neutral',
    ]);
  });

  it('emits no group for a phase that has no row', () => {
    const groups = buildGanttGroups([makeRow('a', 'inception'), makeRow('b', 'inception')]);
    expect(groups.map((g) => g.key)).toEqual(['inception']);
    expect(groups[0]!.rowIds).toEqual(['a', 'b']);
  });

  it('gives no group at all for no rows', () => {
    expect(buildGanttGroups([])).toEqual([]);
  });

  it('keeps the rows of a group in GanttModel.rows order, unit rows under their head', () => {
    const rows = [
      makeRow('head:code-generation', 'construction', { kind: 'head', unitRowIds: ['u:1', 'u:2'] }),
      makeRow('u:1', 'construction', { kind: 'unit', parentId: 'head:code-generation' }),
      makeRow('u:2', 'construction', { kind: 'unit', parentId: 'head:code-generation' }),
      makeRow('build', 'construction'),
    ];
    expect(buildGanttGroups(rows)[0]!.rowIds).toEqual([
      'head:code-generation',
      'u:1',
      'u:2',
      'build',
    ]);
  });
});

describe('the grouping phase (BR130.1, BR129.4, Q1 A, Q2 A)', () => {
  it('compares case-insensitively after trimming, so "  Operation " is 오퍼레이션 (review R-4)', () => {
    expect(groupKeyOf(makeRow('a', '  Operation '))).toBe('operation');
    expect(groupKeyOf(makeRow('b', 'INCEPTION'))).toBe('inception');
    expect(buildGanttGroups([makeRow('a', 'Operation')]).map((g) => g.key)).toEqual(['operation']);
  });

  it('puts a null, blank and several unfamiliar phases in the ONE catch-all group (Q1 A, Q2 A)', () => {
    const rows = [
      makeRow('a', null),
      makeRow('b', ''),
      makeRow('c', '   '),
      makeRow('d', 'testing'),
      makeRow('e', 'release'),
      makeRow('f', 'discovery'),
    ];
    const groups = buildGanttGroups(rows);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.key).toBe(OTHER_GROUP);
    expect(groups[0]!.rowIds).toHaveLength(6);
    // Never more than six groups, whatever the input (NFR1.176).
    expect(buildGanttGroups([...rows, makeRow('g', 'ideation')]).length).toBeLessThanOrEqual(6);
  });

  it('groups a plugin row by the node phase, not by the phase of the state file (FR6.4)', () => {
    const row = makeRow('prd-doc-generate', 'construction', {
      attribution: attribution('operation'),
    });
    expect(groupKeyOf(row)).toBe('operation');
    expect(buildGanttGroups([row]).map((g) => g.key)).toEqual(['operation']);
    // A node phase the plugin author invented still lands in the catch-all (Q2 A).
    const odd = makeRow('x', 'construction', { attribution: attribution('release') });
    expect(groupKeyOf(odd)).toBe(OTHER_GROUP);
  });
});

describe('stage count and elapsed sum (BR130.2, NFR6.174)', () => {
  it('counts stage and head rows only and never double counts a head with its units', () => {
    const rows = [
      makeRow('head:code-generation', 'construction', {
        kind: 'head',
        bars: [bar(5, 'head')],
        unitRowIds: ['u:1', 'u:2'],
      }),
      makeRow('u:1', 'construction', { kind: 'unit', parentId: 'head', bars: [bar(3, 'b1')] }),
      makeRow('u:2', 'construction', { kind: 'unit', parentId: 'head', bars: [bar(2, 'b2')] }),
      makeRow('build', 'construction', { bars: [bar(1.5, 'b3'), bar(0.5, 'b4')] }),
    ];
    const group = buildGanttGroups(rows)[0]!;
    // Three stage/head rows would be four with the unit rows; the sum is 5 + 2, not 5 + 3 + 2 + 2.
    expect(group.stageCount).toBe(2);
    expect(group.elapsedHours).toBe(7);
  });

  it('counts a bar-less planned plugin row as a stage that adds zero hours (BR130.6)', () => {
    const rows = [
      makeRow('prd-doc-generate', 'operation', {
        attribution: attribution('operation'),
        bars: [bar(2)],
      }),
      makeRow('prd-doc-review', 'operation', {
        attribution: attribution('operation'),
        status: 'planned',
        bars: [],
      }),
    ];
    const group = buildGanttGroups(rows)[0]!;
    expect(group.stageCount).toBe(2);
    expect(group.elapsedHours).toBe(2);
  });

  it('keeps the sums of every group equal to the whole model (the invariant)', () => {
    const rows = [
      makeRow('a', 'ideation', { bars: [bar(1)] }),
      makeRow('b', 'inception', { bars: [bar(2)] }),
      makeRow('head:c', 'construction', { kind: 'head', bars: [bar(4)], unitRowIds: ['u:1'] }),
      makeRow('u:1', 'construction', { kind: 'unit', parentId: 'head:c', bars: [bar(4)] }),
      makeRow('d', 'nowhere', { bars: [bar(0.25)] }),
    ];
    const groups = buildGanttGroups(rows);
    const stageRows = rows.filter((r) => r.kind !== 'unit');
    expect(groups.reduce((n, g) => n + g.stageCount, 0)).toBe(stageRows.length);
    expect(groups.reduce((n, g) => n + g.elapsedHours, 0)).toBeCloseTo(7.25, 10);
    expect(groups.flatMap((g) => g.rowIds).sort()).toEqual(rows.map((r) => r.id).sort());
  });
});
