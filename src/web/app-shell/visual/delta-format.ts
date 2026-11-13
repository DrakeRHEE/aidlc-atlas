// U22 C43 delta display calculation (BR201.1-BR201.3; NFR6.221): everything the DeltaChip
// shows is computed here as a pure function, so the whole input-to-display table of
// nfr-requirements/security-requirements.md is covered by one test file. The chip never
// judges up/down itself - the server-sent state is displayed as given (BR201.1); the pct
// arrives signed (the C43 adapter's change x 100), the chip takes the absolute value, rounds
// half-up to an integer and prefixes the sign derived from the state, so a contradictory
// input sign is safe (NFR6.221). Colour follows good/bad, never direction (BR201.3): no
// goodDirection, none and new are neutral; state equal to goodDirection is good; a mismatch
// is bad. Colours are named as semantic meanings only (BR204.1 - the var() references come
// from colors.ts).
// U25 (BR235.4): with unit 'pp' the pct is in percentage points - the absolute value is rounded
// half-up to one decimal, the state's sign goes in front ("+2.3", a rounded 0 stays "+0.0" as
// U22's "0%") and the chip puts it into the u10.visual.delta.ppValue template ("+2.3%p" /
// "+2.3 pp"). A missing or unknown unit reads as 'pct': the integer rule above, unchanged.
// U38 (BR386.3, BR386.4; SG-20, SG-21): the figure carries no sign any more ("12%", "4.6%p") -
// the arrow and the state words give the direction. A relative percent whose ROUNDED absolute
// value is 1000 or more is drawn as words only ("크게 늘어남" / "크게 줄어듦", stateKey bigUp /
// bigDown, no pctText); its signed exact value ("+5285%") goes in exactText for the chip's
// popover. Percentage points never take the big rule. The server's state and C43 are unchanged.
import type { SemanticMeaning } from './colors.ts';

/** C43: the server-judged delta states; new = no valid previous-period denominator. */
export type DeltaState = 'up' | 'down' | 'none' | 'new';

/** C43 Delta: the shape the chip receives as given - it never re-judges (BR201.1). */
export interface Delta {
  readonly state: DeltaState;
  /** Signed percent value (+12 -> "▲ 12%" since U38), only meaningful for up / down. */
  readonly pct?: number;
  /** The metric's good direction; missing -> neutral colour (BR201.3). */
  readonly goodDirection?: 'up' | 'down';
  /** The screen resolves this to the noteText prop; the chip never reads it. */
  readonly noteKey?: string;
  /** U25: 'pp' = percentage points; absent, 'pct' or unknown = a relative percent. */
  readonly unit?: 'pct' | 'pp';
}

/** U25 (BR235.4): the message template of a percentage-point figure ("{value}%p"). */
export const PP_VALUE_KEY = 'u10.visual.delta.ppValue';

/** The three delta colour meanings (BR204.1). */
export type DeltaMeaning = 'delta.good' | 'delta.bad' | 'delta.neutral';

/** Everything the chip draws for one Delta. */
export interface DeltaDisplay {
  /** The decorative state symbol (aria-hidden; the words carry the meaning, BR201.4). */
  readonly symbol: '▲' | '▼' | '—';
  /**
   * '12%' / '52%' (U38: no sign), or null when the state has no percent (none / new / missing /
   * NaN) or the change is big (U38, BR386.4). U25: for unit 'pp' the one-decimal figure ('2.3'),
   * to be put into pctTemplateKey.
   */
  readonly pctText: string | null;
  /** U25: the message template the figure goes into ({value}); null = pctText as it is. */
  readonly pctTemplateKey: string | null;
  /**
   * Message key of the state words ('u10.visual.delta.up' ...; U38: 'u10.visual.delta.bigUp' /
   * 'bigDown' for a big change).
   */
  readonly stateKey: string;
  /** U38 (BR386.4): the signed exact percent of a big change ('+5285%'); null otherwise. */
  readonly exactText: string | null;
  /** none / new and a missing percent show the words; beside a percent they are SR-only. */
  readonly stateTextVisible: boolean;
  /** The colour meaning; colors.ts turns it into the var() references (BR204.1). */
  readonly meaning: DeltaMeaning & SemanticMeaning;
}

const SYMBOLS: Readonly<Record<DeltaState, '▲' | '▼' | '—'>> = {
  up: '▲',
  down: '▼',
  none: '—',
  new: '—',
};

/** U38 (BR386.4): a relative percent whose rounded absolute value reaches this is "big". */
export const BIG_CHANGE_PCT = 1000;

/** BR201.2: the rounded absolute figure of an up / down delta; null when it has none. */
function roundedFigure(state: DeltaState, pct: number | undefined, points: boolean): number | null {
  if (state !== 'up' && state !== 'down') return null; // none / new ignore pct
  if (typeof pct !== 'number' || !Number.isFinite(pct)) return null; // omit, never throw
  return points ? Math.round(Math.abs(pct) * 10) / 10 : Math.round(Math.abs(pct));
}

/**
 * BR201.2 percent text: absolute value, half-up integer rounding. U25 (BR235.4): percentage
 * points round half-up to one decimal and carry no '%' (the template adds the unit). U38
 * (BR386.3): no sign in front - the arrow and the state words give the direction.
 */
function pctText(figure: number | null, points: boolean): string | null {
  if (figure === null) return null;
  return points ? figure.toFixed(1) : `${figure}%`;
}

/** BR201.3: colour by good/bad, not by direction; missing goodDirection is neutral. */
function meaning(state: DeltaState, goodDirection: 'up' | 'down' | undefined): DeltaMeaning {
  if (!goodDirection || state === 'none' || state === 'new') return 'delta.neutral';
  return state === goodDirection ? 'delta.good' : 'delta.bad';
}

/** The full display of one server-judged Delta (the NFR6.221 input-to-display table). */
export function deltaDisplay(delta: Delta): DeltaDisplay {
  const points = delta.unit === 'pp';
  const figure = roundedFigure(delta.state, delta.pct, points);
  // U38 (BR386.4): relative percents only, judged on the rounded figure (999.5 -> 1000 -> big).
  const big = !points && figure !== null && figure >= BIG_CHANGE_PCT;
  const pct = big ? null : pctText(figure, points);
  const sign = delta.state === 'up' ? '+' : '-';
  return {
    symbol: SYMBOLS[delta.state],
    pctText: pct,
    pctTemplateKey: points && pct !== null ? PP_VALUE_KEY : null,
    stateKey: big
      ? `u10.visual.delta.${delta.state === 'up' ? 'bigUp' : 'bigDown'}`
      : `u10.visual.delta.${delta.state}`,
    exactText: big ? `${sign}${figure}%` : null,
    stateTextVisible: pct === null,
    meaning: meaning(delta.state, delta.goodDirection),
  };
}
