// U10 C25 shared semantic colours, the values half (BR80.1, BR80.3, BR80.5, BR80.6): the light /
// dark value of every CSS variable in semantic-colors.css and the Cloudscape token each was
// copied from. The meanings, their order, ranges, glyphs, variable names and message keys come
// from colors.ts (the runtime half); this file only adds the source tokens and their values, so
// the two halves cannot drift.
// CI fix after U28 (NFR10.1, ENTRY_GZIP_LIMIT): only tests import this file. Nothing on the
// entry path may import it, and the visual-kit index re-exports none of its values (the C43
// import-path rule), so the token table stays out of the first-screen bundle; check:bundle
// fails a build whose entry holds a token name (checkEntryTexts).
import {
  AGENT_COLOR_COUNT,
  agentVar,
  type ColorRange,
  MODEL_COLOR_COUNT,
  meaningLabelKey,
  meaningVar,
  modelVar,
  PERSON_COLOR_COUNT,
  personVar,
  SEMANTIC_DEFINITIONS,
  SEMANTIC_MEANINGS,
  type SemanticColorDefinition,
  type SemanticMeaning,
  type ThemeColorValue,
} from './colors.ts';

export type { ColorRange, SemanticColorDefinition, ThemeColorValue };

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
  // U37 (BR374.2, NFR3.372): model colour 4 re-picked under the U28 conditions - the one
  // candidate that holds them (the old categorical 10 dark value equalled status medium dark).
  colorChartsPaletteCategorical45: ['#983c02', '#fca572'],
  // U37 (BR374.2, NFR3.371, requester NFR requirements Q1 A): the eight person lane colours of
  // the decision graph, in lane order. Graphic 3:1 on both backgrounds, CIE76 delta E >= 10
  // among themselves, against the plugin colour and against every SEMANTIC_COLORS graphic, and
  // no value shared with any other variable. For the decision tab only: they are not held apart
  // from the model and agent colours, so a screen that shows them together re-picks.
  colorChartsBlue11200: ['#00366d', '#ddf4ff'],
  colorChartsGreen800: ['#145d02', '#9fd673'],
  colorChartsBlue1700: ['#015b9d', '#63c6e7'],
  colorChartsYellow1000: ['#553f03', '#f7db8a'],
  colorChartsBlue1300: ['#529ccb', '#00819c'],
  colorChartsPaletteCategorical22: ['#a32952', '#f5a2bb'],
  colorChartsPaletteCategorical23: ['#0d7d70', '#00b09b'],
  colorChartsRed900: ['#892407', '#ffc4c0'],
  // U37 (BR374.4, NFR3.373): the neutral data colour (cost bars, quality reviews) and the bar
  // track - not the interactive blue.
  colorTextColumnHeader: ['#424650', '#b4b4bb'],
  colorBackgroundContainerContent: ['#ffffff', '#161d26'],
  // U37 (BR374.1): the focus ring of the app's own focusable text (Cloudscape's focus colour).
  colorBorderItemFocused: ['#006ce0', '#42b4ff'],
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

/**
 * functional-spec.md 1.6: the graphic and text source token of every meaning. The Record type
 * makes a missing or extra meaning a type error; the order is SEMANTIC_MEANINGS (colors.ts).
 */
const SOURCE_TOKENS: Readonly<
  Record<SemanticMeaning, readonly [graphic: TokenName, text: TokenName | 'fixed']>
> = {
  'phase.initialization': ['colorChartsPaletteCategorical5', 'colorTextBodyDefault'],
  'phase.ideation': ['colorChartsPaletteCategorical1', 'colorTextBodyDefault'],
  'phase.inception': ['colorChartsPaletteCategorical2', 'colorTextBodyDefault'],
  'phase.construction': ['colorChartsPaletteCategorical3', 'colorTextBodyDefault'],
  'phase.operation': ['colorChartsPaletteCategorical4', 'colorTextBodyDefault'],
  'trace.linked': ['colorChartsStatusPositive', 'colorTextStatusSuccess'],
  'trace.partial': ['colorChartsStatusPositive', 'colorTextStatusSuccess'],
  'trace.broken': ['colorChartsStatusHigh', 'colorTextStatusError'],
  'trace.deferred': ['colorChartsStatusLow', 'colorTextStatusWarning'],
  'trace.not-applicable': ['colorChartsStatusNeutral', 'colorTextStatusInactive'],
  'trace.cannot-judge': ['colorChartsStatusNeutral', 'colorTextStatusInactive'],
  'trace.in-progress': ['colorChartsStatusInfo', 'colorTextStatusInfo'],
  'trace.unknown': ['colorChartsStatusMedium', 'colorTextStatusWarning'],
  'trace.unit-not-found': ['colorChartsStatusMedium', 'colorTextStatusWarning'],
  'verdict.met': ['colorChartsStatusPositive', 'colorTextStatusSuccess'],
  'verdict.not-met': ['colorChartsStatusHigh', 'colorTextStatusError'],
  'verdict.unverified': ['colorChartsStatusLow', 'colorTextStatusWarning'],
  'verdict.not-applicable': ['colorChartsStatusNeutral', 'colorTextStatusInactive'],
  'verdict.unknown': ['colorChartsStatusMedium', 'colorTextStatusWarning'],
  'kind.A': ['colorChartsPaletteCategorical13', 'fixed'],
  'kind.R': ['colorChartsPaletteCategorical12', 'fixed'],
  'kind.a': ['colorChartsPaletteCategorical11', 'fixed'],
  'kind.D': ['colorChartsPaletteCategorical14', 'fixed'],
  'kind.RV': ['colorChartsPaletteCategorical15', 'fixed'],
  // Border only, no fill (the one allowed share of the neutral token).
  'kind.autonomous': ['colorChartsStatusNeutral', 'colorTextStatusInactive'],
  'series.value': ['colorChartsPaletteCategorical6', 'colorTextBodyDefault'],
  'plugin.stage': ['colorChartsPaletteCategorical25', 'colorTextBodyDefault'],
  // U22 (BR201.3, BR204.1): the delta chip colours reuse the status tokens (same range), so
  // "good" matches verdict.met / trace.linked green and "bad" the error red.
  'delta.good': ['colorChartsStatusPositive', 'colorTextStatusSuccess'],
  'delta.bad': ['colorChartsStatusHigh', 'colorTextStatusError'],
  'delta.neutral': ['colorChartsStatusNeutral', 'colorTextStatusInactive'],
  neutral: ['colorChartsStatusNeutral', 'colorTextStatusInactive'],
};

/**
 * BR80.6: the nine model colours, categorical 7-9, 45 (U37, NFR3.372: was 10) then 16-20, in
 * order.
 */
const MODEL_TOKENS = [
  'colorChartsPaletteCategorical7',
  'colorChartsPaletteCategorical8',
  'colorChartsPaletteCategorical9',
  'colorChartsPaletteCategorical45',
  'colorChartsPaletteCategorical16',
  'colorChartsPaletteCategorical17',
  'colorChartsPaletteCategorical18',
  'colorChartsPaletteCategorical19',
  'colorChartsPaletteCategorical20',
] as const satisfies readonly TokenName[] & { readonly length: typeof MODEL_COLOR_COUNT };

/** U28 (BR262.1, NFR3.282): the eight agent cost colours, in this order. */
const AGENT_TOKENS = [
  'colorChartsPaletteCategorical36',
  'colorChartsYellow900',
  'colorChartsPaletteCategorical32',
  'colorChartsGreen1200',
  'colorChartsPaletteCategorical34',
  'colorChartsYellow500',
  'colorChartsGreen700',
  'colorChartsRed800',
] as const satisfies readonly TokenName[] & { readonly length: typeof AGENT_COLOR_COUNT };

function themeValue(cssVar: string, token: TokenName | 'fixed'): ThemeColorValue {
  const [light, dark] = token === 'fixed' ? FIXED_BADGE_TEXT : TOKENS[token];
  return { cssVar, sourceToken: token, light, dark };
}

/** functional-spec.md 1.6, one row per SemanticMeaning in SEMANTIC_MEANINGS order (BR80.1). */
export const SEMANTIC_COLORS: readonly SemanticColorDefinition[] = SEMANTIC_MEANINGS.map(
  (meaning) => {
    const { range, glyph, icon } = SEMANTIC_DEFINITIONS[meaning];
    const [graphic, text] = SOURCE_TOKENS[meaning];
    return {
      meaning,
      range,
      graphic: themeValue(meaningVar('g', meaning), graphic),
      text: themeValue(meaningVar('t', meaning), text),
      glyph,
      icon,
      labelKey: meaningLabelKey(meaning),
    };
  },
);

/**
 * BR80.6: the nine model colours, --atlas-g-model-1..9. The name keeps "agent" for C25
 * compatibility; since U28 the agent side uses AGENT_COLORS instead (BR262.1).
 */
export const MODEL_AGENT_COLORS: readonly ThemeColorValue[] = MODEL_TOKENS.map((token, i) =>
  themeValue(modelVar(i), token),
);

/** U28 (BR262.1, NFR3.282): the eight agent cost colours, --atlas-g-agent-1..8, in this order. */
export const AGENT_COLORS: readonly ThemeColorValue[] = AGENT_TOKENS.map((token, i) =>
  themeValue(agentVar(i), token),
);

/**
 * The meaning, model and agent variables of semantic-colors.css, in file order; each is defined
 * in :root (light) and again in body.awsui-dark-mode (dark).
 */
export const ALL_THEME_VALUES: readonly ThemeColorValue[] = [
  ...SEMANTIC_COLORS.flatMap((c) => [c.graphic, c.text]),
  ...MODEL_AGENT_COLORS,
  ...AGENT_COLORS,
];

/** U37 (BR374.2, NFR3.371): the eight person lane tokens, --atlas-g-person-1..8, in order. */
const PERSON_TOKENS = [
  'colorChartsBlue11200',
  'colorChartsGreen800',
  'colorChartsBlue1700',
  'colorChartsYellow1000',
  'colorChartsBlue1300',
  'colorChartsPaletteCategorical22',
  'colorChartsPaletteCategorical23',
  'colorChartsRed900',
] as const satisfies readonly TokenName[] & { readonly length: typeof PERSON_COLOR_COUNT };

/** U37: a variable with fixed values (not a Cloudscape token). */
const fixed = (cssVar: string, light: string, dark = light): ThemeColorValue => ({
  cssVar,
  sourceToken: 'fixed',
  light,
  dark,
});

/**
 * U37 (BR374.1): the top bar ("shell") colours - the same dark band in both modes, so each is
 * defined once in :root. --atlas-shell-interactive is the switch's "on" colour (BR374.3, the
 * focus ring's blue, NFR3.373), no phase colour.
 */
export const SHELL_COLORS: readonly ThemeColorValue[] = [
  fixed('--atlas-shell-bg', '#0f141a'),
  fixed('--atlas-shell-text', '#ffffff'),
  fixed('--atlas-shell-border', '#8c8c94'),
  fixed('--atlas-shell-focus', '#7fc4ff'),
  fixed('--atlas-shell-switch-off', '#5f6b7a'),
  fixed('--atlas-shell-interactive', '#7fc4ff'),
  fixed('--atlas-shell-warn-text', '#ffd180'),
];

/** U37 (BR374.1): the U4 tooltip (gantt and graph labels), light and dark. */
export const TOOLTIP_COLORS: readonly ThemeColorValue[] = [
  fixed('--atlas-tooltip-bg', '#ffffff', '#0f141a'),
  fixed('--atlas-tooltip-text', '#0f141a', '#e9ebed'),
  fixed('--atlas-tooltip-border', '#8c8c94'),
];

/**
 * U37 (BR374.1): the drawing neutrals of the gantt and the decision graph, the same in both
 * modes: grid lines, the minimap handle, the white mark outline (also the fill of an automatic
 * mark and the letter on a coloured mark), the letter on an automatic mark and the automatic
 * grey (automatic marks, links, a lane without a person colour).
 */
export const GRAPH_NEUTRAL_COLORS: readonly ThemeColorValue[] = [
  fixed('--atlas-g-gridline', 'rgba(127, 127, 127, 0.2)'),
  fixed('--atlas-g-handle', 'rgba(127, 127, 127, 0.25)'),
  fixed('--atlas-g-mark-outline', '#ffffff'),
  fixed('--atlas-g-mark-text-on-auto', '#000716'),
  fixed('--atlas-g-auto', '#7d8998'),
];

/** U37 (BR374.4, NFR3.373): the neutral data colour and the bar track. */
export const DATA_NEUTRAL_COLORS: readonly ThemeColorValue[] = [
  themeValue('--atlas-g-data-neutral', 'colorTextColumnHeader'),
  themeValue('--atlas-g-data-track', 'colorBackgroundContainerContent'),
];

/** U37 (BR374.2, NFR3.371): the eight person lane colours, --atlas-g-person-1..8. */
export const PERSON_COLORS: readonly ThemeColorValue[] = PERSON_TOKENS.map((token, i) =>
  themeValue(personVar(i), token),
);

/** U37 (BR374.1): the focus ring of the app's own focusable text and the demo highlight. */
export const FOCUS_COLORS: readonly ThemeColorValue[] = [
  themeValue('--atlas-focus-ring', 'colorBorderItemFocused'),
  fixed('--atlas-demo-highlight', '#ec7211'),
];

/**
 * U37: every variable semantic-colors.css adds after ALL_THEME_VALUES, in file order. A value
 * that is the same in both modes is defined once in :root; the others also in
 * body.awsui-dark-mode.
 */
export const STYLE_THEME_VALUES: readonly ThemeColorValue[] = [
  ...SHELL_COLORS,
  ...TOOLTIP_COLORS,
  ...GRAPH_NEUTRAL_COLORS,
  ...DATA_NEUTRAL_COLORS,
  ...PERSON_COLORS,
  ...FOCUS_COLORS,
];

/**
 * U37 (BR374.1, functional-spec.md section 4): the white page background of picture exports.
 * The export renderer (lazy chunk) needs a real colour value, and colour values live only here
 * and in semantic-colors.css.
 */
export const EXPORT_BACKGROUND = '#ffffff';
