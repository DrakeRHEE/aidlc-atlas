// U10 C25 Avatar (BR82.4): U10 declared the props; U14 (BR104.1, AC7.4.1) draws "a small
// circle + the name": the circle holds the name's first character (upper case; the first
// syllable of a Korean name) and is decoration only - its letter comes from CSS (data-initial),
// so the circle adds no text and screen readers read the name text alone. An unresolved person
// gets a dashed circle with "?" and "미확인 <name or clone>" ("미확인" with no name): the shape
// and the words tell it apart, not a colour. The circle is neutral for everyone (no colour
// per person, so it never mixes with the graph's lane colours). Text is React text only.
import { useT } from '../messages.ts';
import { semanticColor } from './colors.ts';
import './visual-kit.css';

export interface AvatarProps {
  readonly name: string | null;
  readonly unresolved: boolean;
}

/** The circle's character: the first code point in upper case, '?' for no name. */
export function initialOf(name: string | null): string {
  return [...(name?.trim() ?? '')][0]?.toLocaleUpperCase() ?? '?';
}

export function Avatar(props: AvatarProps) {
  const t = useT();
  const name = props.name?.trim() ?? '';
  const label = props.unresolved
    ? [t('u10.visual.avatar.unresolved'), name].filter(Boolean).join(' ')
    : name || t('u10.visual.avatar.unresolved');
  const neutral = semanticColor('neutral');
  return (
    <span
      className={props.unresolved ? 'atlas-avatar atlas-avatar--unresolved' : 'atlas-avatar'}
      data-testid="avatar"
      data-unresolved={props.unresolved ? 'true' : undefined}
    >
      <span
        className="atlas-avatar__circle"
        aria-hidden="true"
        data-initial={props.unresolved ? '?' : initialOf(name || null)}
        style={{ color: neutral.text, borderColor: neutral.graphic }}
        data-testid="avatar-circle"
      />
      <span className="atlas-avatar__name">{label}</span>
    </span>
  );
}
