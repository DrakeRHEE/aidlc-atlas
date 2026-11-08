// U16 C37 AdoptionBadge (BR128.1, NFR3.2): one AI-DLC adoption value drawn as symbol + text.
// The symbol differs per state (●◐○?⚠ⓘ) and is aria-hidden decoration; the text is always
// there, so no state is told by colour alone. The text is React text only (NFR2.3).
import './visual-kit.css';

/** The seven values a cell or a project card can show (C37). */
export type AdoptionBadgeState =
  | 'enabled'
  | 'composed-disabled'
  | 'not-applied'
  | 'unknown'
  | 'version-diff'
  | 'version-unknown'
  | 'effect-unknown';

/** C37: the fixed symbol of each value. */
export const ADOPTION_SYMBOLS: Readonly<Record<AdoptionBadgeState, string>> = {
  enabled: '●',
  'composed-disabled': '◐',
  'not-applied': '○',
  unknown: '?',
  'version-diff': '⚠',
  'version-unknown': 'ⓘ',
  'effect-unknown': 'ⓘ',
};

export interface AdoptionBadgeProps {
  readonly state: AdoptionBadgeState;
  /** The words beside the symbol, e.g. '켜짐 0.1.0'. */
  readonly text: string;
}

export function AdoptionBadge({ state, text }: AdoptionBadgeProps) {
  return (
    <span className="atlas-adoption" data-testid="adoption-badge" data-state={state}>
      <span aria-hidden="true">{ADOPTION_SYMBOLS[state]}</span>{' '}
      <span data-testid="adoption-badge-text">{text}</span>
    </span>
  );
}
