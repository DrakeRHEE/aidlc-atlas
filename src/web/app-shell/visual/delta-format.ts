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
import type { SemanticMeaning } from './colors.ts';

/** C43: the server-judged delta states; new = no valid previous-period denominator. */
export type DeltaState = 'up' | 'down' | 'none' | 'new';

/** C43 Delta: the shape the chip receives as given - it never re-judges (BR201.1). */
export interface Delta {
  readonly state: DeltaState;
  /** Signed percent value (+12 -> "▲ +12%"), only meaningful for up / down. */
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
   * '+12%' / '-52%', or null when the state has no percent (none / new / missing / NaN). U25:
   * for unit 'pp' the signed one-decimal figure ('+2.3'), to be put into pctTemplateKey.
   */
  readonly pctText: string | null;
  /** U25: the message template the figure goes into ({value}); null = pctText as it is. */
  readonly pctTemplateKey: string | null;
  /** Message key of the state words ('u10.visual.delta.up' ...). */
  readonly stateKey: string;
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

/**
 * BR201.2 percent text: absolute value, half-up integer rounding, sign from the state. U25
 * (BR235.4): percentage points round half-up to one decimal and carry no '%' (the template adds
 * the unit).
 */
function pctText(state: DeltaState, pct: number | undefined, points: boolean): string | null {
  if (state !== 'up' && state !== 'down') return null; // none / new ignore pct
  if (typeof pct !== 'number' || !Number.isFinite(pct)) return null; // omit, never throw
  const sign = state === 'up' ? '+' : '-';
  if (points) return `${sign}${(Math.round(Math.abs(pct) * 10) / 10).toFixed(1)}`;
  return `${sign}${Math.round(Math.abs(pct))}%`;
}

/** BR201.3: colour by good/bad, not by direction; missing goodDirection is neutral. */
function meaning(state: DeltaState, goodDirection: 'up' | 'down' | undefined): DeltaMeaning {
  if (!goodDirection || state === 'none' || state === 'new') return 'delta.neutral';
  return state === goodDirection ? 'delta.good' : 'delta.bad';
}

/** The full display of one server-judged Delta (the NFR6.221 input-to-display table). */
export function deltaDisplay(delta: Delta): DeltaDisplay {
  const points = delta.unit === 'pp';
  const pct = pctText(delta.state, delta.pct, points);
  return {
    symbol: SYMBOLS[delta.state],
    pctText: pct,
    pctTemplateKey: points && pct !== null ? PP_VALUE_KEY : null,
    stateKey: `u10.visual.delta.${delta.state}`,
    stateTextVisible: pct === null,
    meaning: meaning(delta.state, delta.goodDirection),
  };
}
