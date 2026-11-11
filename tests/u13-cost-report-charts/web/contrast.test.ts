// U13 heatmap contrast (BR97.2, NFR3.41): the cell count text (Cloudscape's heading text
// colour, drawn by the Box h5 variant) keeps 4.5:1 on the strongest tint - the series.value
// colour at 40% over the container background - in light and dark. Values come from the
// installed Cloudscape theme (the U10 BR80.3 reading procedure) and the U10 colour list.
import { describe, expect, it } from 'vitest';
import { SEMANTIC_COLORS } from '../../../src/web/app-shell/visual/theme-values.ts';
import { MAX_HEAT_INTENSITY } from '../../../src/web/u8-reports-analytics/heatmap/heat-model.ts';
import { contrastRatio } from '../../../src/web/u5-cost/format.ts';
import { installedTables, tokenValues } from '../../u10-visual-kit/helpers/cloudscape-tokens.ts';

const channels = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexOf = (rgb: number[]): string =>
  `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
/** `top` at `alpha` over `bottom`. */
const blend = (bottom: string, top: string, alpha: number): string => {
  const b = channels(bottom);
  const t = channels(top);
  return hexOf(b.map((c, i) => c * (1 - alpha) + t[i]! * alpha));
};

const tables = installedTables();
const background = tokenValues(tables, 'colorBackgroundContainerContent');
const text = tokenValues(tables, 'colorTextHeadingDefault');
const series = SEMANTIC_COLORS.find((c) => c.meaning === 'series.value')!.graphic;

describe('U13 heatmap contrast at the 40% cap', () => {
  it('keeps the cell text 4.5:1 on the strongest tint in light', () => {
    const cell = blend(background.light, series.light, MAX_HEAT_INTENSITY);
    expect(contrastRatio(text.light, cell)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(text.light, background.light)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the cell text 4.5:1 on the strongest tint in dark', () => {
    const cell = blend(background.dark, series.dark, MAX_HEAT_INTENSITY);
    expect(contrastRatio(text.dark, cell)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(text.dark, background.dark)).toBeGreaterThanOrEqual(4.5);
  });
});
