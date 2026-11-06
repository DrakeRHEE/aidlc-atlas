// U13 activity heatmap (C23 GET /reports/activity; BR97.1, performance-design.md section 3).
// Pure: the period's [startMs, endMs), the time zone and the inputs are passed in by
// value-metrics/index.ts. Activity = one audit entry of any intent (the AuditTimeSlot's
// ascending times, cut to the period by binary search); human activity = one human decision
// point (U4 isHumanDecision, occurredAt in the period). Each instant goes through the C24
// wallClockCell: a repeated wall-clock hour (daylight saving ends) lands in one cell, a skipped
// one never comes out. total is the sum of the cells.
import {
  HEATMAP_DAYS,
  HEATMAP_HOURS,
  type ActivityHeatmap,
  type DateRange,
  type DecisionEvent,
} from '../../../shared/contracts/index.ts';
import { wallClockCell } from '../../../shared/time-rules/index.ts';
import { isHumanDecision } from '../../u4-decisions-time/index.ts';
import { inPeriod, msOf } from '../calc/inputs.ts';

export interface ActivityInput {
  readonly period: DateRange;
  readonly startMs: number;
  readonly endMs: number;
  readonly timeZone: string;
}

/** The first index of an ascending list whose value is >= t. */
export function lowerBound(sorted: Float64Array, t: number): number {
  let low = 0;
  let high = sorted.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sorted[mid]! < t) low = mid + 1;
    else high = mid;
  }
  return low;
}

const emptyCells = (): number[][] =>
  Array.from({ length: HEATMAP_DAYS }, () => new Array<number>(HEATMAP_HOURS).fill(0));

function heatmapOf(input: ActivityInput, humanOnly: boolean, cells: number[][]): ActivityHeatmap {
  let total = 0;
  let max = 0;
  for (const row of cells) {
    for (const n of row) {
      total += n;
      if (n > max) max = n;
    }
  }
  return { period: input.period, humanOnly, cells, max, total };
}

function place(cells: number[][], instant: number, timeZone: string): void {
  const { weekday, hour } = wallClockCell(instant, timeZone);
  const row = cells[weekday];
  if (row !== undefined && hour >= 0 && hour < HEATMAP_HOURS) row[hour] = (row[hour] ?? 0) + 1;
}

/** BR97.1 humanOnly false: every audit entry time in [startMs, endMs). */
export function auditActivity(
  times: Iterable<Float64Array>,
  input: ActivityInput,
): ActivityHeatmap {
  const cells = emptyCells();
  for (const sorted of times) {
    const end = lowerBound(sorted, input.endMs);
    for (let i = lowerBound(sorted, input.startMs); i < end; i += 1) {
      place(cells, sorted[i]!, input.timeZone);
    }
  }
  return heatmapOf(input, false, cells);
}

/** BR97.1 humanOnly true: every human decision point whose occurredAt is in the period. */
export function humanActivity(
  events: readonly DecisionEvent[],
  input: ActivityInput,
): ActivityHeatmap {
  const cells = emptyCells();
  for (const e of events) {
    if (!isHumanDecision(e)) continue;
    const t = msOf(e.occurredAt);
    if (Number.isFinite(t) && inPeriod(t, input.startMs, input.endMs)) {
      place(cells, t, input.timeZone);
    }
  }
  return heatmapOf(input, true, cells);
}
