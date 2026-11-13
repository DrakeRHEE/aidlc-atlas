// U38 table cell helpers (BR384.2, BR384.3; FR6.5, SG-25, SG-26; frontend-components.md section
// 7): the one empty-cell mark and the pure text rules behind it. A cell with no value shows
// EMPTY_CELL ("—") - never an empty string and never a hand-written dash - and screen readers hear
// "값 없음" / "no value" (NumberCell.tsx draws that hidden text). A text that names the reason
// of one cell only ("가격 모름", "시간 정보 없음") is a value, not an empty cell, so it stays.
// Pure: no React, no clock, no I/O, so the whole file is covered by its own unit test.

/** The one mark of a cell without a value (BR384.3). */
export const EMPTY_CELL = '—';

/** The message key of the screen-reader text of EMPTY_CELL ("값 없음"). */
export const EMPTY_CELL_LABEL_KEY = 'u10.visual.cell.empty';

/** The CSS block of a number cell and its header: end-aligned, tabular figures (BR384.2). */
export const NUMBER_CELL_CLASS = 'atlas-num-cell';

/** A value a table cell may receive; null, undefined and '' mean "no value". */
export type CellValue = string | number | null | undefined;

/** True when the cell has no value to show (null, undefined, '' or a non-finite number). */
export function isEmptyCell(value: CellValue): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'number') return !Number.isFinite(value);
  return value.trim() === '';
}

/** BR384.3: the text of a cell - its value as text, or EMPTY_CELL when it has none. */
export function cellText(value: CellValue): string {
  if (isEmptyCell(value)) return EMPTY_CELL;
  return typeof value === 'number' ? String(value) : (value as string);
}

/**
 * BR384.2: whether a cell value reads as a number (a finite number, or a text whose first
 * character after an optional sign or currency mark is a digit: "12", "$1.20", "26/27", "-3%").
 * The empty mark is not a number.
 */
export function isNumberValue(value: CellValue): boolean {
  if (isEmptyCell(value)) return false;
  if (typeof value === 'number') return true;
  return /^[+-]?[$€£¥₩]?\d/.test((value as string).trim());
}
