// U16 C37 AdoptionBadge (BR128.1, NFR3.2): one AI-DLC adoption value drawn as symbol + text.
// The symbol differs per state (●◐○?ⓘ, and a warning icon for a version difference) and is
// aria-hidden decoration; the text is always there, so no state is told by colour alone. The
// text is React text only (NFR2.3).
// U37 (BR375.3, Q4 A): the version difference's warning sign was an emoji; it is the small
// Cloudscape status-warning icon now (ADOPTION_ICONS), and its symbol text is empty.
import Icon from '@cloudscape-design/components/icon';
import type { StatusIconName } from './colors.ts';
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

/** C37: the fixed symbol of each value ('' where an icon is drawn instead). */
export const ADOPTION_SYMBOLS: Readonly<Record<AdoptionBadgeState, string>> = {
  enabled: '●',
  'composed-disabled': '◐',
  'not-applied': '○',
  unknown: '?',
  'version-diff': '',
  'version-unknown': 'ⓘ',
  'effect-unknown': 'ⓘ',
};

/** U37 (BR375.3): the values drawn with a status icon instead of a symbol. */
export const ADOPTION_ICONS: Readonly<Partial<Record<AdoptionBadgeState, StatusIconName>>> = {
  'version-diff': 'status-warning',
};

export interface AdoptionBadgeProps {
  readonly state: AdoptionBadgeState;
  /** The words beside the symbol, e.g. '켜짐 0.1.0'. */
  readonly text: string;
}

export function AdoptionBadge({ state, text }: AdoptionBadgeProps) {
  const icon = ADOPTION_ICONS[state];
  return (
    <span className="atlas-adoption" data-testid="adoption-badge" data-state={state}>
      <span aria-hidden="true">
        {icon ? <Icon name={icon} size="small" /> : ADOPTION_SYMBOLS[state]}
      </span>{' '}
      <span data-testid="adoption-badge-text">{text}</span>
    </span>
  );
}
