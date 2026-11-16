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
 * U41 (BR413.2, NFR3.413; nfr-design/performance-design.md section 4): the five activity heatmap
 * steps - one blue hue (226 deg, saturation 0.62) in five opaque shades, darker per step in light
 * and lighter per step in dark - and the number colour on steps 3-5. Every step holds 3:1 on the
 * container background (step 1 at least 3.1), neighbours 1.3:1, the number 4.5:1; the contrast
 * test re-measures these values.
 */
export const HEAT_COLORS: readonly ThemeColorValue[] = [
  fixed('--atlas-g-heat-1', '#748cde', '#4264d3'),
  fixed('--atlas-g-heat-2', '#5473d7', '#6581db'),
  fixed('--atlas-g-heat-3', '#3458cf', '#8b9fe4'),
  fixed('--atlas-g-heat-4', '#2644a4', '#b4c2ee'),
  fixed('--atlas-g-heat-5', '#1b3073', '#dae1f6'),
  fixed('--atlas-t-heat-strong', '#ffffff', '#0f141a'),
];

/**
 * U37: every variable semantic-colors.css adds after ALL_THEME_VALUES, in file order. A value
 * that is the same in both modes is defined once in :root; the others also in
 * body.awsui-dark-mode. U41 appends the heatmap steps.
 */
export const STYLE_THEME_VALUES: readonly ThemeColorValue[] = [
  ...SHELL_COLORS,
  ...TOOLTIP_COLORS,
  ...GRAPH_NEUTRAL_COLORS,
  ...DATA_NEUTRAL_COLORS,
  ...PERSON_COLORS,
  ...FOCUS_COLORS,
  ...HEAT_COLORS,
];

/**
 * U38 (BR385.1, BR385.3; security-design.md section 2): the 22 meanings drawn as a tinted badge -
 * the kinds A, a, RV and autonomous, neutral, the three delta colours, the nine trace states and
 * the five verdicts. R and D stay filled (a person has to act), so they have no tint.
 */
export const TINT_MEANINGS: readonly SemanticMeaning[] = [
  'kind.A',
  'kind.a',
  'kind.RV',
  'kind.autonomous',
  'neutral',
  'delta.good',
  'delta.bad',
  'delta.neutral',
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
];

/** U38: the share of the graphic colour mixed into the container background (14%, sRGB). */
export const TINT_SHARE = 0.14;

/**
 * U38: the tint of every TINT_MEANINGS row, precomputed per channel as
 * round(bg + 0.14 x (graphic - bg)) on colorBackgroundContainerContent (light #ffffff, dark
 * #161d26) - one hex per mode, because a color-mix() in :root would be computed once there and
 * give the light tint in dark too. A test recomputes every value from the graphic colour.
 */
const TINT_HEX: Readonly<Record<string, readonly [light: string, dark: string]>> = {
  'kind.A': ['#dce7e6', '#28383e'],
  'kind.a': ['#e1e4f2', '#2e3644'],
  'kind.RV': ['#ede2dc', '#373538'],
  'kind.autonomous': ['#efeff0', '#272d35'],
  neutral: ['#efeff0', '#272d35'],
  'delta.good': ['#eaf2e7', '#223128'],
  'delta.bad': ['#f5e2dd', '#362831'],
  'delta.neutral': ['#efeff0', '#272d35'],
  'trace.linked': ['#eaf2e7', '#223128'],
  'trace.partial': ['#eaf2e7', '#223128'],
  'trace.broken': ['#f5e2dd', '#362831'],
  'trace.deferred': ['#f4f0df', '#323227'],
  'trace.not-applicable': ['#efeff0', '#272d35'],
  'trace.cannot-judge': ['#efeff0', '#272d35'],
  'trace.in-progress': ['#e2eef6', '#14313e'],
  'trace.unknown': ['#f8e9e0', '#362d2d'],
  'trace.unit-not-found': ['#f8e9e0', '#362d2d'],
  'verdict.met': ['#eaf2e7', '#223128'],
  'verdict.not-met': ['#f5e2dd', '#362831'],
  'verdict.unverified': ['#f4f0df', '#323227'],
  'verdict.not-applicable': ['#efeff0', '#272d35'],
  'verdict.unknown': ['#f8e9e0', '#362d2d'],
};

/**
 * U38 (security-design.md section 2 "새 판 글자 변수 11개의 값"): the text colour on the tint of the
 * TINT_TEXT_OWN meanings (colors.ts). The kinds take their graphic colour in both modes; the red
 * family its graphic colour in light and its --atlas-t-* in dark; the green family Cloudscape's
 * colorChartsGreen700 light value and its --atlas-t-* in dark; trace.in-progress
 * colorChartsBlue1700's light value and its --atlas-t-* in dark. A test checks every repeated hex
 * against the variable it repeats, so the two cannot drift apart.
 */
const TINT_TEXT_HEX: Readonly<Record<string, readonly [light: string, dark: string]>> = {
  'kind.A': ['#03524a', '#94e0d0'],
  'kind.a': ['#273ea5', '#c3d1ff'],
  'kind.RV': ['#7e3103', '#ffc6a4'],
  'delta.bad': ['#ba2e0f', '#ff7a7a'],
  'trace.broken': ['#ba2e0f', '#ff7a7a'],
  'verdict.not-met': ['#ba2e0f', '#ff7a7a'],
  'delta.good': ['#176702', '#2bb534'],
  'trace.linked': ['#176702', '#2bb534'],
  'trace.partial': ['#176702', '#2bb534'],
  'verdict.met': ['#176702', '#2bb534'],
  'trace.in-progress': ['#015b9d', '#42b4ff'],
};

const tintValue = (
  kind: 'tint' | 'tint-text',
  meaning: SemanticMeaning,
  hex: readonly [string, string],
): ThemeColorValue => fixed(meaningVar(kind, meaning), hex[0], hex[1]);

/** U38: the tints, --atlas-tint-<m>, in TINT_MEANINGS order. */
export const TINT_COLORS: readonly ThemeColorValue[] = TINT_MEANINGS.map((m) =>
  tintValue('tint', m, TINT_HEX[m]!),
);

/** U38: the own tint text colours, --atlas-tint-text-<m>, in TINT_MEANINGS order. */
export const TINT_TEXT_COLORS: readonly ThemeColorValue[] = TINT_MEANINGS.filter(
  (m) => TINT_TEXT_HEX[m] !== undefined,
).map((m) => tintValue('tint-text', m, TINT_TEXT_HEX[m]!));

/**
 * U38: every variable semantic-colors.css adds after STYLE_THEME_VALUES, in file order - the 22
 * tints then the 11 tint text colours, in :root (light) and again in body.awsui-dark-mode (dark).
 */
export const TINT_THEME_VALUES: readonly ThemeColorValue[] = [...TINT_COLORS, ...TINT_TEXT_COLORS];

/**
 * U37 (BR374.1, functional-spec.md section 4): the white page background of picture exports.
 * The export renderer (lazy chunk) needs a real colour value, and colour values live only here
 * and in semantic-colors.css.
 */
export const EXPORT_BACKGROUND = '#ffffff';
