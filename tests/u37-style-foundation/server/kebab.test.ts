// U37 token name reading (NFR3.371, logical-components.md LC7): the BR80.3 helper reads the two
// blue chart ranges, whose variables carry the range number before the step
// (--color-charts-blue-1-300-<hash>), so the person lane tokens resolve in the installed theme;
// every name the earlier units read keeps its kebab form.
import { describe, expect, it } from 'vitest';
import {
  installedTables,
  kebabOf,
  tokenValues,
} from '../../u10-visual-kit/helpers/cloudscape-tokens.ts';

describe('U37 kebabOf for the blue chart ranges (LC7)', () => {
  it('puts the range number of colorChartsBlue1* before the step', () => {
    expect(kebabOf('colorChartsBlue11200')).toBe('color-charts-blue-1-1200');
    expect(kebabOf('colorChartsBlue1300')).toBe('color-charts-blue-1-300');
    expect(kebabOf('colorChartsBlue1700')).toBe('color-charts-blue-1-700');
    expect(kebabOf('colorChartsBlue2900')).toBe('color-charts-blue-2-900');
  });

  it('keeps every name the earlier units read exactly as before', () => {
    expect(kebabOf('colorChartsPaletteCategorical7')).toBe('color-charts-palette-categorical-7');
    expect(kebabOf('colorChartsGreen700')).toBe('color-charts-green-700');
    expect(kebabOf('colorChartsRed800')).toBe('color-charts-red-800');
    expect(kebabOf('colorChartsYellow500')).toBe('color-charts-yellow-500');
    expect(kebabOf('colorChartsStatusMedium')).toBe('color-charts-status-medium');
  });

  it('resolves the three blue person lane tokens in the installed theme', () => {
    const tables = installedTables();
    for (const token of ['colorChartsBlue11200', 'colorChartsBlue1700', 'colorChartsBlue1300']) {
      const { light, dark } = tokenValues(tables, token);
      expect(light, token).toMatch(/^#[0-9a-f]{6}$/);
      expect(dark, token).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('still fails a name with no variable (never skipped)', () => {
    expect(() => tokenValues(installedTables(), 'colorChartsBlue19999')).toThrow(/expected one/);
  });
});
