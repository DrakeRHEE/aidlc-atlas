// U9 tree model (BR93.2; interaction-spec TraceTree; frontend-components.md section 2): pure
// functions behind the trace tree and the tab's numbers - the visible rows of the current
// expansion, the WAI-ARIA tree keys (up, down, right, left, Home, End), the badge counts and
// the one-line summary of the summary tab. No React, no requests.
import type { TraceGauges, TraceNodeView, TraceState } from '../../shared/contracts/index.ts';
import type { Translate } from '../app-shell/messages.ts';

/** Children received for one row (C15 first level or C16 pages). */
export interface ChildState {
  readonly items: readonly TraceNodeView[];
  readonly nextOffset: number | null;
  readonly total: number;
}

export type TreeRowType = 'node' | 'more' | 'error' | 'loading';

export interface TreeRow {
  readonly type: TreeRowType;
  /** The node's path; 'more', 'error' and 'loading' rows: their parent's path + '#more' etc. */
  readonly path: string;
  readonly node: TraceNodeView | null;
  readonly parentPath: string | null;
  readonly level: number;
  readonly setSize: number;
  readonly posInSet: number;
  readonly expandable: boolean;
  readonly expanded: boolean;
}

export interface TreeState {
  readonly expanded: ReadonlySet<string>;
  readonly children: ReadonlyMap<string, ChildState>;
  readonly errors?: ReadonlySet<string>;
  readonly loading?: ReadonlySet<string>;
}

export const moreKey = (path: string): string => `${path}#more`;
export const errorKey = (path: string): string => `${path}#error`;
const loadingKey = (path: string): string => `${path}#loading`;

/** The rows on screen, depth first: a row's children follow it while it is expanded. */
export function visibleRows(roots: readonly TraceNodeView[], state: TreeState): TreeRow[] {
  const rows: TreeRow[] = [];
  const add = (
    nodes: readonly TraceNodeView[],
    parent: string | null,
    level: number,
    setSize: number,
  ): void => {
    nodes.forEach((node, i) => {
      const expandable = node.childCount > 0;
      const expanded = expandable && state.expanded.has(node.nodePath);
      rows.push({
        type: 'node',
        path: node.nodePath,
        node,
        parentPath: parent,
        level,
        setSize,
        posInSet: i + 1,
        expandable,
        expanded,
      });
      if (!expanded) return;
      const extra = {
        node: null,
        parentPath: node.nodePath,
        level: level + 1,
        setSize: node.childCount,
        expandable: false,
        expanded: false,
      };
      if (state.errors?.has(node.nodePath)) {
        rows.push({ ...extra, type: 'error', path: errorKey(node.nodePath), posInSet: 1 });
        return;
      }
      const got = state.children.get(node.nodePath);
      if (!got) {
        if (state.loading?.has(node.nodePath)) {
          rows.push({ ...extra, type: 'loading', path: loadingKey(node.nodePath), posInSet: 1 });
        }
        return;
      }
      add(got.items, node.nodePath, level + 1, Math.max(got.total, got.items.length));
      if (got.nextOffset !== null) {
        rows.push({
          ...extra,
          type: 'more',
          path: moreKey(node.nodePath),
          posInSet: got.items.length + 1,
        });
      }
    });
  };
  add(roots, null, 1, roots.length);
  return rows;
}

export type TreeKey = 'ArrowUp' | 'ArrowDown' | 'ArrowRight' | 'ArrowLeft' | 'Home' | 'End';
export const TREE_KEYS: readonly string[] = [
  'ArrowUp',
  'ArrowDown',
  'ArrowRight',
  'ArrowLeft',
  'Home',
  'End',
];

export interface FocusMove {
  /** The row to focus (null: no rows). */
  readonly focus: string | null;
  readonly expand?: string;
  readonly collapse?: string;
}

/** WAI-ARIA tree keys over the visible rows (BR93.2, AC1.2.4). */
export function nextFocus(
  rows: readonly TreeRow[],
  focused: string | null,
  key: TreeKey,
): FocusMove {
  if (rows.length === 0) return { focus: null };
  const at = rows.findIndex((r) => r.path === focused);
  if (at < 0) return { focus: rows[0]!.path };
  const row = rows[at]!;
  switch (key) {
    case 'ArrowDown':
      return { focus: rows[Math.min(at + 1, rows.length - 1)]!.path };
    case 'ArrowUp':
      return { focus: rows[Math.max(at - 1, 0)]!.path };
    case 'Home':
      return { focus: rows[0]!.path };
    case 'End':
      return { focus: rows[rows.length - 1]!.path };
    case 'ArrowRight': {
      if (row.expandable && !row.expanded) return { focus: row.path, expand: row.path };
      const next = rows[at + 1];
      if (row.expanded && next && next.parentPath === row.path) return { focus: next.path };
      return { focus: row.path };
    }
    case 'ArrowLeft':
      if (row.expanded) return { focus: row.path, collapse: row.path };
      if (row.parentPath !== null) return { focus: row.parentPath };
      return { focus: row.path };
  }
}

export interface BadgeCounts {
  readonly notApplicable: number;
  readonly inProgress: number;
  readonly cannotJudge: number;
  readonly broken: number;
  readonly notMet: number;
  readonly unverified: number;
  readonly nfrNotApplicable: number;
  readonly readIssues: number;
}

/** BR93.1 badge row: sub FR gauge counts, broken links, NFR counts, read issues + unknown values. */
export function badgeCounts(
  gauges: TraceGauges,
  brokenCount: number,
  readIssueCount: number,
  unknownValueCount: number,
): BadgeCounts {
  return {
    notApplicable: gauges.subFr.notApplicable,
    inProgress: gauges.subFr.inProgress,
    cannotJudge: gauges.subFr.cannotJudge,
    broken: brokenCount,
    notMet: gauges.nfr.notMet,
    unverified: gauges.nfr.unverified,
    nfrNotApplicable: gauges.nfr.notApplicable,
    readIssues: readIssueCount + unknownValueCount,
  };
}

const ratio = (g: { numerator: number; denominator: number }): string =>
  `${g.numerator}/${g.denominator}`;

/** The summary cell of the intent detail's KPI row (BR93.3; U40 BR402.4). */
export interface SummaryCell {
  /** The cell's number: the top FR ratio "6/7" (its unit "상위 FR" is the card's unit). */
  readonly top: string;
  /** The secondary line: "하위 FR 21/24 · NFR Met 40/44 · 끊김 2" (not-yet: "… · 아직 추적 전"). */
  readonly rest: string;
}

/**
 * U40 (BR402.4, AC9.4.3): the four values of BR93.3 split into the cell's number and its one
 * secondary line - the same values and meanings as the earlier one-line text. U20 (BR124.5):
 * while not-yet the broken term gives way to "아직 추적 전"; every other state (traced,
 * before-tracing, absent or unknown - U26 BR243.2) keeps the broken count.
 */
export function summaryCell(
  t: Translate,
  gauges: TraceGauges,
  brokenCount: number,
  traceState: TraceState | undefined,
): SummaryCell {
  const values = { sub: ratio(gauges.subFr), nfr: ratio(gauges.nfr), broken: brokenCount };
  return {
    top: ratio(gauges.topFr),
    rest: t(traceState === 'not-yet' ? 'u9.summary.restNotYet' : 'u9.summary.rest', values),
  };
}
