// U37 person lane colours (BR374.2, NFR3.371, AC5.2.1-AC5.2.3; logical-components.md LC6): the
// eight --atlas-g-person-1..8 variables, their tokens in lane order, the fixed hex values equal
// to the installed Cloudscape theme, and the U28 conditions in light and dark:
//   (a) graphic contrast 3:1 on the backgrounds #ffffff / #161d26;
//   (b) CIE76 delta E >= 10 among the eight;
//   (c) delta E >= 10 against the PLUGIN range only. Narrowed by the requester (NFR requirements
//       Q1 A): the person lanes are drawn on the decision tab only, where no model, agent or
//       plugin colour appears; the model and agent comparisons are left out (11 pairs under 10
//       were measured), so a screen that shows person colours beside model or agent colours must
//       re-pick. The plugin comparison stays, conservatively (margin 23.0, it filters nothing);
//   (d) delta E >= 10 against every SEMANTIC_COLORS graphic value;
//   (e) no value shared, in the same mode or across modes, with any other variable of the app,
//       the interactive blue (#006ce0 / #42b4ff) or the new model colour 4.
// The minima are pinned as measured from the fixed hex values and rounded DOWN: they are the
// measured floor ABOVE the 3:1 and delta E 10 criteria, never the criteria lowered. If a theme
// update makes one fail, stop and ask the requester (re-picking included) - never lower them.
import { describe, expect, it } from 'vitest';
import {
  PERSON_COLOR_COUNT,
  personColor,
  personVar,
} from '../../../src/web/app-shell/visual/colors.ts';
import {
  ALL_THEME_VALUES,
  MODEL_AGENT_COLORS,
  PERSON_COLORS,
  SEMANTIC_COLORS,
  STYLE_THEME_VALUES,
} from '../../../src/web/app-shell/visual/theme-values.ts';
import { contrastRatio } from '../../../src/web/u5-cost/format.ts';
import { installedTables, tokenValues } from '../../u10-visual-kit/helpers/cloudscape-tokens.ts';
import { deltaE } from '../../u28-visual-polish/helpers/delta-e.ts';

const THEMES = ['light', 'dark'] as const;
const BACKGROUND = { light: '#ffffff', dark: '#161d26' } as const;
const INTERACTIVE_BLUE = ['#006ce0', '#42b4ff'];
/**
 * Measured from the fixed hex values, rounded down (NFR design review Major): light contrast
 * 3.010099 -> 3.0100, dark 3.732413 -> 3.7324, among the eight 16.622948 -> 16.622, plugin
 * 23.011859 -> 23.011, meaning colours 10.079248 -> 10.079 (person 6 / phase.inception light).
 */
const FLOOR = {
  contrastLight: 3.01,
  contrastDark: 3.7324,
  amongThemselves: 16.622,
  plugin: 23.011,
  meaning: 10.079,
} as const;

const minOver = <T>(items: readonly T[], f: (item: T) => number) => Math.min(...items.map(f));

describe('U37 person lane colours (BR374.2, NFR3.371)', () => {
  it('names the eight variables in lane order with the NFR3.371 tokens', () => {
    expect(PERSON_COLOR_COUNT).toBe(8);
    expect(PERSON_COLORS.map((c) => c.cssVar)).toEqual(
      Array.from({ length: 8 }, (_, i) => `--atlas-g-person-${i + 1}`),
    );
    expect(PERSON_COLORS.map((c) => c.sourceToken)).toEqual([
      'colorChartsBlue11200',
      'colorChartsGreen800',
      'colorChartsBlue1700',
      'colorChartsYellow1000',
      'colorChartsBlue1300',
      'colorChartsPaletteCategorical22',
      'colorChartsPaletteCategorical23',
      'colorChartsRed900',
    ]);
    expect(personVar(0)).toBe('--atlas-g-person-1');
    expect([0, 7, 8, -1, 1.5].map((i) => personColor(i))).toEqual([
      'var(--atlas-g-person-1)',
      'var(--atlas-g-person-8)',
      'var(--atlas-g-auto)',
      'var(--atlas-g-auto)',
      'var(--atlas-g-auto)',
    ]);
  });

  it('fixes hex values equal to the installed theme for every token-sourced U37 variable', () => {
    const tables = installedTables();
    const tokenSourced = STYLE_THEME_VALUES.filter((v) => v.sourceToken !== 'fixed');
    // 8 person lanes + data neutral + data track + focus ring.
    expect(tokenSourced).toHaveLength(11);
    const mismatches = tokenSourced
      .map((v) => ({ v, actual: tokenValues(tables, v.sourceToken) }))
      .filter(({ v, actual }) => actual.light !== v.light || actual.dark !== v.dark)
      .map(
        ({ v, actual }) => `${v.cssVar}: ${v.light}/${v.dark} vs ${actual.light}/${actual.dark}`,
      );
    expect(mismatches).toEqual([]);
  });

  it('(a) keeps graphic contrast 3:1 on both backgrounds, at least the pinned floor', () => {
    for (const theme of THEMES) {
      for (const c of PERSON_COLORS) {
        expect(
          contrastRatio(c[theme], BACKGROUND[theme]),
          `${theme} ${c.cssVar}`,
        ).toBeGreaterThanOrEqual(3);
      }
    }
    expect(
      minOver(PERSON_COLORS, (c) => contrastRatio(c.light, BACKGROUND.light)),
    ).toBeGreaterThanOrEqual(FLOOR.contrastLight);
    expect(
      minOver(PERSON_COLORS, (c) => contrastRatio(c.dark, BACKGROUND.dark)),
    ).toBeGreaterThanOrEqual(FLOOR.contrastDark);
  });

  it('(b) keeps delta E >= 10 among the eight, at least the pinned floor', () => {
    const pairs = THEMES.flatMap((theme) =>
      PERSON_COLORS.flatMap((p, i) =>
        PERSON_COLORS.slice(i + 1).map((q) => ({
          what: `${theme} ${p.cssVar}/${q.cssVar}`,
          d: deltaE(p[theme], q[theme]),
        })),
      ),
    );
    expect(pairs).toHaveLength(2 * 28);
    expect(pairs.filter((p) => p.d < 10)).toEqual([]);
    expect(minOver(pairs, (p) => p.d)).toBeGreaterThanOrEqual(FLOOR.amongThemselves);
  });

  it('(c) keeps delta E >= 10 against the plugin range (the narrowed condition)', () => {
    const plugin = SEMANTIC_COLORS.filter((c) => c.range === 'plugin').map((c) => c.graphic);
    expect(plugin).toHaveLength(1);
    const d = THEMES.flatMap((theme) =>
      PERSON_COLORS.flatMap((p) => plugin.map((q) => deltaE(p[theme], q[theme]))),
    );
    expect(Math.min(...d)).toBeGreaterThanOrEqual(10);
    expect(Math.min(...d)).toBeGreaterThanOrEqual(FLOOR.plugin);
  });

  it('(d) keeps delta E >= 10 against every meaning colour, at least the pinned floor', () => {
    const close = THEMES.flatMap((theme) =>
      PERSON_COLORS.flatMap((p) =>
        SEMANTIC_COLORS.map((c) => ({
          what: `${theme} ${p.cssVar}/${c.meaning}`,
          d: deltaE(p[theme], c.graphic[theme]),
        })),
      ),
    );
    expect(close.filter((c) => c.d < 10)).toEqual([]);
    expect(minOver(close, (c) => c.d)).toBeGreaterThanOrEqual(FLOOR.meaning);
  });

  it('(e) shares no value with any other variable, the interactive blue or model colour 4', () => {
    const own = new Set(PERSON_COLORS.map((c) => c.cssVar));
    const others = new Set(
      [...ALL_THEME_VALUES, ...STYLE_THEME_VALUES]
        .filter((v) => !own.has(v.cssVar))
        .flatMap((v) => [v.light, v.dark])
        .concat(INTERACTIVE_BLUE, [MODEL_AGENT_COLORS[3]!.light, MODEL_AGENT_COLORS[3]!.dark]),
    );
    const shared = PERSON_COLORS.flatMap((c) => [c.light, c.dark]).filter((hex) => others.has(hex));
    expect(shared).toEqual([]);
    // The eight are sixteen different values.
    expect(new Set(PERSON_COLORS.flatMap((c) => [c.light, c.dark])).size).toBe(16);
  });
});
