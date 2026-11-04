// BR27.3 / BR30.1: timeline rows - the state file's stage list in its order and phase groups,
// with the marks as row status and the runs as times (C12). Stages that have runs but are not
// in the state file come last. Construction rows carry one sub-row per unit (BR27.2).
import type { StageChecklistItem, StageRun } from '../../../shared/contracts/index.ts';
import { stageTotals, type StageTotal } from '../../../shared/time-rules/index.ts';

export type RowStatus =
  'complete' | 'in-progress' | 'awaiting' | 'revising' | 'skipped' | 'planned' | 'unknown';

export interface UnitRow {
  readonly unit: string;
  readonly elapsedHours: number;
  readonly waitHours: number;
  readonly status: RowStatus;
}

export interface TimelineRow {
  readonly stage: string;
  readonly phase: string | null;
  readonly status: RowStatus;
  /** The mark as written (shown for unknown marks). */
  readonly mark: string | null;
  /** null: no run of the stage (no time to show). */
  readonly totals: StageTotal | null;
  readonly units: readonly UnitRow[];
}

const MARK_STATUS: Readonly<Record<string, RowStatus>> = {
  x: 'complete',
  X: 'complete',
  '-': 'in-progress',
  '?': 'awaiting',
  R: 'revising',
  S: 'skipped',
  ' ': 'planned',
};

function statusOfRuns(runs: readonly StageRun[]): RowStatus {
  const last = runs[runs.length - 1];
  if (!last) return 'planned';
  if (runs.some((r) => r.completedAt === null)) {
    if (last.outcome === 'awaiting-approval') return 'awaiting';
    if (last.outcome === 'revising') return 'revising';
    return 'in-progress';
  }
  return last.outcome === 'approved' ? 'complete' : 'in-progress';
}

function statusOfItem(item: StageChecklistItem): RowStatus {
  if (item.mode === 'SKIP') return 'skipped';
  return MARK_STATUS[item.mark] ?? 'unknown';
}

export function buildTimelineRows(
  checklist: readonly StageChecklistItem[],
  runs: readonly StageRun[],
  now: number,
): TimelineRow[] {
  const totals = new Map(stageTotals(runs, now).map((t) => [t.stage, t]));
  const runsOf = (stage: string) => runs.filter((r) => r.stage === stage);
  const unitRows = (stage: string): UnitRow[] => {
    const total = totals.get(stage);
    return (total?.units ?? []).map((u) => ({
      unit: u.unit,
      elapsedHours: u.elapsedHours,
      waitHours: u.waitHours,
      status: statusOfRuns(runsOf(stage).filter((r) => r.unit === u.unit)),
    }));
  };
  const rows: TimelineRow[] = [];
  const seen = new Set<string>();
  for (const item of checklist) {
    if (seen.has(item.stage)) continue;
    seen.add(item.stage);
    const status = statusOfItem(item);
    rows.push({
      stage: item.stage,
      phase: item.phase,
      status,
      mark: item.mark,
      totals: status === 'skipped' ? null : (totals.get(item.stage) ?? null),
      units: unitRows(item.stage),
    });
  }
  for (const run of runs) {
    if (seen.has(run.stage)) continue;
    seen.add(run.stage);
    rows.push({
      stage: run.stage,
      phase: run.phase,
      status: statusOfRuns(runsOf(run.stage)),
      mark: null,
      totals: totals.get(run.stage) ?? null,
      units: unitRows(run.stage),
    });
  }
  return rows;
}
