// U13 activity heatmap model (BR97.2, interaction-spec.md ActivityHeatmap; the lazy
// `report-charts` chunk). Pure: the tint of a cell (0 to 40% of the series.value colour by its
// share of the largest cell - the 40% cap keeps the cell text at 4.5:1 in light and dark), the
// cell's accessible name ("화요일 10시 34건", "0건" too) and the roving-focus move of the
// arrow keys, Home and End inside the 7 x 24 grid (stopping at the edges).
import { HEATMAP_DAYS, HEATMAP_HOURS } from '../../../shared/contracts/index.ts';
import type { Translate } from '../../app-shell/messages.ts';

/** BR97.2: the highest tint (share of the series.value colour). */
export const MAX_HEAT_INTENSITY = 0.4;

export interface HeatCell {
  /** 0 = Monday ... 6 = Sunday. */
  readonly day: number;
  /** 0 ... 23. */
  readonly hour: number;
}

/** 0 ... 0.4 by count / max; 0 when max is 0 or the values are not usable. */
export function heatIntensity(count: number, max: number): number {
  if (!(max > 0) || !(count > 0)) return 0;
  return (Math.min(count, max) / max) * MAX_HEAT_INTENSITY;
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
