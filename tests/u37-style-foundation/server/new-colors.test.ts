// U37 re-picked and new colours (BR374.2-BR374.5, NFR3.372, NFR3.373, NFR5.373, AC5.2.4;
// security-design.md SC-5): model colour 4 under the U28 conditions; the neutral data colour
// (contrast, delta E against the meanings, no shared value); the top bar text, warning text and
// switch colour on the bar; top-bar.css drawing its text and background through the shell
// variables; and the three collisions of SG-9 resolved. The overlap checks cover the newly
// picked ranges only (NFR5.373): two older overlaps - trace.in-progress text = the interactive
// blue, and #0f141a body text light = kind badge text dark - are out of scope (code summary).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AGENT_COLORS,
  ALL_THEME_VALUES,
  DATA_NEUTRAL_COLORS,
  MODEL_AGENT_COLORS,
  PERSON_COLORS,
  SEMANTIC_COLORS,
  SHELL_COLORS,
  STYLE_THEME_VALUES,
  type ThemeColorValue,
} from '../../../src/web/app-shell/visual/theme-values.ts';
import { contrastRatio } from '../../../src/web/u5-cost/format.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { deltaE } from '../../u28-visual-polish/helpers/delta-e.ts';

const THEMES = ['light', 'dark'] as const;
const BACKGROUND = { light: '#ffffff', dark: '#161d26' } as const;
const read = (path: string): string => readFileSync(join(APP_ROOT, path), 'utf8');
const graphic = (meaning: string) => SEMANTIC_COLORS.find((c) => c.meaning === meaning)!.graphic;
const shell = (name: string) =>
  SHELL_COLORS.find((v) => v.cssVar === `--atlas-shell-${name}`)!.light;
const GRAPHICS = SEMANTIC_COLORS.map((c) => c.graphic);
/** Every value of every other variable, both modes. */
const valuesBesides = (own: readonly ThemeColorValue[]) => {
  const vars = new Set(own.map((v) => v.cssVar));
  return new Set(
    [...ALL_THEME_VALUES, ...STYLE_THEME_VALUES]
      .filter((v) => !vars.has(v.cssVar))
      .flatMap((v) => [v.light, v.dark]),
  );
};
const minDeltaE = (value: ThemeColorValue, against: readonly ThemeColorValue[]) =>
  Math.min(...THEMES.flatMap((t) => against.map((o) => deltaE(value[t], o[t]))));

describe('U37 re-picked and new colours', () => {
  it('model colour 4 is categorical 45 and holds the U28 conditions (NFR3.372)', () => {
    const m4 = MODEL_AGENT_COLORS[3]!;
    expect(m4).toEqual({
      cssVar: '--atlas-g-model-4',
      sourceToken: 'colorChartsPaletteCategorical45',
      light: '#983c02',
      dark: '#fca572',
    });
    for (const t of THEMES) {
      expect(contrastRatio(m4[t], BACKGROUND[t]), t).toBeGreaterThanOrEqual(3);
    }
    const otherModels = MODEL_AGENT_COLORS.filter((m) => m !== m4);
    expect(minDeltaE(m4, otherModels)).toBeGreaterThanOrEqual(10);
    expect(minDeltaE(m4, AGENT_COLORS)).toBeGreaterThanOrEqual(10);
    expect(minDeltaE(m4, PERSON_COLORS)).toBeGreaterThanOrEqual(10);
    expect(minDeltaE(m4, GRAPHICS)).toBeGreaterThanOrEqual(10);
    expect([m4.light, m4.dark].filter((v) => valuesBesides([m4]).has(v))).toEqual([]);
  });

  it('the neutral data colour holds 3:1, delta E 10 against the meanings and no shared value (NFR3.373)', () => {
    const [neutral, track] = DATA_NEUTRAL_COLORS as [ThemeColorValue, ThemeColorValue];
    expect([neutral.sourceToken, neutral.light, neutral.dark]).toEqual([
      'colorTextColumnHeader',
      '#424650',
      '#b4b4bb',
    ]);
    expect([track.sourceToken, track.light, track.dark]).toEqual([
      'colorBackgroundContainerContent',
      '#ffffff',
      '#161d26',
    ]);
    for (const t of THEMES) {
      expect(contrastRatio(neutral[t], BACKGROUND[t]), t).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(neutral[t], track[t]), t).toBeGreaterThanOrEqual(3);
    }
    expect(minDeltaE(neutral, GRAPHICS)).toBeGreaterThanOrEqual(10);
    // The track is a background (not under (e)); the neutral colour shares no value.
    const besides = valuesBesides([neutral]);
    expect([neutral.light, neutral.dark].filter((v) => besides.has(v))).toEqual([]);
  });

  it('keeps the top bar text and warning text 4.5:1 and the switch 3:1 on the bar (SC-5, BR374.3)', () => {
    expect(SHELL_COLORS.every((v) => v.light === v.dark)).toBe(true);
    expect(contrastRatio(shell('text'), shell('bg'))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(shell('warn-text'), shell('bg'))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(shell('border'), shell('bg'))).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(shell('interactive'), shell('bg'))).toBeGreaterThanOrEqual(3);
    // The switch colour is the bar's own interactive blue (the focus ring's), no other value.
    const interactive = SHELL_COLORS.find((v) => v.cssVar === '--atlas-shell-interactive')!;
    const blue = ['--atlas-shell-interactive', '--atlas-shell-focus'];
    const besides = valuesBesides(SHELL_COLORS.filter((v) => blue.includes(v.cssVar)));
    expect(besides.has(interactive.light)).toBe(false);
  });

  it('draws the top bar text and background through the shell variables (source check, SC-5)', () => {
    const bar = read('src/web/app-shell/top-bar.css');
    const block = /\.atlas-top-bar \{([^}]*)\}/.exec(bar)?.[1] ?? '';
    expect(block).toMatch(/\bbackground: var\(--atlas-shell-bg\);/);
    expect(block).toMatch(/\bcolor: var\(--atlas-shell-text\);/);
    const u2 = read('src/web/u2-ingestion/u2.css');
    expect(u2).toMatch(
      /\.u2-top__switch\[data-on='true'\] \{\s*background: var\(--atlas-shell-interactive\);/,
    );
    expect(u2).toMatch(/\.u2-top__text--warn \{\s*color: var\(--atlas-shell-warn-text\);/);
  });

  it('resolves the three SG-9 collisions (BR374.5)', () => {
    const inception = graphic('phase.inception');
    const construction = graphic('phase.construction');
    const medium = graphic('trace.unknown');
    const person2 = PERSON_COLORS[1]!;
    const m4 = MODEL_AGENT_COLORS[3]!;
    const interactive = shell('interactive');
    for (const t of THEMES) {
      // person lane 2 <-> phase.inception
      expect(person2[t]).not.toBe(inception[t]);
      expect(deltaE(person2[t], inception[t])).toBeGreaterThanOrEqual(10);
      // switch <-> phase.construction
      expect(interactive).not.toBe(construction[t]);
      expect(deltaE(interactive, construction[t])).toBeGreaterThanOrEqual(10);
    }
    // model colour 4 dark <-> status medium dark
    expect(medium.sourceToken).toBe('colorChartsStatusMedium');
    expect(m4.dark).not.toBe(medium.dark);
    expect(deltaE(m4.dark, medium.dark)).toBeGreaterThanOrEqual(10);
  });

  it('defines a value the same in both modes once, in :root only (BR374.1)', () => {
    const css = read('src/web/app-shell/visual/semantic-colors.css');
    const dark = css.slice(css.indexOf('body.awsui-dark-mode {'));
    expect(dark.length).toBeGreaterThan(0);
    const both = STYLE_THEME_VALUES.filter((v) => v.light === v.dark);
    // 7 shell + tooltip border + 5 drawing neutrals + demo highlight.
    expect(both).toHaveLength(14);
    for (const v of both) {
      expect(dark, v.cssVar).not.toContain(`${v.cssVar}:`);
      expect(css.split(`${v.cssVar}:`), v.cssVar).toHaveLength(2);
    }
  });
});
