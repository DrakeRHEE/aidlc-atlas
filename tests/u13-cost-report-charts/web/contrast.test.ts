// U13 heatmap contrast (BR97.2, NFR3.41). U41 (BR413.2, NFR3.413): the cells are five opaque
// steps instead of a 0-40% tint, and only steps 3-5 show their count, in --atlas-t-heat-strong.
// So the four checks move: the count keeps 4.5:1 on the weakest step that shows it (3) and the
// weakest step keeps the graphic 3:1 on the container background, in light and dark. Values
// come from the installed Cloudscape theme (the container background, the U10 BR80.3 reading
// procedure) and the U41 heat colours of theme-values.ts. The full table is U41's contrast test.
import { describe, expect, it } from 'vitest';
import { HEAT_COLORS } from '../../../src/web/app-shell/visual/theme-values.ts';
import { contrastRatio } from '../../../src/web/u5-cost/format.ts';
import { installedTables, tokenValues } from '../../u10-visual-kit/helpers/cloudscape-tokens.ts';

const tables = installedTables();
const background = tokenValues(tables, 'colorBackgroundContainerContent');
const heat = (name: string) => HEAT_COLORS.find((v) => v.cssVar === `--atlas-${name}`)!;
const step1 = heat('g-heat-1');
const step3 = heat('g-heat-3');
const text = heat('t-heat-strong');

describe('U13 heatmap contrast on the five steps (U41)', () => {
  it('keeps the cell count 4.5:1 on step 3 and step 1 3:1 on the background in light', () => {
    expect(contrastRatio(text.light, step3.light)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(step1.light, background.light)).toBeGreaterThanOrEqual(3);
  });

  it('keeps the cell count 4.5:1 on step 3 and step 1 3:1 on the background in dark', () => {
    expect(contrastRatio(text.dark, step3.dark)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(step1.dark, background.dark)).toBeGreaterThanOrEqual(3);
  });
});
