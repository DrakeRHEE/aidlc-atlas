// U38 gauge cell text (BR384.5; AC6.4.3; NFR9.381): "n/m · p%" with p = round(n/m x 100) - the
// value the trace list's ProgressBar showed - and the empty mark without a denominator. Pure.
import { describe, expect, it } from 'vitest';
import {
  gaugeAria,
  gaugePercent,
  gaugeText,
} from '../../../src/web/app-shell/visual/gauge-text.ts';
import { EMPTY_CELL } from '../../../src/web/app-shell/visual/table-cells.ts';

describe('gaugeText (BR384.5)', () => {
  it('writes "n/m · p%" on one line', () => {
    expect(gaugeText(26, 27)).toBe('26/27 · 96%');
    expect(gaugeText(3, 3)).toBe('3/3 · 100%');
    expect(gaugeText(0, 4)).toBe('0/4 · 0%');
  });

  it('rounds the percent half-up like the earlier ProgressBar value', () => {
    expect(gaugePercent(1, 8)).toBe(13); // 12.5 -> 13
    expect(gaugePercent(1, 3)).toBe(33);
    expect(gaugePercent(2, 3)).toBe(67);
  });

  it('draws the empty mark for a zero denominator and for values that are not counts', () => {
    expect(gaugeText(0, 0)).toBe(EMPTY_CELL);
    expect(gaugeText(Number.NaN, 4)).toBe(EMPTY_CELL);
    expect(gaugeText(-1, 4)).toBe(EMPTY_CELL);
    expect(gaugePercent(5, 0)).toBe(0);
  });
});

describe('gaugeAria (BR384.5, NFR3.385)', () => {
  it('gives the meter values 0..100 with the percent as now and the cell text', () => {
    expect(gaugeAria(26, 27)).toEqual({ now: 96, min: 0, max: 100, text: '26/27 · 96%' });
  });

  it('has no meter without a denominator', () => {
    expect(gaugeAria(0, 0)).toBeNull();
    expect(gaugeAria(3, Number.POSITIVE_INFINITY)).toBeNull();
  });
});
