// U38 table cell helpers (BR384.2, BR384.3; AC6.4.1; NFR9.381): the one empty-cell mark for
// the three kinds of "no value" (null, undefined, ''), values passed through as text, and the
// number-cell test. Pure - no DOM.
import { describe, expect, it } from 'vitest';
import {
  cellText,
  EMPTY_CELL,
  EMPTY_CELL_LABEL_KEY,
  isEmptyCell,
  isNumberValue,
  NUMBER_CELL_CLASS,
} from '../../../src/web/app-shell/visual/table-cells.ts';

describe('cellText (BR384.3)', () => {
  it('draws the one mark "—" for null, undefined, an empty or a blank text', () => {
    expect(EMPTY_CELL).toBe('—');
    expect([null, undefined, '', '   '].map((v) => cellText(v))).toEqual(['—', '—', '—', '—']);
  });

  it('keeps a value text as it is, a reason text included (it is a value)', () => {
    expect(cellText('$12.30')).toBe('$12.30');
    expect(cellText('가격 모름')).toBe('가격 모름');
  });

  it('turns a finite number into its text and a non-finite number into the mark', () => {
    expect(cellText(0)).toBe('0');
    expect(cellText(26)).toBe('26');
    expect(cellText(Number.NaN)).toBe(EMPTY_CELL);
    expect(cellText(Number.POSITIVE_INFINITY)).toBe(EMPTY_CELL);
  });
});

describe('isEmptyCell and isNumberValue (BR384.2)', () => {
  it('names an empty value only for the "no value" inputs', () => {
    expect(isEmptyCell(null)).toBe(true);
    expect(isEmptyCell('')).toBe(true);
    expect(isEmptyCell(0)).toBe(false);
    expect(isEmptyCell('0')).toBe(false);
  });

  it('reads numbers, money, ratios and signed percents as numbers, words and the mark not', () => {
    expect(['12', '$1.20', '26/27', '-3%', '+5%', 7].map((v) => isNumberValue(v))).toEqual([
      true,
      true,
      true,
      true,
      true,
      true,
    ]);
    expect(['가격 모름', 'n/a', EMPTY_CELL, null, ''].map((v) => isNumberValue(v))).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it('names the number cell block and the empty-cell screen-reader key', () => {
    expect(NUMBER_CELL_CLASS).toBe('atlas-num-cell');
    expect(EMPTY_CELL_LABEL_KEY).toBe('u10.visual.cell.empty');
  });
});
