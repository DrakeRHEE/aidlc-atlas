// U28 agent cost colours (US9.2 AC9.2.1, US9.1 AC9.1.2; BR262.1, BR262.3, BR261.2; NFR3.282,
// NFR7.281). The eight agent colours are read from the installed Cloudscape theme with the
// BR80.3 procedure and checked against conditions (a)-(e) of NFR3.282 in light and dark:
//   (a) graphic contrast 3:1 on #ffffff / #161d26,
//   (b) CIE76 delta E >= 10 against each of the nine model colours,
//   (c) delta E >= 10 between the eight agent colours,
//   (d) delta E >= 10 against the graphic value of every SEMANTIC_COLORS row (no range filter),
//   (e) no value equal to any other variable's graphic or text value, same mode and across modes.
// A failure here is never fixed by lowering a threshold: stop and ask the requester (NFR3.282).
import { describe, expect, it } from 'vitest';
import { agentColor } from '../../../src/web/app-shell/visual/colors.ts';
import {
  AGENT_COLORS,
  ALL_THEME_VALUES,
  MODEL_AGENT_COLORS,
  SEMANTIC_COLORS,
  type ThemeColorValue,
} from '../../../src/web/app-shell/visual/theme-values.ts';
import { contrastRatio } from '../../../src/web/u5-cost/format.ts';
import { installedTables, tokenValues } from '../../u10-visual-kit/helpers/cloudscape-tokens.ts';
import { deltaE, labOf } from '../helpers/delta-e.ts';

const THEMES = ['light', 'dark'] as const;
type Theme = (typeof THEMES)[number];
const BACKGROUND = { light: '#ffffff', dark: '#161d26' } as const;
const MIN_DELTA_E = 10;
const AGENT_TOKENS = [
  'colorChartsPaletteCategorical36',
  'colorChartsYellow900',
  'colorChartsPaletteCategorical32',
  'colorChartsGreen1200',
  'colorChartsPaletteCategorical34',
  'colorChartsYellow500',
  'colorChartsGreen700',
  'colorChartsRed800',
];

/** The agent colours as installed in the theme (not as copied into colors.ts). */
function installedAgents(): Array<ThemeColorValue> {
  const tables = installedTables();
  return AGENT_COLORS.map((c) => ({ ...c, ...tokenValues(tables, c.sourceToken) }));
}

/** Every pair below MIN_DELTA_E, as readable failure lines (empty when all pass). */
function closePairs(
  theme: Theme,
  agents: readonly ThemeColorValue[],
  others: ReadonlyArray<{ readonly name: string; readonly value: string }>,
): string[] {
  const out: string[] = [];
  for (const agent of agents) {
    for (const other of others) {
      const d = deltaE(agent[theme], other.value);
      if (d < MIN_DELTA_E) out.push(`${theme} ${agent.cssVar} ~ ${other.name}: ${d}`);
    }
  }
  return out;
}

describe('delta E helper (security-design.md section 3: pinned by external references)', () => {
  it('gives 0 for one colour, 100 for white vs black and the published Lab of sRGB red', () => {
    expect(deltaE('#5978e3', '#5978E3')).toBe(0);
    expect(deltaE('#ffffff', '#000000')).toBeCloseTo(100, 3);
    expect(Math.abs(deltaE('#ffffff', '#000000') - 100)).toBeLessThanOrEqual(0.001);
    const red = labOf('#ff0000');
    expect(Math.abs(red.l - 53.24)).toBeLessThanOrEqual(0.01);
    expect(Math.abs(red.a - 80.09)).toBeLessThanOrEqual(0.01);
    expect(Math.abs(red.b - 67.2)).toBeLessThanOrEqual(0.01);
    expect(() => labOf('#fff')).toThrow(/not a #rrggbb/);
  });
});

describe('agent colour list (BR262.1, BR262.3, NFR3.282)', () => {
  it('uses the eight NFR3.282 tokens in order as --atlas-g-agent-1..8, equal to the theme', () => {
    expect(AGENT_COLORS.map((c) => c.sourceToken)).toEqual(AGENT_TOKENS);
    expect(AGENT_COLORS.map((c) => c.cssVar)).toEqual(
      Array.from({ length: 8 }, (_, i) => `--atlas-g-agent-${i + 1}`),
    );
    // The copied values are the installed ones (the U10 BR80.3 test checks them too).
    expect(installedAgents().map((c) => [c.light, c.dark])).toEqual(
      AGENT_COLORS.map((c) => [c.light, c.dark]),
    );
    // The list feeds semantic-colors.css through ALL_THEME_VALUES (BR80.5).
    expect(ALL_THEME_VALUES.slice(-8)).toEqual(AGENT_COLORS);
  });

  it('(a) keeps graphic contrast 3:1 on the light and dark background', () => {
    const failures: string[] = [];
    for (const theme of THEMES) {
      for (const c of installedAgents()) {
        const ratio = contrastRatio(c[theme], BACKGROUND[theme]);
        if (ratio < 3) failures.push(`${theme} ${c.cssVar}: ${ratio}`);
      }
    }
    expect(failures).toEqual([]);
  });

  it('(b) is delta E >= 10 from each of the nine model colours in light and dark', () => {
    const agents = installedAgents();
    const failures = THEMES.flatMap((theme) =>
      closePairs(
        theme,
        agents,
        MODEL_AGENT_COLORS.map((m) => ({ name: m.cssVar, value: m[theme] })),
      ),
    );
    expect(MODEL_AGENT_COLORS).toHaveLength(9);
    expect(failures).toEqual([]);
  });

  it('(c) is delta E >= 10 between any two agent colours in light and dark', () => {
    const agents = installedAgents();
    const failures: string[] = [];
    for (const theme of THEMES) {
      agents.forEach((first, i) => {
        for (const second of agents.slice(i + 1)) {
          const d = deltaE(first[theme], second[theme]);
          if (d < MIN_DELTA_E) failures.push(`${theme} ${first.cssVar} ~ ${second.cssVar}: ${d}`);
        }
      });
    }
    expect(failures).toEqual([]);
  });

  it('(d) is delta E >= 10 from the graphic value of every SEMANTIC_COLORS row', () => {
    const agents = installedAgents();
    const failures = THEMES.flatMap((theme) =>
      closePairs(
        theme,
        agents,
        // No range filter: neutral included - the donut's "other" slice is the neutral colour.
        SEMANTIC_COLORS.map((c) => ({ name: c.meaning, value: c.graphic[theme] })),
      ),
    );
    expect(SEMANTIC_COLORS.some((c) => c.meaning === 'neutral')).toBe(true);
    expect(failures).toEqual([]);
  });

  it('(e) shares no value with any other graphic or text variable, same mode or across modes', () => {
    const agentVars = new Set(AGENT_COLORS.map((c) => c.cssVar));
    const others = ALL_THEME_VALUES.filter((v) => !agentVars.has(v.cssVar));
    // Text values are part of ALL_THEME_VALUES (every row's --atlas-t-*), so both kinds count.
    expect(others.some((v) => v.cssVar.startsWith('--atlas-t-'))).toBe(true);
    const otherValues = new Set(others.flatMap((v) => [v.light, v.dark]));
    const overlaps = installedAgents().flatMap((c) =>
      THEMES.filter((theme) => otherValues.has(c[theme])).map((t) => `${t} ${c.cssVar}`),
    );
    expect(overlaps).toEqual([]);
    // The eight are distinct from each other too, in every mode combination.
    const agentValues = AGENT_COLORS.flatMap((c) => [c.light, c.dark]);
    expect(new Set(agentValues).size).toBe(16);
  });
});

describe('agentColor and the unchanged meaning families (BR262.1, BR261.2, NFR7.281)', () => {
  it('maps 0-7 to the agent variables and anything else to neutral', () => {
    expect([0, 3, 7].map((i) => agentColor(i))).toEqual([
      'var(--atlas-g-agent-1)',
      'var(--atlas-g-agent-4)',
      'var(--atlas-g-agent-8)',
    ]);
    expect([8, 20, -1, 1.5, Number.NaN].map((i) => agentColor(i))).toEqual(
      Array.from({ length: 5 }, () => 'var(--atlas-g-neutral)'),
    );
  });

  it('keeps the kind, phase and plugin rows (token and glyph) exactly as before', () => {
    const family = SEMANTIC_COLORS.filter((c) => ['kind', 'phase', 'plugin'].includes(c.range)).map(
      (c) => [c.meaning, c.graphic.sourceToken, c.text.sourceToken, c.glyph],
    );
    expect(family).toEqual([
      ['phase.initialization', 'colorChartsPaletteCategorical5', 'colorTextBodyDefault', '■'],
      ['phase.ideation', 'colorChartsPaletteCategorical1', 'colorTextBodyDefault', '■'],
      ['phase.inception', 'colorChartsPaletteCategorical2', 'colorTextBodyDefault', '■'],
      ['phase.construction', 'colorChartsPaletteCategorical3', 'colorTextBodyDefault', '■'],
      ['phase.operation', 'colorChartsPaletteCategorical4', 'colorTextBodyDefault', '■'],
      ['kind.A', 'colorChartsPaletteCategorical13', 'fixed', '●'],
      ['kind.R', 'colorChartsPaletteCategorical12', 'fixed', '■'],
      ['kind.a', 'colorChartsPaletteCategorical11', 'fixed', '•'],
      ['kind.D', 'colorChartsPaletteCategorical14', 'fixed', '◆'],
      ['kind.RV', 'colorChartsPaletteCategorical15', 'fixed', '⬡'],
      ['kind.autonomous', 'colorChartsStatusNeutral', 'colorTextStatusInactive', '○'],
      ['plugin.stage', 'colorChartsPaletteCategorical25', 'colorTextBodyDefault', '⬢'],
    ]);
    // The nine model colours keep their tokens (BR80.6) - except model colour 4, re-picked by
    // U37 as categorical 45 (NFR3.372).
    expect(
      MODEL_AGENT_COLORS.map((m) => m.sourceToken.replace('colorChartsPaletteCategorical', '')),
    ).toEqual(['7', '8', '9', '45', '16', '17', '18', '19', '20']);
  });
});
