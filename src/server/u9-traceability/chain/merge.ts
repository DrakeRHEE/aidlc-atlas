// U9 BR91.6: the rows of the chain while it is built, merging and status roll-up.
//   - Rows with the same kind, id and unit under one parent are one row (children joined, the
//     worse own status kept: broken > unit-not-found > unknown > in-progress > deferred >
//     not-applicable > cannot-judge > linked - C16).
//   - Top and sub FR rows get the BR91.7 verdict (gauges.ts). End rows (files, verdicts and the
//     broken / skipped / in-progress marker rows) keep their own status. Every other row rolls
//     up from its children: not-applicable and cannot-judge children left out; all the rest
//     linked -> linked; some linked -> partial; none linked -> the worst child; nothing left ->
//     not-applicable when every child is, otherwise cannot-judge. A verdict child 'met' counts
//     as linked.
import type {
  TraceFileKind,
  TraceNodeKind,
  TraceNodeStatus,
} from '../../../shared/contracts/index.ts';

/** What an AC row knows about its links (BR91.4, BR91.7). */
export interface AcFacts {
  readonly id: string;
  /** A code-generation link of the AC or one of its BRs reaches a code or test file. */
  readonly reach: boolean;
  /** Every code-generation line of the AC is N/A (at least one). */
  readonly cgNotApplicable: boolean;
}

export interface DraftNode {
  readonly kind: TraceNodeKind;
  readonly id: string;
  readonly unit: string | null;
  upstreamId: string | null;
  label: string;
  /** Own status of end rows; null until rolled up or judged. */
  own: TraceNodeStatus | null;
  /** The status after roll-up (or the verdict of FR rows). */
  status: TraceNodeStatus;
  statusDetail: string | null;
  unitName: string | null;
  fileKind: TraceFileKind | null;
  readonly children: DraftNode[];
  readonly byKey: Map<string, DraftNode>;
  /** Marker rows: the stage whose record is missing (BR91.1). */
  markerStage: string | null;
  ac: AcFacts | null;
  rollup: { numerator: number; denominator: number } | null;
}

export interface DraftInit {
  readonly upstreamId?: string | null;
  readonly label?: string;
  readonly own?: TraceNodeStatus | null;
  readonly statusDetail?: string | null;
  readonly unitName?: string | null;
  readonly fileKind?: TraceFileKind | null;
  readonly markerStage?: string | null;
}

/** Merge order of own statuses, worst first (C16 with the two "outside" values after it). */
const MERGE_ORDER: readonly TraceNodeStatus[] = [
  'broken',
  'unit-not-found',
  'not-met',
  'unknown',
  'unverified',
  'in-progress',
  'deferred',
  'not-applicable',
  'cannot-judge',
  'partial',
  'linked',
  'met',
];
const mergeRank = (s: TraceNodeStatus): number => MERGE_ORDER.indexOf(s);

export const worse = (a: TraceNodeStatus, b: TraceNodeStatus): TraceNodeStatus =>
  mergeRank(a) <= mergeRank(b) ? a : b;

export function newNode(
  kind: TraceNodeKind,
  id: string,
  unit: string | null,
  init: DraftInit = {},
): DraftNode {
  return {
    kind,
    id,
    unit,
    upstreamId: init.upstreamId ?? null,
    label: init.label ?? id,
    own: init.own ?? null,
    status: init.own ?? 'unknown',
    statusDetail: init.statusDetail ?? null,
    unitName: init.unitName ?? unit,
    fileKind: init.fileKind ?? null,
    children: [],
    byKey: new Map(),
    markerStage: init.markerStage ?? null,
    ac: null,
    rollup: null,
  };
}

const keyOf = (kind: TraceNodeKind, id: string, unit: string | null): string =>
  `${kind}\u0000${id}\u0000${unit ?? ''}`;

/** The child of `parent` with this kind, id and unit: the existing one (merged) or a new one. */
export function child(
  parent: DraftNode,
  kind: TraceNodeKind,
  id: string,
  unit: string | null,
  init: DraftInit = {},
): DraftNode {
  const key = keyOf(kind, id, unit);
  const found = parent.byKey.get(key);
  if (found) {
    if (init.own) {
      found.own = found.own ? worse(found.own, init.own) : init.own;
      found.status = found.own;
    }
    if (found.statusDetail === null && init.statusDetail) found.statusDetail = init.statusDetail;
    return found;
  }
  const node = newNode(kind, id, unit, init);
  parent.byKey.set(key, node);
  parent.children.push(node);
  return node;
}

/** Roll-up order for "the worst child" (BR91.6), worst first. */
const ROLLUP_ORDER: readonly TraceNodeStatus[] = [
  'broken',
  'unit-not-found',
  'not-met',
  'unknown',
  'unverified',
  'in-progress',
  'deferred',
  'partial',
];

const OUTSIDE: ReadonlySet<TraceNodeStatus> = new Set(['not-applicable', 'cannot-judge']);

/** BR91.6 roll-up of one row from its children's statuses. */
export function rollUp(children: readonly TraceNodeStatus[]): TraceNodeStatus {
  const left = children.filter((s) => !OUTSIDE.has(s)).map((s) => (s === 'met' ? 'linked' : s));
  if (left.length === 0) {
    return children.every((s) => s === 'not-applicable') ? 'not-applicable' : 'cannot-judge';
  }
  if (left.every((s) => s === 'linked')) return 'linked';
  if (left.some((s) => s === 'linked')) return 'partial';
  let worst: TraceNodeStatus = left[0]!;
  for (const s of left) {
    if (
      ROLLUP_ORDER.indexOf(s) >= 0 &&
      (ROLLUP_ORDER.indexOf(worst) < 0 || ROLLUP_ORDER.indexOf(s) < ROLLUP_ORDER.indexOf(worst))
    ) {
      worst = s;
    }
  }
  return worst;
}

/** Rolls up every row below `node` (post-order); FR rows are skipped (judged elsewhere). */
export function rollUpTree(node: DraftNode): void {
  for (const c of node.children) rollUpTree(c);
  if (node.own !== null) {
    node.status = node.own;
    return;
  }
  if (node.kind === 'fr' || node.kind === 'sub-fr') return;
  node.status = rollUp(node.children.map((c) => c.status));
}

/** Visits `node` and every row below it. */
export function walk(node: DraftNode, visit: (n: DraftNode) => void): void {
  visit(node);
  for (const c of node.children) walk(c, visit);
}
