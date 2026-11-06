// U9 BR91.5 (functional-design Q2 A): NFR -> detailed NFR -> files and verdict rows.
//   - Top NFR -> detailed NFR: each unit's nfr-requirements line of the top NFR, its OK pieces
//     (NFRx.y), one row per unit (@unit). A unit without the file follows BR91.1; a file without
//     the line is a break.
//   - Below a detailed NFR only that unit's code-generation files of it and the matrix rows whose
//     target is it (no NFR design or infrastructure text). A unit without code-generation follows
//     BR91.1; a code-generation file without the line adds nothing (the verdict row is the
//     evidence).
//   - A matrix row whose target is a top NFR ID sits right below that NFR (short plans without
//     nfr-requirements).
//   - Rows no NFR took: target starting with 'T' -> "team and contract targets", otherwise ->
//     "detailed NFRs without a top NFR". The three end groups are always at the end of the roots.
//   - Verdicts: Met -> met, Not Met -> not-met, Unverified -> unverified, N/A -> not-applicable,
//     anything else -> unknown (detail = the value as written).
import type { TraceGroupId, TraceNodeStatus } from '../../../shared/contracts/index.ts';
import type { VerificationMatrixRow } from '../../record-reader/index.ts';
import { addAc, addFiles, addMissing, addBroken, linkLines, type ChainContext } from './links.ts';
import { child, newNode, type DraftNode } from './merge.ts';

const VERDICTS: Readonly<Record<string, TraceNodeStatus>> = {
  Met: 'met',
  'Not Met': 'not-met',
  Unverified: 'unverified',
  'N/A': 'not-applicable',
};

export function verdictStatus(raw: string): TraceNodeStatus {
  return VERDICTS[raw.trim()] ?? 'unknown';
}

function addVerdict(parent: DraftNode, row: VerificationMatrixRow): void {
  child(parent, 'verdict', row.targetId, null, {
    own: verdictStatus(row.verdict),
    statusDetail: row.verdict,
    upstreamId: row.targetId,
  });
}

/** The NFR roots and the three end groups (BR91.5, BR91.10 group ids). */
export function buildNfrSide(
  ctx: ChainContext,
  rows: readonly VerificationMatrixRow[],
): {
  nfrRoots: DraftNode[];
  groups: DraftNode[];
} {
  const byTarget = new Map<string, VerificationMatrixRow[]>();
  for (const row of rows) {
    const list = byTarget.get(row.targetId);
    if (list) list.push(row);
    else byTarget.set(row.targetId, [row]);
  }
  const used = new Set<VerificationMatrixRow>();
  const take = (parent: DraftNode, id: string): void => {
    for (const row of byTarget.get(id) ?? []) {
      addVerdict(parent, row);
      used.add(row);
    }
  };
  const seen = new Set<string>();
  const nfrRoots: DraftNode[] = [];
  for (const entry of ctx.index.requirementIds) {
    if (entry.kind !== 'non-functional' || entry.of !== null || seen.has(entry.id)) continue;
    seen.add(entry.id);
    const nfr = newNode('nfr', entry.id, null, { upstreamId: entry.id });
    for (const unit of ctx.index.unitFolders) {
      if (!ctx.index.hasFile('nfr-requirements', unit)) {
        addMissing(ctx, nfr, 'nfr-requirements', unit, entry.id, 'nfr-detail');
        continue;
      }
      const lines = ctx.index.lines('nfr-requirements', unit, entry.id);
      if (lines.length === 0) {
        addBroken(ctx, nfr, 'nfr-requirements', unit, entry.id, 'nfr-detail');
        continue;
      }
      const link = linkLines(lines);
      for (const m of link.markers) {
        child(nfr, 'nfr-detail', 'nfr-requirements', unit, {
          own: m.status,
          statusDetail: m.detail,
          markerStage: 'nfr-requirements',
          label: 'nfr-requirements',
        });
      }
      for (const detail of link.targets) {
        const node = child(nfr, 'nfr-detail', detail, unit, { upstreamId: detail, unitName: unit });
        if (!ctx.index.hasFile('code-generation', unit)) {
          addMissing(ctx, node, 'code-generation', unit, detail, 'file');
        } else {
          addFiles(node, linkLines(ctx.index.lines('code-generation', unit, detail)).targets, unit);
        }
        take(node, detail);
      }
    }
    take(nfr, entry.id);
    nfrRoots.push(nfr);
  }
  const group = (id: TraceGroupId): DraftNode => newNode('group', id, null, { label: id });
  const team = group('team-targets');
  const orphan = group('orphan-nfr-detail');
  const unknownStory = group('unknown-story-ac');
  for (const row of rows) {
    if (used.has(row)) continue;
    addVerdict(row.targetId.startsWith('T') ? team : orphan, row);
  }
  for (const place of ctx.index.acsWithoutStory) addAc(ctx, unknownStory, place);
  for (const [story, places] of ctx.index.acsByStory) {
    if (ctx.storiesShown.has(story)) continue;
    for (const place of places) addAc(ctx, unknownStory, place);
  }
  return { nfrRoots, groups: [team, orphan, unknownStory] };
}
