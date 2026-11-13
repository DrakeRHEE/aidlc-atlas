// U10 shared semantic colours (US3.2 AC3.2.1, AC3.2.2; BR80.1-BR80.6; NFR3.1, NFR3.4,
// NFR11.1): one row per meaning, one range per graphic token, values equal to the installed
// Cloudscape theme (BR80.3 procedure), semantic-colors.css equal to the list, contrast 4.5 / 3.0
// in light and dark, glyphs, and the semanticColor / modelAgentColor vectors.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SHELL_MESSAGES } from '../../../src/web/app-shell/messages.ts';
import {
  modelAgentColor,
  SEMANTIC_MEANINGS,
  semanticColor,
  UNKNOWN_LABEL_KEY,
  type SemanticMeaning,
} from '../../../src/web/app-shell/visual/colors.ts';
import {
  AGENT_COLORS,
  ALL_THEME_VALUES,
  MODEL_AGENT_COLORS,
  PERSON_COLORS,
  SEMANTIC_COLORS,
  STYLE_THEME_VALUES,
  TINT_THEME_VALUES,
} from '../../../src/web/app-shell/visual/theme-values.ts';
import { contrastRatio } from '../../../src/web/u5-cost/format.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import {
  cssBlocks,
  installedTables,
  kebabOf,
  themeTables,
  tokenValues,
  TokenError,
} from '../helpers/cloudscape-tokens.ts';

const BACKGROUND = { light: '#ffffff', dark: '#161d26' } as const;
const THEMES = ['light', 'dark'] as const;
const SHARED_TOKEN = 'colorChartsStatusNeutral';

describe('semantic colour list (BR80.1, BR80.2)', () => {
  it('has one row for every SemanticMeaning with a ko and en name (BR80.1, AC3.2.1)', () => {
    expect(SEMANTIC_COLORS.map((c) => c.meaning)).toEqual([...SEMANTIC_MEANINGS]);
    // U17 added plugin.stage (value only: 27 -> 28). U22 added the three delta colours
    // delta.good / delta.bad / delta.neutral (value only: 28 -> 31, BR204.1).
    expect(new Set(SEMANTIC_COLORS.map((c) => c.meaning)).size).toBe(31);
    for (const c of SEMANTIC_COLORS) {
      expect(SHELL_MESSAGES.ko[c.labelKey]?.trim(), c.labelKey).toBeTruthy();
      expect(SHELL_MESSAGES.en[c.labelKey]?.trim(), c.labelKey).toBeTruthy();
      expect(c.graphic.cssVar).toBe(`--atlas-g-${c.meaning.replace('.', '-')}`);
      expect(c.text.cssVar).toBe(`--atlas-t-${c.meaning.replace('.', '-')}`);
    }
    const vars = ALL_THEME_VALUES.map((v) => v.cssVar);
    expect(new Set(vars).size).toBe(vars.length);
  });

  it('uses each graphic token for one range only, except the neutral token (BR80.1)', () => {
    const ranges = new Map<string, Set<string>>();
    const add = (token: string, range: string) =>
      ranges.set(token, (ranges.get(token) ?? new Set()).add(range));
    for (const c of SEMANTIC_COLORS) add(c.graphic.sourceToken, c.range);
    for (const m of MODEL_AGENT_COLORS) add(m.sourceToken, 'model-agent');
    // U28 (BR262.3): the agent range joins the same "one token, one range" rule.
    for (const a of AGENT_COLORS) add(a.sourceToken, 'agent');
    const shared = [...ranges].filter(([, set]) => set.size > 1).map(([token]) => token);
    expect(shared).toEqual([SHARED_TOKEN]);
    // The one allowed share: N/A and cannot-judge (status), neutral, and the autonomous border.
    expect([...ranges.get(SHARED_TOKEN)!].sort()).toEqual(['kind', 'neutral', 'status']);
    expect(
      SEMANTIC_COLORS.filter(
        (c) => c.range === 'kind' && c.graphic.sourceToken === SHARED_TOKEN,
      ).map((c) => c.meaning),
    ).toEqual(['kind.autonomous']);
  });

  // U17 (NFR3.173): the plugin colour must collide with no phase, kind, series or model/agent
  // value, in light and in dark. The range check above forbids a shared TOKEN; this forbids a
  // shared VALUE, which a second token with the same hex would otherwise slip through.
  // U28 (BR262.3, security-design.md section 3): widened from the plugin range alone to the
  // plugin AND agent ranges, each compared with every other graphic value and the nine model
  // colours in the same mode. Not generalised to every range: the model-4 dark value already
  // equals the status-medium dark value, an existing overlap this unit leaves out of scope.
  // U37 (BR374.5, NFR5.373): widened again to the person lane range and model colour 4 (re-picked
  // by U37, so the model-4 / status-medium dark overlap is gone); the person colours join the
  // compared values. Still not every range: two older overlaps (trace.in-progress text = the
  // interactive blue, #0f141a across modes) are out of U37's scope.
  it('gives the plugin, agent, person and model-4 values no other graphic row uses (NFR3.173, BR262.3, BR374.5)', () => {
    const plugin = SEMANTIC_COLORS.filter((c) => c.range === 'plugin');
    expect(plugin.map((c) => c.meaning)).toEqual(['plugin.stage']);
    expect(AGENT_COLORS).toHaveLength(8);
    const checked = [
      { range: 'plugin', values: plugin.map((c) => c.graphic) },
      { range: 'agent', values: AGENT_COLORS },
      { range: 'person', values: PERSON_COLORS },
      { range: 'model-4', values: [MODEL_AGENT_COLORS[3]!] },
    ];
    for (const { range, values } of checked) {
      const own = new Set(values.map((v) => v.cssVar));
      const others = [
        ...SEMANTIC_COLORS.map((c) => c.graphic),
        ...MODEL_AGENT_COLORS,
        ...AGENT_COLORS,
        ...PERSON_COLORS,
      ].filter((v) => !own.has(v.cssVar));
      for (const theme of THEMES) {
        const otherValues = others.map((v) => v[theme]);
        for (const v of values) expect(otherValues, `${range} ${theme}`).not.toContain(v[theme]);
      }
    }
  });

  // U37 (BR375.3, Q5 A): the three meanings whose glyph was an emoji (pause, warning) draw a
  // Cloudscape status icon instead, so they join series.value and neutral without a glyph.
  it('draws a glyph for every meaning but series.value, neutral and the icon ones (BR80.2, NFR3.4)', () => {
    const withoutGlyph = SEMANTIC_COLORS.filter((c) => c.glyph === null).map((c) => [
      c.meaning,
      c.icon ?? null,
    ]);
    expect(withoutGlyph).toEqual([
      ['trace.deferred', 'status-pending'],
      ['trace.unit-not-found', 'status-warning'],
      ['verdict.unverified', 'status-pending'],
      ['series.value', null],
      ['neutral', null],
    ]);
    for (const c of SEMANTIC_COLORS.filter((x) => x.glyph !== null))
      expect([...c.glyph!], c.meaning).toHaveLength(1);
  });
});

describe('values against the installed Cloudscape theme (BR80.3)', () => {
  it('equals the light and dark value of every source token', () => {
    const tables = installedTables();
    const meaningOf = new Map(
      SEMANTIC_COLORS.flatMap((c) => [
        [c.graphic.cssVar, c.meaning],
        [c.text.cssVar, c.meaning],
      ]),
    );
    const mismatches: string[] = [];
    let checked = 0;
    for (const value of ALL_THEME_VALUES) {
      if (value.sourceToken === 'fixed') continue;
      const actual = tokenValues(tables, value.sourceToken);
      checked += 1;
      if (actual.light !== value.light || actual.dark !== value.dark) {
        mismatches.push(
          `${meaningOf.get(value.cssVar) ?? 'model-agent'} ${value.cssVar} (${value.sourceToken}): ` +
            `expected ${value.light}/${value.dark}, installed ${actual.light}/${actual.dark}`,
        );
      }
    }
    expect(mismatches).toEqual([]);
    expect(checked).toBe(ALL_THEME_VALUES.length - 5);
  });

  it('reports a missing token, an ambiguous name or an unresolved chain instead of skipping', () => {
    expect(kebabOf('colorChartsPaletteCategorical17')).toBe('color-charts-palette-categorical-17');
    const css = `@layer x {
      body { --color-a-111111:#123456; --color-b-222222:var(--color-a-111111);
             --color-loop-333333:var(--color-loop-333333); --color-text-444444:inherit;
             --color-two-aaaaaa:#000000; --color-two-bbbbbb:#ffffff; }
      .awsui-context-flashbar:not(#\\9) { --color-b-222222:#ff0000; }
      @media not print { .awsui-dark-mode:not(#\\9) { --color-a-111111:#abcdef; } }
    }`;
    const tables = themeTables(css);
    // Context blocks are ignored; the dark table overlays the light one along the chain.
    expect(tokenValues(tables, 'colorB')).toEqual({ light: '#123456', dark: '#abcdef' });
    expect(() => tokenValues(tables, 'colorMissing')).toThrow(TokenError);
    expect(() => tokenValues(tables, 'colorTwo')).toThrow(/found 2/);
    expect(() => tokenValues(tables, 'colorLoop')).toThrow(/longer than 10/);
    expect(() => tokenValues(tables, 'colorText')).toThrow(/not a #rrggbb/);
  });
});

describe('semantic-colors.css (BR80.5)', () => {
  // U37 (BR374.1): the U37 variables (STYLE_THEME_VALUES) follow; a value the same in both modes
  // is defined once, in :root only.
  it('holds exactly the list in :root (light) and body.awsui-dark-mode (dark), unwrapped', () => {
    const css = readFileSync(
      join(APP_ROOT, 'src/web/app-shell/visual/semantic-colors.css'),
      'utf8',
    );
    const blocks = cssBlocks(css);
    expect(blocks.map((b) => [b.selector, b.atRules])).toEqual([
      [':root', []],
      ['body.awsui-dark-mode', []],
    ]);
    // U38 (BR385.1, S3): the tints and tint text colours (TINT_THEME_VALUES) come last, in both
    // blocks (no tint is the same in both modes).
    expect(blocks[0]!.declarations).toEqual(
      [...ALL_THEME_VALUES, ...STYLE_THEME_VALUES, ...TINT_THEME_VALUES].map((v) => [
        v.cssVar,
        v.light,
      ]),
    );
    expect(blocks[1]!.declarations).toEqual([
      ...ALL_THEME_VALUES.map((v) => [v.cssVar, v.dark]),
      ...STYLE_THEME_VALUES.filter((v) => v.dark !== v.light).map((v) => [v.cssVar, v.dark]),
      ...TINT_THEME_VALUES.filter((v) => v.dark !== v.light).map((v) => [v.cssVar, v.dark]),
    ]);
    const main = readFileSync(join(APP_ROOT, 'src/web/main.tsx'), 'utf8');
    const imports = main.split('\n').filter((l) => l.startsWith('import '));
    expect(imports.slice(0, 2)).toEqual([
      "import '@cloudscape-design/global-styles/index.css';",
      "import './app-shell/visual/semantic-colors.css';",
    ]);
  });
});

describe('contrast in light and dark (BR80.4, NFR3.1, AC3.2.2)', () => {
  it('keeps text 4.5:1 and graphics 3:1 on both backgrounds, kind badge text 4.5:1 on its colour', () => {
    const failures: string[] = [];
    const need = (what: string, ratio: number, min: number) => {
      if (ratio < min) failures.push(`${what}: ${ratio.toFixed(2)} < ${min}`);
    };
    for (const theme of THEMES) {
      for (const c of SEMANTIC_COLORS) {
        need(`${theme} ${c.graphic.cssVar}`, contrastRatio(c.graphic[theme], BACKGROUND[theme]), 3);
        const onBadge = c.range === 'kind' && c.text.sourceToken === 'fixed';
        const behind = onBadge ? c.graphic[theme] : BACKGROUND[theme];
        need(`${theme} ${c.text.cssVar}`, contrastRatio(c.text[theme], behind), 4.5);
      }
      // U28 (BR262.3): the agent colours are held to the same graphic 3:1.
      for (const m of [...MODEL_AGENT_COLORS, ...AGENT_COLORS])
        need(`${theme} ${m.cssVar}`, contrastRatio(m[theme], BACKGROUND[theme]), 3);
    }
    expect(failures).toEqual([]);
    // Spot values from design-system-mapping.md section 2 (same installed values).
    expect(contrastRatio('#c33d69', '#ffffff')).toBeCloseTo(5.01, 2);
    expect(contrastRatio('#ffffff', '#03524a')).toBeCloseTo(9.09, 2);
  });
});

describe('semanticColor and modelAgentColor (C25, BR80.6)', () => {
  it('gives var() references, the glyph and the key; unknown values become neutral + unknown', () => {
    // U38 (BR385.1): the tint and its text colour join the references.
    expect(semanticColor('trace.broken')).toEqual({
      meaning: 'trace.broken',
      graphic: 'var(--atlas-g-trace-broken)',
      text: 'var(--atlas-t-trace-broken)',
      tint: 'var(--atlas-tint-trace-broken)',
      tintText: 'var(--atlas-tint-text-trace-broken)',
      glyph: '✕',
      labelKey: 'u10.visual.meaning.trace.broken',
    });
    expect(semanticColor('neutral').glyph).toBe('');
    const unknown = semanticColor('trace.new-status' as SemanticMeaning);
    expect(unknown).toEqual({ ...semanticColor('neutral'), labelKey: UNKNOWN_LABEL_KEY });
    expect(SHELL_MESSAGES.ko[UNKNOWN_LABEL_KEY]).toBe('알 수 없음');
    expect([0, 3, 4, 8, 9, 20].map((i) => modelAgentColor(i))).toEqual([
      'var(--atlas-g-model-1)',
      'var(--atlas-g-model-4)',
      'var(--atlas-g-model-5)',
      'var(--atlas-g-model-9)',
      'var(--atlas-g-neutral)',
      'var(--atlas-g-neutral)',
    ]);
    // U37 (NFR3.372): model colour 4 is categorical 45 (was 10).
    expect(
      MODEL_AGENT_COLORS.map((m) => m.sourceToken.replace('colorChartsPaletteCategorical', '')),
    ).toEqual(['7', '8', '9', '45', '16', '17', '18', '19', '20']);
    expect([modelAgentColor(-1), modelAgentColor(1.5)]).toEqual([
      'var(--atlas-g-neutral)',
      'var(--atlas-g-neutral)',
    ]);
  });
});
