// U10 C25 Avatar (BR82.4): U10 declares the props and this default part - a small circle with
// the name's first character, a dashed circle when the person is unresolved. U14 replaces the
// drawing with the same props. The name is the accessible name; text is React text only.
import { useT } from '../messages.ts';
import { semanticColor } from './colors.ts';
import './visual-kit.css';

export interface AvatarProps {
  readonly name: string | null;
  readonly unresolved: boolean;
}

export function Avatar(props: AvatarProps) {
  const t = useT();
  const name = props.name?.trim() ?? '';
  const label = props.unresolved
    ? [t('u10.visual.avatar.unresolved'), name].filter(Boolean).join(' ')
    : name || t('u10.visual.avatar.unresolved');
  const initial = [...name][0]?.toLocaleUpperCase() ?? '?';
  return (
    <span
      className={props.unresolved ? 'atlas-avatar atlas-avatar--unresolved' : 'atlas-avatar'}
      role="img"
      aria-label={label}
      style={{ color: semanticColor('neutral').text }}
      data-testid="avatar"
    >
      <span aria-hidden="true">{initial}</span>
    </span>
  );
}
