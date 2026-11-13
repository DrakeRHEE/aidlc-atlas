// U38 tinted badge colours (BR385.1, BR385.3; AC6.3.2; NFR2.383, NFR3.382, NFR8.383;
// security-design.md section 2 and section 4 S3-S5, S7). The 22 tints and 11 own tint text
// colours are declared in both blocks of semantic-colors.css equal to theme-values.ts (S3); every
// tint equals tintOf(container background, graphic colour) in both modes (S4); the text a badge
// really uses on its tint - the variable semanticColor(m).tintText names - holds at least the
// locked minimum contrast (floored measured value, never lowered), and R / D stay readable
// filled (S5); a hex written twice equals the variable it repeats; and no entry file imports
// theme-values.ts (S7).
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  semanticColor,
  TINT_TEXT_OWN,
  type SemanticMeaning,
} from '../../../src/web/app-shell/visual/colors.ts';
import {
  AGENT_COLORS,
  ALL_THEME_VALUES,
  PERSON_COLORS,
  SEMANTIC_COLORS,
  STYLE_THEME_VALUES,
  TINT_COLORS,
  TINT_MEANINGS,
  TINT_SHARE,
  TINT_TEXT_COLORS,
  TINT_THEME_VALUES,
} from '../../../src/web/app-shell/visual/theme-values.ts';
import { contrastRatio } from '../../../src/web/u5-cost/format.ts';
import { cssBlocks } from '../../u10-visual-kit/helpers/cloudscape-tokens.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { floor2, tintOf } from './helpers/tint.ts';

const BACKGROUND = { light: '#ffffff', dark: '#161d26' } as const;
const THEMES = ['light', 'dark'] as const;

/** security-design.md section 2: the locked (floored) contrast of each tint text on its tint. */
const MINIMUM: Readonly<Record<string, readonly [light: number, dark: number]>> = {
  'kind.A': [7.19, 8.01],
  'kind.a': [7.15, 8.03],
  'kind.RV': [7.09, 8.02],
  'kind.autonomous': [4.84, 5.61],
  neutral: [4.84, 5.61],
  'delta.good': [6.16, 5.04],
  'delta.bad': [4.82, 5.52],
  'delta.neutral': [4.84, 5.61],
  'trace.linked': [6.16, 5.04],
  'trace.partial': [6.16, 5.04],
  'trace.broken': [4.82, 5.52],
  'trace.deferred': [5.36, 8.92],
  'trace.not-applicable': [4.84, 5.61],
  'trace.cannot-judge': [4.84, 5.61],
  'trace.in-progress': [5.96, 5.98],
  'trace.unknown': [5.17, 9.21],
  'trace.unit-not-found': [5.17, 9.21],
  'verdict.met': [6.16, 5.04],
  'verdict.not-met': [4.82, 5.52],
  'verdict.unverified': [5.36, 8.92],
  'verdict.not-applicable': [4.84, 5.61],
  'verdict.unknown': [5.17, 9.21],
};

const varName = (reference: string): string => /^var\((--[\w-]+)\)$/.exec(reference)![1]!;
const valueOf = new Map(
  [...ALL_THEME_VALUES, ...STYLE_THEME_VALUES, ...TINT_THEME_VALUES].map((v) => [v.cssVar, v]),
);
const row = (meaning: SemanticMeaning) => SEMANTIC_COLORS.find((c) => c.meaning === meaning)!;

describe('tint declarations (S3, NFR2.383)', () => {
  it('declares the 22 tints then the 11 own text colours last in :root and in dark mode', () => {
    expect(TINT_MEANINGS).toHaveLength(22);
    expect(TINT_COLORS).toHaveLength(22);
    expect(TINT_TEXT_COLORS.map((v) => v.cssVar)).toHaveLength(TINT_TEXT_OWN.size);
    const css = readFileSync(
      join(APP_ROOT, 'src/web/app-shell/visual/semantic-colors.css'),
      'utf8',
    );
    const [root, dark] = cssBlocks(css);
    const count = TINT_THEME_VALUES.length;
    expect(root!.declarations.slice(-count)).toEqual(
      TINT_THEME_VALUES.map((v) => [v.cssVar, v.light]),
    );
    expect(dark!.declarations.slice(-count)).toEqual(
      TINT_THEME_VALUES.map((v) => [v.cssVar, v.dark]),
    );
  });
});

describe('tint values (S4, BR385.1)', () => {
  it('equals the graphic colour at 14% on the container background in both modes', () => {
    expect(TINT_SHARE).toBe(0.14);
    const wrong: string[] = [];
    for (const [i, meaning] of TINT_MEANINGS.entries()) {
      for (const theme of THEMES) {
        const expected = tintOf(BACKGROUND[theme], row(meaning).graphic[theme]);
        if (TINT_COLORS[i]![theme] !== expected)
          wrong.push(
            `${theme} ${TINT_COLORS[i]!.cssVar}: ${TINT_COLORS[i]![theme]} != ${expected}`,
          );
      }
    }
    expect(wrong).toEqual([]);
    expect(tintOf('#ffffff', '#ba2e0f')).toBe('#f5e2dd');
  });
});

describe('tint text contrast (S5, BR385.3, NFR3.382)', () => {
  it('names the own tint text variable for the 11 TINT_TEXT_OWN meanings, else the text colour', () => {
    const names = TINT_MEANINGS.map((m) => varName(semanticColor(m).tintText));
    expect(names).toEqual(
      TINT_MEANINGS.map((m) =>
        TINT_TEXT_OWN.has(m)
          ? `--atlas-tint-text-${m.replace('.', '-')}`
          : `--atlas-t-${m.replace('.', '-')}`,
      ),
    );
    expect(TINT_MEANINGS.map((m) => varName(semanticColor(m).tint))).toEqual(
      TINT_COLORS.map((v) => v.cssVar),
    );
  });

  it('keeps every text a badge uses on its tint at or above the locked minimum (22 x 2)', () => {
    const below: string[] = [];
    let measured = 0;
    for (const [i, meaning] of TINT_MEANINGS.entries()) {
      const text = valueOf.get(varName(semanticColor(meaning).tintText))!;
      for (const [t, theme] of THEMES.entries()) {
        const ratio = contrastRatio(text[theme], TINT_COLORS[i]![theme]);
        const min = MINIMUM[meaning]![t]!;
        measured += 1;
        if (ratio < min || min < 4.5)
          below.push(`${theme} ${meaning}: ${ratio.toFixed(4)} < ${min}`);
        // The locked value is the floor of today's measurement: lowering it fails here too.
        if (floor2(ratio) !== min)
          below.push(`${theme} ${meaning}: locked ${min}, now ${floor2(ratio)}`);
      }
    }
    expect(below).toEqual([]);
    expect(measured).toBe(44);
  });

  it('keeps the filled R and D badges readable (white / #0f141a on the kind colour)', () => {
    const filled = (m: SemanticMeaning, theme: 'light' | 'dark') =>
      floor2(contrastRatio(row(m).text[theme], row(m).graphic[theme]));
    expect([filled('kind.R', 'light'), filled('kind.D', 'light')]).toEqual([11.0, 11.02]);
    expect([filled('kind.R', 'dark'), filled('kind.D', 'dark')]).toEqual([14.94, 14.96]);
  });

  it('repeats a hex only as a copy of the variable it stands for', () => {
    const own = (m: string) => TINT_TEXT_COLORS.find((v) => v.cssVar === `--atlas-tint-text-${m}`)!;
    for (const m of ['kind-A', 'kind-a', 'kind-RV']) {
      const g = valueOf.get(`--atlas-g-${m}`)!;
      expect([own(m).light, own(m).dark], m).toEqual([g.light, g.dark]);
    }
    const green700 = AGENT_COLORS.find((v) => v.sourceToken === 'colorChartsGreen700')!;
    const blue1700 = PERSON_COLORS.find((v) => v.sourceToken === 'colorChartsBlue1700')!;
    const pairs: [string, string, string][] = [
      [
        'delta-bad',
        valueOf.get('--atlas-g-delta-bad')!.light,
        valueOf.get('--atlas-t-delta-bad')!.dark,
      ],
      [
        'trace-broken',
        valueOf.get('--atlas-g-trace-broken')!.light,
        valueOf.get('--atlas-t-trace-broken')!.dark,
      ],
      [
        'verdict-not-met',
        valueOf.get('--atlas-g-verdict-not-met')!.light,
        valueOf.get('--atlas-t-verdict-not-met')!.dark,
      ],
      ['delta-good', green700.light, valueOf.get('--atlas-t-delta-good')!.dark],
      ['trace-linked', green700.light, valueOf.get('--atlas-t-trace-linked')!.dark],
      ['trace-partial', green700.light, valueOf.get('--atlas-t-trace-partial')!.dark],
      ['verdict-met', green700.light, valueOf.get('--atlas-t-verdict-met')!.dark],
      ['trace-in-progress', blue1700.light, valueOf.get('--atlas-t-trace-in-progress')!.dark],
    ];
    for (const [m, light, dark] of pairs)
      expect([own(m).light, own(m).dark], m).toEqual([light, dark]);
  });
});

describe('entry isolation (S7, NFR8.383)', () => {
  // The one importer is the picture export renderer of the lazy report-export chunk (its white
  // page background, U37); check:bundle's forbidden entry texts keep the table out of the entry.
  it('imports theme-values.ts from the lazy export renderer only, never from an entry file', () => {
    const root = join(APP_ROOT, 'src/web');
    const importers = readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && /\.tsx?$/.test(e.name))
      .map((e) => join(e.parentPath, e.name))
      .filter((path) => /from '[^']*theme-values(\.ts)?'/.test(readFileSync(path, 'utf8')))
      .map((path) => relative(APP_ROOT, path).split('\\').join('/'));
    expect(importers).toEqual(['src/web/u8-reports-analytics/export/render.ts']);
  });
});
