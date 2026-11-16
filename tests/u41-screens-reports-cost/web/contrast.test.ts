// U41 contrast (BR413.2, BR417.1; NFR3.413, NFR3.414). The values are read from both token files
// - the light :root block and the dark body.awsui-dark-mode block of semantic-colors.css, and
// theme-values.ts - and must agree, so a value changed in one file only fails here.
//   heatmap: every step 3:1 on the container background (step 1 at least 3.1), neighbours 1.3:1,
//            the count colour 4.5:1 on steps 3-5 (the only steps that show it);
//   graph:   the letter colour MARK_TEXT_TONE picks for each of the nine lane colours 4.5:1.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  GRAPH_NEUTRAL_COLORS,
  HEAT_COLORS,
  PERSON_COLORS,
} from '../../../src/web/app-shell/visual/theme-values.ts';
import { MARK_TEXT_TONE } from '../../../src/web/u4-decisions-time/graph/mark-text.ts';
import { contrastRatio } from '../../../src/web/u5-cost/format.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { cssBlocks } from '../../u10-visual-kit/helpers/cloudscape-tokens.ts';

const THEMES = ['light', 'dark'] as const;
type Theme = (typeof THEMES)[number];
const BACKGROUND: Readonly<Record<Theme, string>> = { light: '#ffffff', dark: '#161d26' };

const blocks = cssBlocks(
  readFileSync(join(APP_ROOT, 'src/web/app-shell/visual/semantic-colors.css'), 'utf8'),
);
const cssValue = (theme: Theme, cssVar: string): string => {
  const find = (i: number) => blocks[i]!.declarations.find(([name]) => name === cssVar)?.[1];
  // A value the same in both modes lives in :root only.
  const value = theme === 'dark' ? (find(1) ?? find(0)) : find(0);
  if (value === undefined) throw new Error(`${cssVar} is not in semantic-colors.css`);
  return value;
};
/** The value of a variable from both files (they must agree). */
const both = (theme: Theme, cssVar: string, ts: string): string => {
  expect(cssValue(theme, cssVar), `${theme} ${cssVar}`).toBe(ts);
  return ts;
};

const steps = (theme: Theme): string[] =>
  [1, 2, 3, 4, 5].map((n) => {
    const v = HEAT_COLORS.find((c) => c.cssVar === `--atlas-g-heat-${n}`)!;
    return both(theme, v.cssVar, v[theme]);
  });
const strong = (theme: Theme): string => {
  const v = HEAT_COLORS.find((c) => c.cssVar === '--atlas-t-heat-strong')!;
  return both(theme, v.cssVar, v[theme]);
};
const neutral = (cssVar: string) => GRAPH_NEUTRAL_COLORS.find((c) => c.cssVar === cssVar)!;

describe('U41 heatmap step contrast (NFR3.413)', () => {
  it('keeps every step 3:1 on the background, step 1 at least 3.1, in light and dark', () => {
    for (const theme of THEMES) {
      const ratios = steps(theme).map((s) => contrastRatio(s, BACKGROUND[theme]));
      expect(
        ratios.filter((r) => r < 3),
        theme,
      ).toEqual([]);
      expect(ratios[0]!, `${theme} step 1`).toBeGreaterThanOrEqual(3.1);
    }
  });

  it('keeps neighbouring steps 1.3:1 apart in light and dark', () => {
    for (const theme of THEMES) {
      const s = steps(theme);
      const close = s.slice(1).filter((c, i) => contrastRatio(c, s[i]!) < 1.3);
      expect(close, theme).toEqual([]);
    }
  });

  it('keeps the count 4.5:1 on steps 3-5 in light and dark', () => {
    for (const theme of THEMES) {
      const text = strong(theme);
      const low = steps(theme)
        .slice(2)
        .filter((c) => contrastRatio(text, c) < 4.5);
      expect(low, theme).toEqual([]);
    }
  });
});

describe('U41 decision mark letter contrast (NFR3.414)', () => {
  it('picks a letter colour of 4.5:1 or more on each of the nine lane colours, both modes', () => {
    const outline = neutral('--atlas-g-mark-outline');
    const ink = neutral('--atlas-g-mark-text-on-auto');
    const auto = neutral('--atlas-g-auto');
    const failures: string[] = [];
    for (const theme of THEMES) {
      const lanes = [
        ...PERSON_COLORS.map((c) => both(theme, c.cssVar, c[theme])),
        both(theme, auto.cssVar, auto[theme]),
      ];
      const tones = MARK_TEXT_TONE[theme];
      expect(tones, theme).toHaveLength(9);
      lanes.forEach((lane, i) => {
        const letter = tones[i] === 'outline' ? outline[theme] : ink[theme];
        const ratio = contrastRatio(letter, lane);
        if (ratio < 4.5) failures.push(`${theme} lane ${i + 1}: ${ratio.toFixed(2)}`);
      });
    }
    expect(failures).toEqual([]);
  });
});
