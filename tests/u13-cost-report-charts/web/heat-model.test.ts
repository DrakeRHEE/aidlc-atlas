// U13 heatmap model (BR97.2): the cell names in Korean and English ("0건" too), and the roving
// moves that stop at the edges, Home and End. U41 (BR413.1, BR413.5): the step of a cell - five
// equal parts of the largest count (Q1 A), 0 for an empty cell - replaces the 0-40% tint, and
// the count range of every step for the legend (null for a step no count can reach).
import { describe, expect, it } from 'vitest';
import {
  heatCellLabel,
  heatCellParts,
  heatStep,
  heatStepRanges,
  nextHeatCell,
} from '../../../src/web/u8-reports-analytics/heatmap/heat-model.ts';
import { translator } from './i18n-helpers.ts';

const stepsOf = (max: number): number[] =>
  Array.from({ length: max + 1 }, (_, count) => heatStep(count, max));

describe('U13 heat model (BR97.2)', () => {
  it('steps a cell by fifths of the largest one, the upper edge in the lower step (U41 BR413.1)', () => {
    // max 100: 0 | 1-20 | 21-40 | 41-60 | 61-80 | 81-100.
    expect([0, 1, 20, 21, 40, 41, 60, 61, 80, 81, 100].map((c) => heatStep(c, 100))).toEqual([
      0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5,
    ]);
    expect(stepsOf(5)).toEqual([0, 1, 2, 3, 4, 5]);
    // Fewer than five counts leave steps without a count.
    expect(stepsOf(1)).toEqual([0, 5]);
    expect(stepsOf(2)).toEqual([0, 3, 5]);
    expect(stepsOf(3)).toEqual([0, 2, 4, 5]);
  });

  it('gives step 0 when every cell is 0 or the numbers are not usable, and caps at 5', () => {
    expect(heatStep(0, 0)).toBe(0);
    expect(heatStep(5, 0)).toBe(0);
    expect(heatStep(Number.NaN, 10)).toBe(0);
    expect(heatStep(3, Number.NaN)).toBe(0);
    expect(heatStep(-2, 10)).toBe(0);
    expect(heatStep(50, 10)).toBe(5);
  });

  it('gives the count range of each step and null for an unreachable step (U41 BR413.5)', () => {
    expect(heatStepRanges(100)).toEqual([
      { from: 1, to: 20 },
      { from: 21, to: 40 },
      { from: 41, to: 60 },
      { from: 61, to: 80 },
      { from: 81, to: 100 },
    ]);
    expect(heatStepRanges(1)).toEqual([null, null, null, null, { from: 1, to: 1 }]);
    expect(heatStepRanges(3)).toEqual([
      null,
      { from: 1, to: 1 },
      null,
      { from: 2, to: 2 },
      { from: 3, to: 3 },
    ]);
    expect(heatStepRanges(0)).toEqual([null, null, null, null, null]);
    expect(heatStepRanges(Number.NaN)).toEqual([null, null, null, null, null]);
    // Every range agrees with heatStep (max 37: 1-7, 8-14, 15-22, 23-29, 30-37).
    const ranges = heatStepRanges(37);
    expect(ranges[0]).toEqual({ from: 1, to: 7 });
    for (const [i, range] of ranges.entries()) {
      expect([heatStep(range!.from, 37), heatStep(range!.to, 37)], `step ${i + 1}`).toEqual([
        i + 1,
        i + 1,
      ]);
    }
  });

  it('names a cell with the weekday, the hour and the count in Korean and English', () => {
    expect(heatCellLabel(translator('ko'), { day: 1, hour: 10 }, 34)).toBe('화요일 10시 34건');
    expect(heatCellLabel(translator('ko'), { day: 6, hour: 0 }, 0)).toBe('일요일 0시 0건');
    expect(heatCellLabel(translator('en'), { day: 1, hour: 10 }, 34)).toBe('Tuesday 10:00, 34');
    // The words around the shown count, so the cell's content is its name.
    expect(heatCellParts(translator('ko'), { day: 1, hour: 10 }, 34)).toEqual({
      before: '화요일 10시 ',
      after: '건',
    });
    expect(heatCellParts(translator('en'), { day: 1, hour: 10 }, 34)).toEqual({
      before: 'Tuesday 10:00, ',
      after: '',
    });
    // A template without the count keeps the whole name before it.
    expect(heatCellParts(() => 'no count', { day: 0, hour: 0 }, 3)).toEqual({
      before: 'no count',
      after: '',
    });
  });

  it('moves one hour with ← → and one day with ↑ ↓', () => {
    const from = { day: 3, hour: 12 };
    expect(nextHeatCell(from, 'ArrowLeft')).toEqual({ day: 3, hour: 11 });
    expect(nextHeatCell(from, 'ArrowRight')).toEqual({ day: 3, hour: 13 });
    expect(nextHeatCell(from, 'ArrowUp')).toEqual({ day: 2, hour: 12 });
    expect(nextHeatCell(from, 'ArrowDown')).toEqual({ day: 4, hour: 12 });
  });

  it('stops at the edges of the grid', () => {
    expect(nextHeatCell({ day: 0, hour: 0 }, 'ArrowLeft')).toEqual({ day: 0, hour: 0 });
    expect(nextHeatCell({ day: 0, hour: 0 }, 'ArrowUp')).toEqual({ day: 0, hour: 0 });
    expect(nextHeatCell({ day: 6, hour: 23 }, 'ArrowRight')).toEqual({ day: 6, hour: 23 });
    expect(nextHeatCell({ day: 6, hour: 23 }, 'ArrowDown')).toEqual({ day: 6, hour: 23 });
  });

  it('goes to the hours 0 and 23 of the day with Home and End, and ignores other keys', () => {
    expect(nextHeatCell({ day: 2, hour: 9 }, 'Home')).toEqual({ day: 2, hour: 0 });
    expect(nextHeatCell({ day: 2, hour: 9 }, 'End')).toEqual({ day: 2, hour: 23 });
    expect(nextHeatCell({ day: 2, hour: 9 }, 'Enter')).toBeNull();
    expect(nextHeatCell({ day: 2, hour: 9 }, 'Tab')).toBeNull();
  });
});
