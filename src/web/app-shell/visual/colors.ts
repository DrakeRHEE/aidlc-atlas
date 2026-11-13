// U10 C25 shared semantic colours (FR3.5, US3.2, BR80.1-BR80.6; functional-spec.md 1.6).
// The runtime half of the colour list, free of values: the meanings in order, each meaning's
// range and glyph, the CSS variable names screens use (--atlas-g-<meaning> for graphics,
// --atlas-t-<meaning> for text), the message keys and the palette sizes. Screens use only the
// var() references, never the values.
// The values half (the Cloudscape tokens the light and dark values were copied from, and the
// values themselves) lives in theme-values.ts, which builds its tables from the definitions
// below so the two cannot drift. semantic-colors.css holds the same values (:root = light,
// body.awsui-dark-mode = dark); the tests keep the CSS equal to theme-values.ts, check the
// values against the installed Cloudscape theme (BR80.3) and check the contrast (BR80.4).
// CI fix after U28 (NFR10.1): theme-values.ts is imported by tests only, never by the entry
// path, so the token table (about 700 bytes gzipped) stays out of the first-screen bundle.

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

/**
 * U37 (BR375.3, Q4 A, Q5 A): the Cloudscape status icons that replace the emoji glyphs (warning, pause) -
 * drawn small and aria-hidden beside the text, which carries the meaning.
 */
export type StatusIconName = 'status-warning' | 'status-pending';

/** One full row of the colour list (built in theme-values.ts, used by the tests). */
export interface SemanticColorDefinition {
  readonly meaning: SemanticMeaning;
  readonly range: ColorRange;
  readonly graphic: ThemeColorValue;
  readonly text: ThemeColorValue;
  /**
   * One character; null for series.value and neutral (BR80.2) and, since U37, for the three
   * meanings drawn with a status icon instead (icon below).
   */
  readonly glyph: string | null;
  readonly icon?: StatusIconName | undefined;
  readonly labelKey: string;
}

/** The value-free part of a row: what the runtime needs besides the variable names. */
export interface SemanticMeaningDefinition {
  readonly range: ColorRange;
  /** One character; null for series.value, neutral and the icon meanings (BR80.2, BR375.3). */
  readonly glyph: string | null;
  /** U37 (BR375.3): the status icon drawn in the glyph's place. */
  readonly icon?: StatusIconName;
}

/** What a part needs to draw a meaning: var() references, a glyph and a message key. */
export interface SemanticColor {
  readonly meaning: SemanticMeaning;
  /** e.g. 'var(--atlas-g-trace-broken)'. */
  readonly graphic: string;
  readonly text: string;
  /** U38 (BR385.1): the tinted badge background, 'var(--atlas-tint-trace-broken)'. */
  readonly tint: string;
  /**
   * U38 (BR385.3, security-design.md section 2): the text colour on the tint - its own
   * 'var(--atlas-tint-text-<m>)' for the TINT_TEXT_OWN meanings, else the meaning's text colour.
   */
  readonly tintText: string;
  /** '' when the meaning has no glyph. */
  readonly glyph: string;
  /** U37 (BR375.3): the status icon drawn instead of a glyph, if any. */
  readonly icon?: StatusIconName | undefined;
  readonly labelKey: string;
}

/**
 * functional-spec.md 1.6: the range and glyph of every SemanticMeaning (BR80.1). The Record type
 * makes a missing or extra meaning a type error; the row order is SEMANTIC_MEANINGS.
 */
export const SEMANTIC_DEFINITIONS: Readonly<Record<SemanticMeaning, SemanticMeaningDefinition>> = {
  'phase.initialization': { range: 'phase', glyph: '■' },
  'phase.ideation': { range: 'phase', glyph: '■' },
  'phase.inception': { range: 'phase', glyph: '■' },
  'phase.construction': { range: 'phase', glyph: '■' },
  'phase.operation': { range: 'phase', glyph: '■' },
  'trace.linked': { range: 'status', glyph: '●' },
  'trace.partial': { range: 'status', glyph: '◐' },
  'trace.broken': { range: 'status', glyph: '✕' },
  // U37 (BR375.3, Q5 A): the pause and warning signs were emoji; Cloudscape icons replace them.
  'trace.deferred': { range: 'status', glyph: null, icon: 'status-pending' },
  'trace.not-applicable': { range: 'status', glyph: '∅' },
  'trace.cannot-judge': { range: 'status', glyph: '⊘' },
  'trace.in-progress': { range: 'status', glyph: '⋯' },
  'trace.unknown': { range: 'status', glyph: '?' },
  'trace.unit-not-found': { range: 'status', glyph: null, icon: 'status-warning' },
  'verdict.met': { range: 'status', glyph: '✓' },
  'verdict.not-met': { range: 'status', glyph: '✕' },
  'verdict.unverified': { range: 'status', glyph: null, icon: 'status-pending' },
  'verdict.not-applicable': { range: 'status', glyph: '∅' },
  'verdict.unknown': { range: 'status', glyph: '?' },
  'kind.A': { range: 'kind', glyph: '●' },
  'kind.R': { range: 'kind', glyph: '■' },
  'kind.a': { range: 'kind', glyph: '•' },
  'kind.D': { range: 'kind', glyph: '◆' },
  'kind.RV': { range: 'kind', glyph: '⬡' },
  // Border only, no fill; told apart by ○ (the one allowed share of the neutral token).
  'kind.autonomous': { range: 'kind', glyph: '○' },
  'series.value': { range: 'series', glyph: null },
  // U17 (BR130.4): the gantt's plugin rows - the hexagon always comes with the badge text.
  'plugin.stage': { range: 'plugin', glyph: '⬢' },
  // U22 (BR201.3, BR204.1): the chip draws its own state symbol (▲▼—); these glyphs only
  // name the colour in a legend.
  'delta.good': { range: 'status', glyph: '✓' },
  'delta.bad': { range: 'status', glyph: '!' },
  'delta.neutral': { range: 'status', glyph: '·' },
  neutral: { range: 'neutral', glyph: null },
};

/** BR80.6: the number of model colours, --atlas-g-model-1..9. */
export const MODEL_COLOR_COUNT = 9;
/** U28 (BR262.1): the number of agent cost colours, --atlas-g-agent-1..8. */
export const AGENT_COLOR_COUNT = 8;
/**
 * U37 (BR374.2, NFR3.371): the number of person lane colours, --atlas-g-person-1..8. The person
 * lane colours are for the decision tab only (requester NFR requirements Q1 A): they are not
 * held apart from the model and agent colours, so a screen that shows them together re-picks.
 */
export const PERSON_COLOR_COUNT = 8;

/**
 * '--atlas-g-trace-broken' for ('g', 'trace.broken'). U38: 'tint' and 'tint-text' name the
 * tinted badge background and its text colour ('--atlas-tint-trace-broken').
 */
export const meaningVar = (
  kind: 'g' | 't' | 'tint' | 'tint-text',
  meaning: SemanticMeaning,
): string => `--atlas-${kind}-${meaning.replace('.', '-')}`;

/**
 * U38 (BR385.3, security-design.md section 2): the eleven meanings whose text colour on their
 * tint is a variable of its own (--atlas-tint-text-<m>): the kind text colour is for a filled
 * badge, and the green / blue / red text colours fall under 4.5:1 on their tint in light. Every
 * other tinted meaning keeps its --atlas-t-<m> (4.5:1 or more on its tint in both modes).
 */
export const TINT_TEXT_OWN: ReadonlySet<SemanticMeaning> = new Set<SemanticMeaning>([
  'kind.A',
  'kind.a',
  'kind.RV',
  'delta.bad',
  'trace.broken',
  'verdict.not-met',
  'delta.good',
  'trace.linked',
  'trace.partial',
  'verdict.met',
  'trace.in-progress',
]);
/** '--atlas-g-model-1' for index 0. */
export const modelVar = (index: number): string => `--atlas-g-model-${index + 1}`;
/** '--atlas-g-agent-1' for index 0. */
export const agentVar = (index: number): string => `--atlas-g-agent-${index + 1}`;
/** U37: '--atlas-g-person-1' for index 0. */
export const personVar = (index: number): string => `--atlas-g-person-${index + 1}`;
/** 'u10.visual.meaning.trace.broken' for 'trace.broken'. */
export const meaningLabelKey = (meaning: SemanticMeaning): string =>
  `u10.visual.meaning.${meaning}`;

/**
 * U38 (BR385.1, frontend-components.md section 5): whether a meaning has a fill text colour, so
 * it can be drawn filled. Only the kind meanings with a fill (not the automatic approval) have
 * one today (--atlas-t-kind-*, the fixed badge text); a status meaning gets its
 * --atlas-fill-text-<m> from the unit that first draws it filled.
 */
export function hasFillText(meaning: SemanticMeaning): boolean {
  return SEMANTIC_DEFINITIONS[meaning]?.range === 'kind' && meaning !== 'kind.autonomous';
}

/** Message key of the text drawn for a meaning that is not in the list (C15 rule). */
export const UNKNOWN_LABEL_KEY = 'u10.visual.unknown';

const KNOWN = new Set<string>(SEMANTIC_MEANINGS);
const ref = (cssVar: string) => `var(${cssVar})`;
const NEUTRAL_GRAPHIC = ref(meaningVar('g', 'neutral'));

/**
 * C25 semanticColor(meaning) (BR80.1): the var() references, glyph and message key of a
 * meaning. A value not in the list at run time (a server enum that grew) gets the neutral
 * colour and the "unknown" text.
 */
export function semanticColor(meaning: SemanticMeaning): SemanticColor {
  const found = KNOWN.has(meaning);
  const key: SemanticMeaning = found ? meaning : 'neutral';
  return {
    meaning: key,
    graphic: ref(meaningVar('g', key)),
    text: ref(meaningVar('t', key)),
    tint: ref(meaningVar('tint', key)),
    tintText: ref(meaningVar(TINT_TEXT_OWN.has(key) ? 'tint-text' : 't', key)),
    glyph: SEMANTIC_DEFINITIONS[key].glyph ?? '',
    icon: SEMANTIC_DEFINITIONS[key].icon,
    labelKey: found ? meaningLabelKey(key) : UNKNOWN_LABEL_KEY,
  };
}

/** Index 0..count-1 of a palette -> that colour, anything else -> the neutral colour. */
function paletteColor(count: number, varOf: (index: number) => string, index: number): string {
  return Number.isInteger(index) && index >= 0 && index < count
    ? ref(varOf(index))
    : NEUTRAL_GRAPHIC;
}

/**
 * C25 modelAgentColor(index) (BR80.6): index 0-8 -> the nine model colours, 9 and later ->
 * neutral. Models only since U28; agents use agentColor.
 */
export function modelAgentColor(index: number): string {
  return paletteColor(MODEL_COLOR_COUNT, modelVar, index);
}

/** U28 agentColor(index) (BR262.1): index 0-7 -> the eight agent colours, 8 and later -> neutral. */
export function agentColor(index: number): string {
  return paletteColor(AGENT_COLOR_COUNT, agentVar, index);
}

/**
 * U37 (BR374.2, NFR3.371): the drawing-neutral colour of the decision graph (automatic marks,
 * links and a lane without a person colour).
 */
export const GRAPH_AUTO = ref('--atlas-g-auto');

/** U37 personColor(index): index 0-7 -> the eight person lane colours, others -> GRAPH_AUTO. */
export function personColor(index: number): string {
  return Number.isInteger(index) && index >= 0 && index < PERSON_COLOR_COUNT
    ? ref(personVar(index))
    : GRAPH_AUTO;
}
