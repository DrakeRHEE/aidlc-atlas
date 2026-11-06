// U9 BR91.7 and BR91.8: the sub and top FR verdicts, the three gauges and the row roll-ups.
//   Sub FR, the first that holds: not-applicable (its story link is N/A, or every AC of its
//   linked stories is N/A in code-generation) -> cannot-judge (a skipped stage on the way to the
//   code - the two side branches domain-design and units-generation do not count - and no AC
//   reaching code or tests) -> broken (a broken or unit-not-found row below) -> linked (an AC
//   reaching code or tests) -> in-progress -> deferred -> unknown.
//   Top FR: all subs N/A -> N/A; only N/A and cannot-judge -> cannot-judge; the rest all linked
//   -> linked; a broken sub -> broken; an in-progress sub -> in-progress; else the worst sub. Its
//   tree row reads "partial" when it is not linked but a sub is.
//   FR gauges: linked / (all - N/A - cannot-judge). NFR gauge: Met rows / every matrix row.
//   Roll-ups: top FR = linked subs / sub denominator; sub FR and story = ACs reaching code or
//   tests / (ACs - N/A ACs); NFR, detailed NFR and the team-targets group = Met verdict rows /
//   verdict rows below; other rows none. The FR text is "linked to code or tests", not "tests
//   passed".
import type { FrGauge, NfrGauge, TraceNodeStatus } from '../../../shared/contracts/index.ts';
import type { VerificationMatrixRow } from '../../record-reader/index.ts';
import { SIDE_BRANCH_STAGES } from './links.ts';
import { walk, worse, type DraftNode } from './merge.ts';
import { verdictStatus } from './nfr.ts';

interface SubtreeFacts {
  broken: boolean;
  inProgress: boolean;
  deferred: boolean;
  codePathSkip: boolean;
  acs: Map<string, { reach: boolean; cgNotApplicable: boolean; notApplicable: boolean }>;
}

/** The facts of every row below `node` (own statuses of end rows, AC facts by AC id). */
export function subtreeFacts(node: DraftNode): SubtreeFacts {
  const facts: SubtreeFacts = {
    broken: false,
    inProgress: false,
    deferred: false,
    codePathSkip: false,
    acs: new Map(),
  };
  for (const c of node.children) {
    walk(c, (n) => {
      if (n.own === 'broken' || n.own === 'unit-not-found') facts.broken = true;
      else if (n.own === 'in-progress') facts.inProgress = true;
      else if (n.own === 'deferred') facts.deferred = true;
      else if (
        n.own === 'cannot-judge' &&
        n.markerStage &&
        !SIDE_BRANCH_STAGES.has(n.markerStage)
      ) {
        facts.codePathSkip = true;
      }
      if (n.ac) {
        const prev = facts.acs.get(n.ac.id);
        const notApplicable = n.status === 'not-applicable';
        facts.acs.set(n.ac.id, {
          reach: (prev?.reach ?? false) || n.ac.reach,
          cgNotApplicable: (prev?.cgNotApplicable ?? true) && n.ac.cgNotApplicable,
          notApplicable: (prev?.notApplicable ?? true) && notApplicable,
        });
      }
    });
  }
  return facts;
}

/** AC roll-up of a sub FR or story row: reaching ACs / (ACs - N/A ACs). */
function acRollup(facts: SubtreeFacts): { numerator: number; denominator: number } {
  let numerator = 0;
  let denominator = 0;
  for (const ac of facts.acs.values()) {
    if (ac.notApplicable) continue;
    denominator += 1;
    if (ac.reach) numerator += 1;
  }
  return { numerator, denominator };
}

/** BR91.7: the verdict of a sub FR row (or of a top FR without subs, judged as its own sub). */
export function judgeSub(node: DraftNode, storyNotApplicable: boolean): TraceNodeStatus {
  const facts = subtreeFacts(node);
  node.rollup = acRollup(facts);
  if (storyNotApplicable) return 'not-applicable';
  const acs = [...facts.acs.values()];
  if (acs.length > 0 && acs.every((a) => a.cgNotApplicable)) return 'not-applicable';
  const reach = acs.some((a) => a.reach);
  if (facts.codePathSkip && !reach) return 'cannot-judge';
  if (facts.broken) return 'broken';
  if (reach) return 'linked';
  if (facts.inProgress) return 'in-progress';
  if (facts.deferred) return 'deferred';
  return 'unknown';
}

const OUTSIDE: ReadonlySet<TraceNodeStatus> = new Set(['not-applicable', 'cannot-judge']);

/** BR91.7 top FR table over its subs' verdicts. */
export function judgeTop(subs: readonly TraceNodeStatus[]): TraceNodeStatus {
  if (subs.length === 0) return 'unknown';
  if (subs.every((s) => s === 'not-applicable')) return 'not-applicable';
  const left = subs.filter((s) => !OUTSIDE.has(s));
  if (left.length === 0) return 'cannot-judge';
  if (left.every((s) => s === 'linked')) return 'linked';
  if (left.includes('broken')) return 'broken';
  if (left.includes('in-progress')) return 'in-progress';
  return left.reduce((a, b) => worse(a, b));
}

/** BR91.7 FR gauge over a list of verdicts. */
export function frGauge(verdicts: readonly TraceNodeStatus[]): FrGauge {
  const count = (s: TraceNodeStatus): number => verdicts.filter((v) => v === s).length;
  const notApplicable = count('not-applicable');
  const cannotJudge = count('cannot-judge');
  return {
    numerator: count('linked'),
    denominator: verdicts.length - notApplicable - cannotJudge,
    notApplicable,
    cannotJudge,
    inProgress: count('in-progress'),
    broken: count('broken'),
  };
}

/** BR91.8 NFR gauge over every matrix row read (N/A and unknown stay in the denominator). */
export function nfrGauge(rows: readonly VerificationMatrixRow[]): NfrGauge {
  const statuses = rows.map((r) => verdictStatus(r.verdict));
  const count = (s: TraceNodeStatus): number => statuses.filter((v) => v === s).length;
  return {
    numerator: count('met'),
    denominator: rows.length,
    notMet: count('not-met'),
    unverified: count('unverified'),
    notApplicable: count('not-applicable'),
    unknown: count('unknown'),
  };
}

/** Met / all verdict rows below `node`. */
export function verdictRollup(node: DraftNode): { numerator: number; denominator: number } {
  let numerator = 0;
  let denominator = 0;
  for (const c of node.children) {
    walk(c, (n) => {
      if (n.kind !== 'verdict') return;
      denominator += 1;
      if (n.status === 'met') numerator += 1;
    });
  }
  return { numerator, denominator };
}

/** Story rows: the same AC count as their sub FR (BR91.7 roll-up). */
export function storyRollups(root: DraftNode): void {
  walk(root, (n) => {
    if (n.kind === 'story') n.rollup = acRollup(subtreeFacts(n));
  });
}
