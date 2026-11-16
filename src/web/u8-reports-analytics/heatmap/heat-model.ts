// U13 activity heatmap model (BR97.2, interaction-spec.md ActivityHeatmap; the lazy
// `report-charts` chunk). Pure: the cell's accessible name ("화요일 10시 34건", "0건" too) and
// the roving-focus move of the arrow keys, Home and End inside the 7 x 24 grid (stopping at the
// edges). U41 (BR413.1, BR413.5; requester FD Q1 A): the step of a cell - five equal parts of the
// largest count, 0 for an empty cell - replaces the 0-40% tint, and the count range of each step
// is the legend's screen-reader text.
import { HEATMAP_DAYS, HEATMAP_HOURS } from '../../../shared/contracts/index.ts';
import type { Translate } from '../../app-shell/messages.ts';

/** U41: the number of steps (the --atlas-g-heat-1..5 colours). */
export const HEAT_STEPS = 5;

export interface HeatCell {
  /** 0 = Monday ... 6 = Sunday. */
  readonly day: number;
  /** 0 ... 23. */
  readonly hour: number;
}

/**
 * U41 (BR413.1): 0 for no count (or values that are not usable), else ceil(count / max x 5) in
 * 1-5 - so 0-20% of the largest count (20% included) is 1, ..., 80-100% is 5.
 */
export function heatStep(count: number, max: number): number {
  if (!(max > 0) || !(count > 0)) return 0;
  return Math.max(1, Math.min(HEAT_STEPS, Math.ceil((Math.min(count, max) * HEAT_STEPS) / max)));
}

export interface HeatStepRange {
  readonly from: number;
  readonly to: number;
}

/**
 * U41 (BR413.5): the whole counts of each step 1-5 for the largest count `max`, null for a step no
 * count can reach (a max under 5 leaves some empty; an unusable max leaves all).
 */
export function heatStepRanges(max: number): readonly (HeatStepRange | null)[] {
  return Array.from({ length: HEAT_STEPS }, (_, i) => {
    if (!(max > 0)) return null;
    const from = Math.floor((i * max) / HEAT_STEPS) + 1;
    const to = Math.floor(((i + 1) * max) / HEAT_STEPS);
    return from <= to ? { from, to } : null;
  });
}

/** "월요일" ... "일요일" / "Monday" ... */
export const dayName = (t: Translate, day: number): string => t(`u8.heat.day.${day}`);

/** "화요일 10시 34건" / "Tuesday 10:00, 34". */
export const heatCellLabel = (t: Translate, cell: HeatCell, count: number): string =>
  t('u8.heat.cell', { day: dayName(t, cell.day), hour: cell.hour, count });

const COUNT_MARK = '\u0000';

/**
 * The cell name around its count ("화요일 10시 " + "34" + "건"): the cell's accessible name is
 * its content - the words before and after hidden, the count shown - so the visible number is
 * part of the name (axe label-content-name-mismatch).
 */
export function heatCellParts(
  t: Translate,
  cell: HeatCell,
  count: number,
): { before: string; after: string } {
  const text = t('u8.heat.cell', { day: dayName(t, cell.day), hour: cell.hour, count: COUNT_MARK });
  const at = text.indexOf(COUNT_MARK);
  if (at < 0) return { before: heatCellLabel(t, cell, count), after: '' };
  return { before: text.slice(0, at), after: text.slice(at + COUNT_MARK.length) };
}

const clamp = (value: number, max: number): number => Math.max(0, Math.min(max, value));

/**
 * The cell a key moves to: ← → one hour, ↑ ↓ one day, Home / End the day's 0 and 23 hours;
 * edges stop the move. null for any other key (the grid does not handle it).
 */
export function nextHeatCell(cell: HeatCell, key: string): HeatCell | null {
  switch (key) {
    case 'ArrowLeft':
      return { day: cell.day, hour: clamp(cell.hour - 1, HEATMAP_HOURS - 1) };
    case 'ArrowRight':
      return { day: cell.day, hour: clamp(cell.hour + 1, HEATMAP_HOURS - 1) };
    case 'ArrowUp':
      return { day: clamp(cell.day - 1, HEATMAP_DAYS - 1), hour: cell.hour };
    case 'ArrowDown':
      return { day: clamp(cell.day + 1, HEATMAP_DAYS - 1), hour: cell.hour };
    case 'Home':
      return { day: cell.day, hour: 0 };
    case 'End':
      return { day: cell.day, hour: HEATMAP_HOURS - 1 };
    default:
      return null;
  }
}
