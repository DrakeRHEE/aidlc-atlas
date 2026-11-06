// U13 heatmap model (BR97.2): the tint 0-40% and 0 for an empty grid, the cell names in Korean
// and English ("0건" too), and the roving moves that stop at the edges, Home and End.
import { describe, expect, it } from 'vitest';
import {
  heatCellLabel,
  heatCellParts,
  heatIntensity,
  MAX_HEAT_INTENSITY,
  nextHeatCell,
} from '../../../src/web/u8-reports-analytics/heatmap/heat-model.ts';
import { translator } from './i18n-helpers.ts';

describe('U13 heat model (BR97.2)', () => {
  it('tints a cell by its share of the largest one, up to 40%', () => {
    expect(MAX_HEAT_INTENSITY).toBe(0.4);
    expect(heatIntensity(34, 34)).toBeCloseTo(0.4, 10);
    expect(heatIntensity(17, 34)).toBeCloseTo(0.2, 10);
    expect(heatIntensity(0, 34)).toBe(0);
  });

  it('gives no tint when every cell is 0 or the numbers are not usable', () => {
    expect(heatIntensity(0, 0)).toBe(0);
    expect(heatIntensity(5, 0)).toBe(0);
    expect(heatIntensity(Number.NaN, 10)).toBe(0);
    expect(heatIntensity(50, 10)).toBeCloseTo(0.4, 10);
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
