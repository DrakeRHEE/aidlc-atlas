// U9 BR91.1: how a stage looks when the next stage's record is missing. The caller has already
// checked that the unit's (or the intent's) file for that stage does not exist - an existing
// file always decides first (a missing ID line in it is a break). The state file's Stage
// Progress lines are per stage, so unit stages (functional-design, code-generation, ...) are
// judged by the line of the same stage name.
import type { StageChecklistItem } from '../../../shared/contracts/index.ts';
import type { TraceNodeStatus } from '../../../shared/contracts/index.ts';

export type StageState = 'skipped' | 'pending' | 'done';

/** Marks of a stage not finished yet: not started, in progress, awaiting approval, revising. */
const PENDING_MARKS: ReadonlySet<string> = new Set([' ', '', '-', '?', 'R']);

export function stageState(
  checklist: readonly StageChecklistItem[] | null | undefined,
  stage: string,
): StageState {
  // No progress record read (an empty checklist): taken as finished, so the gap is a break.
  if (!checklist || checklist.length === 0) return 'done';
  const line = checklist.find((item) => item.stage === stage);
  // The plan has no such stage (short plans of samples and older records, review R-02).
  if (!line) return 'skipped';
  if ((line.mode ?? '').trim().toUpperCase() === 'SKIP' || line.mark === 'S') return 'skipped';
  if (PENDING_MARKS.has(line.mark)) return 'pending';
  // x and any unknown mark: finished.
  return 'done';
}

/** The row status of a missing next record in each state. */
export function missingStatus(state: StageState): TraceNodeStatus {
  if (state === 'skipped') return 'cannot-judge';
  if (state === 'pending') return 'in-progress';
  return 'broken';
}
