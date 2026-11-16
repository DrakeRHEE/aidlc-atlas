// U9 tree model (BR93.2, BR93.1, BR93.3; AC1.2.1, AC1.2.4, AC1.2.5): the visible rows of an
// expansion, the WAI-ARIA tree keys (down, up, right, left, Home, End), the [더 보기] / error /
// loading rows, the badge counts and the summary line text.
import { describe, expect, it } from 'vitest';
import type { TraceGauges, TraceNodeView } from '../../../src/shared/contracts/index.ts';
import {
  badgeCounts,
  nextFocus,
  summaryCell,
  visibleRows,
  type ChildState,
} from '../../../src/web/u9-traceability/tree-model.ts';

const n = (path: string, childCount = 0): TraceNodeView => ({
  nodePath: path,
  kind: 'fr',
  upstreamId: path,
  label: path,
  truncated: false,
  status: 'linked',
  statusDetail: null,
  unitName: null,
  fileKind: null,
  childCount,
  rollup: null,
  nextOffset: null,
});

const roots = [n('a', 2), n('b', 1), n('c')];
const children = new Map<string, ChildState>([
  ['a', { items: [n('a/x', 1), n('a/y')], nextOffset: null, total: 2 }],
  ['a/x', { items: [n('a/x/z')], nextOffset: null, total: 1 }],
]);
const paths = (rows: ReturnType<typeof visibleRows>) => rows.map((r) => r.path);

describe('U9 tree model', () => {
  it('shows the roots folded, and the children of open rows with level, set size and position', () => {
    expect(paths(visibleRows(roots, { expanded: new Set(), children }))).toEqual(['a', 'b', 'c']);
    const rows = visibleRows(roots, { expanded: new Set(['a', 'a/x']), children });
    expect(paths(rows)).toEqual(['a', 'a/x', 'a/x/z', 'a/y', 'b', 'c']);
    expect(rows.map((r) => [r.level, r.setSize, r.posInSet])).toEqual([
      [1, 3, 1],
      [2, 2, 1],
      [3, 1, 1],
      [2, 2, 2],
      [1, 3, 2],
      [1, 3, 3],
    ]);
    expect(rows.map((r) => [r.expandable, r.expanded])).toEqual([
      [true, true],
      [true, true],
      [false, false],
      [false, false],
      [true, false],
      [false, false],
    ]);
  });

  it('moves down and up through the visible rows and stops at the ends', () => {
    const rows = visibleRows(roots, { expanded: new Set(['a']), children });
    expect(nextFocus(rows, 'a', 'ArrowDown').focus).toBe('a/x');
    expect(nextFocus(rows, 'a/y', 'ArrowDown').focus).toBe('b');
    expect(nextFocus(rows, 'c', 'ArrowDown').focus).toBe('c');
    expect(nextFocus(rows, 'a', 'ArrowUp').focus).toBe('a');
    expect(nextFocus(rows, 'b', 'ArrowUp').focus).toBe('a/y');
  });

  it('opens a folded row with right, then goes to its first child; a leaf stays', () => {
    const folded = visibleRows(roots, { expanded: new Set(), children });
    expect(nextFocus(folded, 'a', 'ArrowRight')).toEqual({ focus: 'a', expand: 'a' });
    const open = visibleRows(roots, { expanded: new Set(['a']), children });
    expect(nextFocus(open, 'a', 'ArrowRight')).toEqual({ focus: 'a/x' });
    expect(nextFocus(open, 'a/y', 'ArrowRight')).toEqual({ focus: 'a/y' });
  });

  it('closes an open row with left, else goes to the parent; a folded root stays', () => {
    const open = visibleRows(roots, { expanded: new Set(['a']), children });
    expect(nextFocus(open, 'a', 'ArrowLeft')).toEqual({ focus: 'a', collapse: 'a' });
    expect(nextFocus(open, 'a/y', 'ArrowLeft')).toEqual({ focus: 'a' });
    expect(nextFocus(open, 'b', 'ArrowLeft')).toEqual({ focus: 'b' });
  });

  it('goes to the first and last visible rows with Home and End, and starts at the first', () => {
    const rows = visibleRows(roots, { expanded: new Set(['a', 'a/x']), children });
    expect(nextFocus(rows, 'a/x/z', 'Home').focus).toBe('a');
    expect(nextFocus(rows, 'a', 'End').focus).toBe('c');
    expect(nextFocus(rows, 'gone', 'ArrowDown').focus).toBe('a');
    expect(nextFocus([], null, 'End').focus).toBeNull();
  });

  it('adds a [더 보기] row after cut children, an error row or a loading row instead of children', () => {
    const many: ChildState = { items: [n('b/1'), n('b/2')], nextOffset: 2, total: 250 };
    const rows = visibleRows([n('b', 250)], {
      expanded: new Set(['b']),
      children: new Map([['b', many]]),
    });
    expect(rows.map((r) => [r.type, r.path, r.setSize, r.posInSet])).toEqual([
      ['node', 'b', 1, 1],
      ['node', 'b/1', 250, 1],
      ['node', 'b/2', 250, 2],
      ['more', 'b#more', 250, 3],
    ]);
    const failed = visibleRows([n('b', 3)], {
      expanded: new Set(['b']),
      children: new Map(),
      errors: new Set(['b']),
    });
    expect(failed.map((r) => r.type)).toEqual(['node', 'error']);
    const waiting = visibleRows([n('b', 3)], {
      expanded: new Set(['b']),
      children: new Map(),
      loading: new Set(['b']),
    });
    expect(waiting.map((r) => r.type)).toEqual(['node', 'loading']);
  });

  it('counts the badges: sub FR gauge, broken links, NFR counts, read issues + unknown values', () => {
    const gauges: TraceGauges = {
      topFr: {
        numerator: 1,
        denominator: 2,
        notApplicable: 9,
        cannotJudge: 9,
        inProgress: 9,
        broken: 9,
      },
      subFr: {
        numerator: 2,
        denominator: 5,
        notApplicable: 1,
        cannotJudge: 2,
        inProgress: 3,
        broken: 4,
      },
      nfr: { numerator: 3, denominator: 9, notMet: 1, unverified: 2, notApplicable: 3, unknown: 1 },
    };
    expect(badgeCounts(gauges, 7, 2, 1)).toEqual({
      notApplicable: 1,
      inProgress: 3,
      cannotJudge: 2,
      broken: 7,
      notMet: 1,
      unverified: 2,
      nfrNotApplicable: 3,
      readIssues: 3,
    });
  });

  it('writes the summary line from the three gauges and the broken links', () => {
    const t = (key: string, p?: Readonly<Record<string, string | number>>) =>
      `${key}|${JSON.stringify(p)}`;
    const gauges: TraceGauges = {
      topFr: {
        numerator: 6,
        denominator: 7,
        notApplicable: 0,
        cannotJudge: 0,
        inProgress: 0,
        broken: 1,
      },
      subFr: {
        numerator: 21,
        denominator: 24,
        notApplicable: 0,
        cannotJudge: 0,
        inProgress: 0,
        broken: 3,
      },
      nfr: {
        numerator: 40,
        denominator: 44,
        notMet: 0,
        unverified: 0,
        notApplicable: 0,
        unknown: 0,
      },
    };
    // U40 (BR402.4): the one line became the KPI cell - the top FR ratio is the number and the
    // other three values are its secondary line; not-yet keeps the U20 wording.
    const cell = summaryCell(t, gauges, 2, 'traced');
    expect(cell.top).toBe('6/7');
    expect(cell.rest).toBe('u9.summary.rest|{"sub":"21/24","nfr":"40/44","broken":2}');
    expect(summaryCell(t, gauges, 2, 'not-yet').rest).toBe(
      'u9.summary.restNotYet|{"sub":"21/24","nfr":"40/44","broken":2}',
    );
    expect(summaryCell(t, gauges, 2, undefined).rest).toBe(cell.rest);
  });
});
