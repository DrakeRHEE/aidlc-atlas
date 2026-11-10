// U10 C25 shared semantic colours (FR3.5, US3.2, BR80.1-BR80.6; functional-spec.md 1.6).
// The single source of every meaning colour: one row per meaning with its range, the CSS
// variables screens use (--atlas-g-<meaning> for graphics, --atlas-t-<meaning> for text), the
// Cloudscape tokens the light and dark values were copied from, a glyph and a message key.
// semantic-colors.css holds the same values (:root = light, body.awsui-dark-mode = dark); the
// tests keep the two equal, check the values against the installed Cloudscape theme (BR80.3)
// and check the contrast (BR80.4). Screens use only the var() references, never the values.

export const SEMANTIC_MEANINGS = [
  'phase.initialization',
  'phase.ideation',
  'phase.inception',
  'phase.construction',
  'phase.operation',
  'trace.linked',
  'trace.partial',
  'trace.broken',
  'trace.deferred',
  'trace.not-applicable',
  'trace.cannot-judge',
  'trace.in-progress',
  'trace.unknown',
  'trace.unit-not-found',
  'verdict.met',
  'verdict.not-met',
  'verdict.unverified',
  'verdict.not-applicable',
  'verdict.unknown',
  'kind.A',
  'kind.R',
  'kind.a',
  'kind.D',
  'kind.RV',
  'kind.autonomous',
  'series.value',
  // U17 (NFR3.173): the one plugin-stage colour of the gantt, its own range so it collides with
  // no phase, kind, series or model/agent token ("one range per graphic token").
  'plugin.stage',
  // U22 (BR204.1, C43 cssVars): the three delta-chip colours - good / bad from the metric's
  // good direction, never from the arithmetic direction, and neutral for none / new / no
  // goodDirection (BR201.3).
  'delta.good',
  'delta.bad',
  'delta.neutral',
  'neutral',
] as const;
export type SemanticMeaning = (typeof SEMANTIC_MEANINGS)[number];

/**
 * 'model-agent' keeps its C25 name but now means the model colours only; the agent cost colours
 * have their own range 'agent' (U28, BR262.1 / BR262.3).
 */
export type ColorRange =
  'phase' | 'status' | 'kind' | 'series' | 'model-agent' | 'agent' | 'plugin' | 'neutral';

/** One CSS variable with its light and dark value and the token they were copied from. */
export interface ThemeColorValue {
  readonly cssVar: string;
  /** Cloudscape token name, or 'fixed' for the kind badge text colour. */
  readonly sourceToken: string;
  readonly light: string;
  readonly dark: string;
}

export interface SemanticColorDefinition {
  readonly meaning: SemanticMeaning;
  readonly range: ColorRange;
  readonly graphic: ThemeColorValue;
  readonly text: ThemeColorValue;
  /** One character; null only for series.value and neutral (BR80.2). */
  readonly glyph: string | null;
  readonly labelKey: string;
}

/** What a part needs to draw a meaning: var() references, a glyph and a message key. */
export interface SemanticColor {
  readonly meaning: SemanticMeaning;
  /** e.g. 'var(--atlas-g-trace-broken)'. */
  readonly graphic: string;
  readonly text: string;
  /** '' when the meaning has no glyph. */
  readonly glyph: string;
  readonly labelKey: string;
}

/**
 * Light / dark values of the Cloudscape 3.0.1407 tokens used, copied with the BR80.3 reading
 * procedure from internal/base-theme/styles.scoped.css (the matching test re-reads them).
 */
const TOKENS = {
  colorChartsPaletteCategorical1: ['#688ae8', '#486de8'],
  colorChartsPaletteCategorical2: ['#c33d69', '#e07f9d'],
  colorChartsPaletteCategorical3: ['#2ea597', '#018977'],
  colorChartsPaletteCategorical4: ['#8456ce', '#b088f5'],
  colorChartsPaletteCategorical5: ['#e07941', '#c55305'],
  colorChartsPaletteCategorical6: ['#3759ce', '#8ea9ff'],
  colorChartsPaletteCategorical7: ['#962249', '#ffb0c8'],
  colorChartsPaletteCategorical8: ['#096f64', '#40bfa9'],
  colorChartsPaletteCategorical9: ['#6237a7', '#d6baff'],
  colorChartsPaletteCategorical10: ['#a84401', '#f89256'],
  colorChartsPaletteCategorical11: ['#273ea5', '#c3d1ff'],
  colorChartsPaletteCategorical12: ['#780d35', '#ffdfe8'],
  colorChartsPaletteCategorical13: ['#03524a', '#94e0d0'],
  colorChartsPaletteCategorical14: ['#4a238b', '#efe2ff'],
  colorChartsPaletteCategorical15: ['#7e3103', '#ffc6a4'],
  colorChartsPaletteCategorical16: ['#1b2b88', '#ecf0ff'],
  colorChartsPaletteCategorical17: ['#ce567c', '#d56889'],
  colorChartsPaletteCategorical18: ['#003e38', '#d7f7f0'],
  colorChartsPaletteCategorical19: ['#9469d6', '#a173ea'],
  colorChartsPaletteCategorical20: ['#602400', '#ffede2'],
  // U17: the plugin-stage colour. Categorical 1-20 are all taken (phases, kinds, the value
  // series and the nine model/agent colours), so the plugin range starts at 25, which no other
  // row uses and which holds 5.00:1 in light and 6.23:1 in dark.
  colorChartsPaletteCategorical25: ['#bc4d01', '#f27c36'],
  // U28 (NFR3.282, NFR requirements Q2 A): the eight agent cost colours, categorical and named
  // chart palette tokens no other row uses. Graphic contrast 3:1 on both backgrounds, CIE76
  // delta E >= 10 against the model colours, each other and every SEMANTIC_COLORS row, and no
  // value shared with any other variable (tests/u28-visual-polish/server/agent-colors.test.ts).
  colorChartsPaletteCategorical36: ['#5978e3', '#6384f5'],
  colorChartsYellow900: ['#5d4503', '#f1cf65'],
  colorChartsPaletteCategorical32: ['#da7596', '#c64a70'],
  colorChartsGreen1200: ['#0d4000', '#e4f7d5'],
  colorChartsPaletteCategorical34: ['#a783e1', '#8d59de'],
  colorChartsYellow500: ['#8a6b05', '#c59600'],
  colorChartsGreen700: ['#176702', '#8fca61'],
  colorChartsRed800: ['#972709', '#ffb3b0'],
  colorChartsStatusPositive: ['#67a353', '#69ae34'],
  colorChartsStatusHigh: ['#ba2e0f', '#fe6e73'],
  colorChartsStatusLow: ['#b2911c', '#dfb52c'],
  colorChartsStatusNeutral: ['#8c8c94', '#8c8c94'],
  colorChartsStatusInfo: ['#3184c2', '#08aad2'],
  colorChartsStatusMedium: ['#cc5f21', '#f89256'],
  colorTextBodyDefault: ['#0f141a', '#c6c6cd'],
  colorTextStatusSuccess: ['#00802f', '#2bb534'],
  colorTextStatusError: ['#db0000', '#ff7a7a'],
  colorTextStatusWarning: ['#855900', '#fbd332'],
  colorTextStatusInactive: ['#656871', '#a4a4ad'],
  colorTextStatusInfo: ['#006ce0', '#42b4ff'],
} as const satisfies Record<string, readonly [string, string]>;
type TokenName = keyof typeof TOKENS;

/** Kind badge text on the badge colour: white in light, #0f141a in dark (not a token). */
const FIXED_BADGE_TEXT = ['#ffffff', '#0f141a'] as const;

/** '--atlas-g-trace-broken' for ('g', 'trace.broken'). */
const varName = (kind: 'g' | 't', meaning: string): string =>
  `--atlas-${kind}-${meaning.replace('.', '-')}`;

function themeValue(cssVar: string, token: TokenName | 'fixed'): ThemeColorValue {
  const [light, dark] = token === 'fixed' ? FIXED_BADGE_TEXT : TOKENS[token];
  return { cssVar, sourceToken: token, light, dark };
}

function row(
  meaning: SemanticMeaning,
  range: ColorRange,
  graphic: TokenName,
  text: TokenName | 'fixed',
  glyph: string | null,
): SemanticColorDefinition {
  return {
    meaning,
    range,
    graphic: themeValue(varName('g', meaning), graphic),
    text: themeValue(varName('t', meaning), text),
    glyph,
    labelKey: `u10.visual.meaning.${meaning}`,
  };
}

/** functional-spec.md 1.6, one row per SemanticMeaning (BR80.1). */
export const SEMANTIC_COLORS: readonly SemanticColorDefinition[] = [
  row(
    'phase.initialization',
    'phase',
    'colorChartsPaletteCategorical5',
    'colorTextBodyDefault',
    '■',
  ),
  row('phase.ideation', 'phase', 'colorChartsPaletteCategorical1', 'colorTextBodyDefault', '■'),
  row('phase.inception', 'phase', 'colorChartsPaletteCategorical2', 'colorTextBodyDefault', '■'),
  row('phase.construction', 'phase', 'colorChartsPaletteCategorical3', 'colorTextBodyDefault', '■'),
  row('phase.operation', 'phase', 'colorChartsPaletteCategorical4', 'colorTextBodyDefault', '■'),
  row('trace.linked', 'status', 'colorChartsStatusPositive', 'colorTextStatusSuccess', '●'),
  row('trace.partial', 'status', 'colorChartsStatusPositive', 'colorTextStatusSuccess', '◐'),
  row('trace.broken', 'status', 'colorChartsStatusHigh', 'colorTextStatusError', '✕'),
  row('trace.deferred', 'status', 'colorChartsStatusLow', 'colorTextStatusWarning', '⏸'),
  row('trace.not-applicable', 'status', 'colorChartsStatusNeutral', 'colorTextStatusInactive', '∅'),
  row('trace.cannot-judge', 'status', 'colorChartsStatusNeutral', 'colorTextStatusInactive', '⊘'),
  row('trace.in-progress', 'status', 'colorChartsStatusInfo', 'colorTextStatusInfo', '⋯'),
  row('trace.unknown', 'status', 'colorChartsStatusMedium', 'colorTextStatusWarning', '?'),
  row('trace.unit-not-found', 'status', 'colorChartsStatusMedium', 'colorTextStatusWarning', '⚠'),
  row('verdict.met', 'status', 'colorChartsStatusPositive', 'colorTextStatusSuccess', '✓'),
  row('verdict.not-met', 'status', 'colorChartsStatusHigh', 'colorTextStatusError', '✕'),
  row('verdict.unverified', 'status', 'colorChartsStatusLow', 'colorTextStatusWarning', '⏸'),
  row(
    'verdict.not-applicable',
    'status',
    'colorChartsStatusNeutral',
    'colorTextStatusInactive',
    '∅',
  ),
  row('verdict.unknown', 'status', 'colorChartsStatusMedium', 'colorTextStatusWarning', '?'),
  row('kind.A', 'kind', 'colorChartsPaletteCategorical13', 'fixed', '●'),
  row('kind.R', 'kind', 'colorChartsPaletteCategorical12', 'fixed', '■'),
  row('kind.a', 'kind', 'colorChartsPaletteCategorical11', 'fixed', '•'),
  row('kind.D', 'kind', 'colorChartsPaletteCategorical14', 'fixed', '◆'),
  row('kind.RV', 'kind', 'colorChartsPaletteCategorical15', 'fixed', '⬡'),
  // Border only, no fill; told apart by ○ (the one allowed share of the neutral token).
  row('kind.autonomous', 'kind', 'colorChartsStatusNeutral', 'colorTextStatusInactive', '○'),
  row('series.value', 'series', 'colorChartsPaletteCategorical6', 'colorTextBodyDefault', null),
  // U17 (BR130.4): the gantt's plugin rows - the hexagon always comes with the badge text.
  row('plugin.stage', 'plugin', 'colorChartsPaletteCategorical25', 'colorTextBodyDefault', '⬢'),
  // U22 (BR201.3, BR204.1): the delta chip colours reuse the status tokens (same range), so
  // "good" matches verdict.met / trace.linked green and "bad" the error red. The chip draws
  // its own state symbol (▲▼—); these glyphs only name the colour in a legend.
  row('delta.good', 'status', 'colorChartsStatusPositive', 'colorTextStatusSuccess', '✓'),
  row('delta.bad', 'status', 'colorChartsStatusHigh', 'colorTextStatusError', '!'),
  row('delta.neutral', 'status', 'colorChartsStatusNeutral', 'colorTextStatusInactive', '·'),
  row('neutral', 'neutral', 'colorChartsStatusNeutral', 'colorTextStatusInactive', null),
];

/**
 * BR80.6: the nine model colours, categorical 7-10 then 16-20, in order. The name keeps "agent"
 * for C25 compatibility; since U28 the agent side uses AGENT_COLORS instead (BR262.1).
 */
export const MODEL_AGENT_COLORS: readonly ThemeColorValue[] = (
  [
    'colorChartsPaletteCategorical7',
    'colorChartsPaletteCategorical8',
    'colorChartsPaletteCategorical9',
    'colorChartsPaletteCategorical10',
    'colorChartsPaletteCategorical16',
    'colorChartsPaletteCategorical17',
    'colorChartsPaletteCategorical18',
    'colorChartsPaletteCategorical19',
    'colorChartsPaletteCategorical20',
  ] as const
).map((token, i) => themeValue(`--atlas-g-model-${i + 1}`, token));

/** U28 (BR262.1, NFR3.282): the eight agent cost colours, --atlas-g-agent-1..8, in this order. */
export const AGENT_COLORS: readonly ThemeColorValue[] = (
  [
    'colorChartsPaletteCategorical36',
    'colorChartsYellow900',
    'colorChartsPaletteCategorical32',
    'colorChartsGreen1200',
    'colorChartsPaletteCategorical34',
    'colorChartsYellow500',
    'colorChartsGreen700',
    'colorChartsRed800',
  ] as const
).map((token, i) => themeValue(`--atlas-g-agent-${i + 1}`, token));

/** Every variable semantic-colors.css defines, in file order. */
export const ALL_THEME_VALUES: readonly ThemeColorValue[] = [
  ...SEMANTIC_COLORS.flatMap((c) => [c.graphic, c.text]),
  ...MODEL_AGENT_COLORS,
  ...AGENT_COLORS,
];

/** Message key of the text drawn for a meaning that is not in the list (C15 rule). */
export const UNKNOWN_LABEL_KEY = 'u10.visual.unknown';

const BY_MEANING = new Map(SEMANTIC_COLORS.map((c) => [c.meaning as string, c]));
const NEUTRAL = BY_MEANING.get('neutral') as SemanticColorDefinition;
const ref = (value: ThemeColorValue) => `var(${value.cssVar})`;

/**
 * C25 semanticColor(meaning) (BR80.1): the var() references, glyph and message key of a
 * meaning. A value not in the list at run time (a server enum that grew) gets the neutral
 * colour and the "unknown" text.
 */
export function semanticColor(meaning: SemanticMeaning): SemanticColor {
  const found = BY_MEANING.get(meaning);
  const def = found ?? NEUTRAL;
  return {
    meaning: def.meaning,
    graphic: ref(def.graphic),
    text: ref(def.text),
    glyph: def.glyph ?? '',
    labelKey: found ? def.labelKey : UNKNOWN_LABEL_KEY,
  };
}

/** Index 0..length-1 of a palette -> that colour, anything else -> the neutral colour. */
function paletteColor(palette: readonly ThemeColorValue[], index: number): string {
  const value = Number.isInteger(index) && index >= 0 ? palette[index] : undefined;
  return value ? ref(value) : ref(NEUTRAL.graphic);
}

/**
 * C25 modelAgentColor(index) (BR80.6): index 0-8 -> the nine model colours, 9 and later ->
 * neutral. Models only since U28; agents use agentColor.
 */
export function modelAgentColor(index: number): string {
  return paletteColor(MODEL_AGENT_COLORS, index);
}

/** U28 agentColor(index) (BR262.1): index 0-7 -> the eight agent colours, 8 and later -> neutral. */
export function agentColor(index: number): string {
  return paletteColor(AGENT_COLORS, index);
}
