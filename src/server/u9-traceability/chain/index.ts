// U9 chain of one intent (BR91.1-BR91.10; functional-design entities.md TraceChain, TraceNode):
// a pure calculation over one readIntentTrace result and the intent's Stage Progress lines. No
// clock and no file system (ESLint). The records are indexed once; the FR side, the NFR side and
// the three end groups are built, rolled up, judged and given their nodePaths; every row is
// indexed by nodePath (the long form of a hashed path too).
import {
  MAX_TRACE_READ_ISSUES,
  TRACE_TEXT_LIMITS,
  type FrGauge,
  type NfrGauge,
  type StageChecklistItem,
  type TraceFileKind,
  type TraceGauges,
  type TraceNodeKind,
  type TraceNodeStatus,
  type TraceReadIssueView,
  type TraceReadReason,
  type TraceRollup,
} from '../../../shared/contracts/index.ts';
import type { IntentTraceRecords } from '../../record-reader/index.ts';
import { frGauge, judgeSub, judgeTop, nfrGauge, storyRollups, verdictRollup } from './gauges.ts';
import {
  addRequirementLinks,
  CHAIN_STAGES,
  indexRecords,
  isUnknownLine,
  type ChainContext,
} from './links.ts';
import { child, newNode, rollUpTree, type DraftNode } from './merge.ts';
import { buildNfrSide, verdictStatus } from './nfr.ts';
import { cut, longPathOf, nodePathOf } from './node-path.ts';

export { stageState, missingStatus, type StageState } from './stage-state.ts';
export { pct, nodePathOf, longPathOf } from './node-path.ts';

/** One row of the chain (C15 TraceNodeView on the server side). */
export interface TraceNode {
  readonly nodePath: string;
  /** The path before hashing (children are built from it; not in answers). */
  readonly longPath: string;
  readonly kind: TraceNodeKind;
  readonly upstreamId: string | null;
  readonly label: string;
  readonly truncated: boolean;
  readonly status: TraceNodeStatus;
  readonly statusDetail: string | null;
  readonly unitName: string | null;
  readonly fileKind: TraceFileKind | null;
  readonly rollup: TraceRollup | null;
  readonly children: readonly TraceNode[];
}

export interface TraceChain {
  readonly hasTrace: boolean;
  readonly roots: readonly TraceNode[];
  readonly byPath: ReadonlyMap<string, TraceNode>;
  readonly gauges: TraceGauges;
  /** Distinct broken record links (BR91.6). */
  readonly brokenCount: number;
  /** Read issues with paths relative to the intent folder, the first 200. */
  readonly readIssues: readonly TraceReadIssueView[];
  readonly readIssueCount: number;
  readonly unknownValueCount: number;
  /** Coverage lines + matrix rows read (the detail cache's size budget). */
  readonly lineCount: number;
}

const ZERO_FR: FrGauge = {
  numerator: 0,
  denominator: 0,
  notApplicable: 0,
  cannotJudge: 0,
  inProgress: 0,
  broken: 0,
};
const ZERO_NFR: NfrGauge = {
  numerator: 0,
  denominator: 0,
  notMet: 0,
  unverified: 0,
  notApplicable: 0,
  unknown: 0,
};

/** A workspace-relative issue path made relative to the intent folder (security-design 3). */
function relativeIssues(records: IntentTraceRecords, intentDir: string): TraceReadIssueView[] {
  const prefix = `${intentDir.replace(/\/+$/, '')}/`;
  return records.issues.slice(0, MAX_TRACE_READ_ISSUES).map((issue) => {
    const path = issue.filePath;
    const rel = path.startsWith(prefix)
      ? path.slice(prefix.length)
      : path === intentDir
        ? ''
        : (path.split('/').at(-1) ?? '');
    return { filePath: rel, line: issue.line, reason: issue.reason as TraceReadReason };
  });
}

/** BR91.3: the FR roots (a sub FR whose top does not exist is a top FR of its own). */
function buildFrSide(ctx: ChainContext): {
  roots: DraftNode[];
  subs: TraceNodeStatus[];
  tops: TraceNodeStatus[];
  judge: () => void;
} {
  const ids = ctx.index.requirementIds.filter((e) => e.kind === 'functional');
  const tops = new Set(ids.filter((e) => e.of === null).map((e) => e.id));
  const roots: DraftNode[] = [];
  const subsOf = new Map<DraftNode, DraftNode[]>();
  const rootOf = new Map<string, DraftNode>();
  const isSub = (e: { of: string | null }): boolean => e.of !== null && tops.has(e.of);
  // requirementIds already keep the first of each id (BR90.3).
  for (const entry of ids) {
    if (isSub(entry) || rootOf.has(entry.id)) continue;
    const top = newNode('fr', entry.id, null, { upstreamId: entry.id });
    roots.push(top);
    rootOf.set(entry.id, top);
    subsOf.set(top, []);
  }
  for (const entry of ids) {
    if (!isSub(entry)) continue;
    const parentTop = rootOf.get(entry.of!)!;
    const sub = child(parentTop, 'sub-fr', entry.id, null, { upstreamId: entry.id });
    if (!subsOf.get(parentTop)!.includes(sub)) subsOf.get(parentTop)!.push(sub);
    addRequirementLinks(ctx, sub, entry.id);
  }
  // Tops without subs (and orphan subs) link their own stories (they are their own sub).
  for (const top of roots) {
    if (subsOf.get(top)!.length === 0) addRequirementLinks(ctx, top, top.id);
  }
  const storyNa = (id: string): boolean => {
    const lines = ctx.index.lines('user-stories', null, id);
    return lines.length > 0 && lines.every((l) => l.status.trim() === 'N/A');
  };
  const subVerdicts: TraceNodeStatus[] = [];
  const topVerdicts: TraceNodeStatus[] = [];
  const judge = (): void => {
    for (const top of roots) {
      const subs = subsOf.get(top)!;
      const verdicts =
        subs.length === 0
          ? [judgeSub(top, storyNa(top.id))]
          : subs.map((sub) => {
              const v = judgeSub(sub, storyNa(sub.id));
              sub.status = v;
              return v;
            });
      subVerdicts.push(...verdicts);
      const verdict = judgeTop(verdicts);
      topVerdicts.push(verdict);
      const linked = verdicts.filter((v) => v === 'linked').length;
      const outside = verdicts.filter((v) => v === 'not-applicable' || v === 'cannot-judge').length;
      top.rollup = { numerator: linked, denominator: verdicts.length - outside };
      top.status = verdict !== 'linked' && subs.length > 0 && linked > 0 ? 'partial' : verdict;
    }
  };
  return { roots, subs: subVerdicts, tops: topVerdicts, judge };
}

function finalize(
  draft: DraftNode,
  parentLong: string | null,
  byPath: Map<string, TraceNode>,
): TraceNode {
  const longPath = longPathOf(parentLong, draft.kind, draft.id, draft.unit);
  const nodePath = nodePathOf(longPath);
  const label = cut(draft.label, TRACE_TEXT_LIMITS.label);
  const upstream =
    draft.upstreamId === null ? null : cut(draft.upstreamId, TRACE_TEXT_LIMITS.upstreamId);
  const detail =
    draft.statusDetail === null ? null : cut(draft.statusDetail, TRACE_TEXT_LIMITS.statusDetail);
  const children: TraceNode[] = [];
  const node: TraceNode = {
    nodePath,
    longPath,
    kind: draft.kind,
    upstreamId: upstream?.text ?? null,
    label: label.text,
    truncated: label.cut || (upstream?.cut ?? false) || (detail?.cut ?? false),
    status: draft.status,
    statusDetail: detail?.text ?? null,
    unitName: draft.unitName,
    fileKind: draft.fileKind,
    rollup: draft.rollup,
    children,
  };
  byPath.set(nodePath, node);
  if (longPath !== nodePath) byPath.set(longPath, node);
  for (const c of draft.children) children.push(finalize(c, longPath, byPath));
  return node;
}

function unknownValues(records: IntentTraceRecords): number {
  let count = 0;
  for (const file of records.files) {
    if (!CHAIN_STAGES.has(file.stage)) continue;
    for (const line of file.coverage) if (isUnknownLine(line)) count += 1;
  }
  for (const row of records.matrix.rows) if (verdictStatus(row.verdict) === 'unknown') count += 1;
  return count;
}

/** The list summary of one intent (BR92.3): the same judging, without rows, paths or roll-ups. */
export interface ChainSummary {
  readonly hasTrace: boolean;
  readonly gauges: TraceGauges;
  readonly brokenCount: number;
}

/**
 * BR92.3: the gauges and broken links of one intent for the list summary. The verdicts come
 * from the same build as buildChain (so both always agree); the rows are not rolled up, given
 * paths or indexed, which the list never shows (performance-design.md section 5).
 */
export function summarizeChain(
  records: IntentTraceRecords,
  checklist: readonly StageChecklistItem[] | null | undefined,
): ChainSummary {
  const hasTrace = records.files.length > 0 || records.matrix.rows.length > 0;
  if (!hasTrace) {
    return { hasTrace, gauges: { topFr: ZERO_FR, subFr: ZERO_FR, nfr: ZERO_NFR }, brokenCount: 0 };
  }
  const ctx: ChainContext = {
    index: indexRecords(records, checklist ?? null),
    broken: new Set(),
    storiesShown: new Set(),
  };
  const fr = buildFrSide(ctx);
  buildNfrSide(ctx, records.matrix.rows);
  fr.judge();
  return {
    hasTrace,
    gauges: {
      topFr: frGauge(fr.tops),
      subFr: frGauge(fr.subs),
      nfr: nfrGauge(records.matrix.rows),
    },
    brokenCount: ctx.broken.size,
  };
}

/** BR91 chain of one intent (`intentDir`: the intent folder relative to the workspace root). */
export function buildChain(
  records: IntentTraceRecords,
  checklist: readonly StageChecklistItem[] | null | undefined,
  intentDir: string,
): TraceChain {
  const readIssues = relativeIssues(records, intentDir);
  const lineCount =
    records.files.reduce((n, f) => n + f.coverage.length, 0) + records.matrix.rows.length;
  const base = {
    readIssues,
    readIssueCount: records.issues.length,
    unknownValueCount: unknownValues(records),
    lineCount,
  };
  const hasTrace = records.files.length > 0 || records.matrix.rows.length > 0;
  if (!hasTrace) {
    return {
      ...base,
      hasTrace,
      roots: [],
      byPath: new Map(),
      gauges: { topFr: ZERO_FR, subFr: ZERO_FR, nfr: ZERO_NFR },
      brokenCount: 0,
    };
  }
  const ctx: ChainContext = {
    index: indexRecords(records, checklist ?? null),
    broken: new Set(),
    storiesShown: new Set(),
  };
  const fr = buildFrSide(ctx);
  const nfr = buildNfrSide(ctx, records.matrix.rows);
  const drafts = [...fr.roots, ...nfr.nfrRoots, ...nfr.groups];
  for (const root of drafts) rollUpTree(root);
  fr.judge();
  for (const root of fr.roots) storyRollups(root);
  for (const root of nfr.nfrRoots) {
    root.rollup = verdictRollup(root);
    for (const d of root.children) if (d.kind === 'nfr-detail') d.rollup = verdictRollup(d);
  }
  nfr.groups[0]!.rollup = verdictRollup(nfr.groups[0]!);
  const byPath = new Map<string, TraceNode>();
  const roots = drafts.map((d) => finalize(d, null, byPath));
  return {
    ...base,
    hasTrace,
    roots,
    byPath,
    gauges: {
      topFr: frGauge(fr.tops),
      subFr: frGauge(fr.subs),
      nfr: nfrGauge(records.matrix.rows),
    },
    brokenCount: ctx.broken.size,
  };
}
