// U17 (BR130.1, BR130.2; performance-design.md section 2): the phase groups of the gantt as one
// O(R) pass over the rows buildGanttRows already made. A group is NOT a row kind: GanttModel
// keeps its rows and only says which rows belong to which group, so no GanttRow field is
// invented and `axisOf` is untouched (review R-4).
//   order       - the five known phases in this fixed order, then ONE catch-all group last
//   phase of a  - row.attribution?.phase ?? row.phase, compared after trim() + toLowerCase(),
//     row         so a node phase written 'Operation' lands in 오퍼레이션 and not in 기타
//   catch-all   - every row whose grouping phase is null, blank or not one of the five,
//                 including a phase a plugin author invented (Q1 A, Q2 A); it reuses the
//                 existing neutral label, so there is no new message key and no new colour
//   stageCount  - the group's `stage` and `head` rows (unit rows excluded: a Construction stage
//                 with three units counts once; a bar-less planned plugin row counts)
//   elapsed     - the bars of those SAME rows only - a head bar already covers its unit bars,
//                 so adding the unit rows too would double count (review R-2)
// A group with no rows is not emitted. Total function: nothing throws, whatever the phase text.
// U40 (BR401.2): the name match is the shared app-shell canonicalPhase, the same one the
// intent detail's phase strip uses, so the two never disagree.
import { canonicalPhase, PHASE_IDS, type PhaseId } from '../../app-shell/visual/phase-progress.ts';
import { semanticColor, type SemanticMeaning } from '../../app-shell/visual/index.ts';
import type { GanttRow } from './gantt-rows.ts';

/** Key of the one catch-all group, always last (Q1 A). */
export const OTHER_GROUP = 'other';

const ORDER: readonly string[] = [...PHASE_IDS, OTHER_GROUP];

export interface GanttPhaseGroup {
  /** One of the five phase names, or 'other' for the catch-all. */
  readonly key: string;
  /** Message key of the phase label; 'other' reuses the existing neutral label ('기타'). */
  readonly label: string;
  /** phase.<phase> for the five, otherwise neutral. */
  readonly meaning: SemanticMeaning;
  /** The ids of this group's rows, in GanttModel.rows order. */
  readonly rowIds: readonly string[];
  /** How many `stage` and `head` rows the group holds. */
  readonly stageCount: number;
  /** Sum of the elapsedHours of the bars of those same rows. */
  readonly elapsedHours: number;
}

interface Bucket {
  readonly rowIds: string[];
  stageCount: number;
  elapsedHours: number;
}

/** BR130.1: the grouping phase of a row - the node phase of a plugin row, else its own. */
export function groupKeyOf(row: GanttRow): string {
  return canonicalPhase(row.attribution?.phase ?? row.phase) ?? OTHER_GROUP;
}

const meaningOf = (key: string): SemanticMeaning =>
  key === OTHER_GROUP ? 'neutral' : `phase.${key as PhaseId}`;

export function buildGanttGroups(rows: readonly GanttRow[]): GanttPhaseGroup[] {
  const buckets = new Map<string, Bucket>();
  for (const row of rows) {
    const key = groupKeyOf(row);
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { rowIds: [], stageCount: 0, elapsedHours: 0 };
      buckets.set(key, bucket);
    }
    bucket.rowIds.push(row.id);
    if (row.kind === 'unit') continue;
    bucket.stageCount += 1;
    for (const bar of row.bars) bucket.elapsedHours += bar.elapsedHours;
  }
  const groups: GanttPhaseGroup[] = [];
  for (const key of ORDER) {
    const bucket = buckets.get(key);
    if (!bucket) continue;
    const meaning = meaningOf(key);
    groups.push({
      key,
      label: semanticColor(meaning).labelKey,
      meaning,
      rowIds: bucket.rowIds,
      stageCount: bucket.stageCount,
      elapsedHours: bucket.elapsedHours,
    });
  }
  return groups;
}
