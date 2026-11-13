// U10 C25 StatusBadge (BR80.2, NFR3.3, NFR3.4; design-system-mapping.md section 2): a status
// or verdict drawn as colour + glyph + text. The glyph is aria-hidden; the text is read. A
// meaning not in the list (a server value that grew) is drawn neutral with "알 수 없음". The
// text is React text only (NFR2.3); colours are var() references only.
// U37 (BR375.3, Q4 A, Q5 A): a meaning whose sign was an emoji (deferred / unverified: pause,
// unit not found: warning) draws a small Cloudscape status icon in the glyph's place; a caller
// may give the same icon to a badge of its own (the trace tab's read issues).
// U38 (BR385.1, C61 Badge.weight; SG-22, SG-23): tinted by default - the meaning's tint behind
// its tint text colour, no border; trace.cannot-judge alone keeps a 1px dotted border in its
// graphic colour. `weight="filled"` draws the graphic colour behind the fill text colour, but
// only for a meaning that has a fill text colour (hasFillText); any other meaning falls back to
// tinted, so a filled badge never lacks a readable text colour (NFR6.381). No screen passes
// "filled" yet: the unit that first draws an error or blocked state adds its fill text colour.
import Icon from '@cloudscape-design/components/icon';
import { useT } from '../messages.ts';
import { hasFillText, semanticColor, type SemanticMeaning, type StatusIconName } from './colors.ts';
import './visual-kit.css';

export interface StatusBadgeProps {
  readonly meaning: SemanticMeaning;
  /** e.g. "끊김: 코드 생성"; empty -> the meaning's name. */
  readonly text: string;
  /** U37: a status icon before the text when the meaning has no glyph or icon of its own. */
  readonly icon?: StatusIconName;
  /** U38 (C61): 'tinted' (default) or 'filled' (a person has to act). */
  readonly weight?: 'filled' | 'tinted';
}

export function StatusBadge(props: StatusBadgeProps) {
  const t = useT();
  const color = semanticColor(props.meaning);
  const known = color.meaning === props.meaning;
  const name = t(color.labelKey);
  const text = known ? props.text || name : props.text ? `${name}: ${props.text}` : name;
  const dotted = color.meaning === 'trace.cannot-judge';
  const icon = color.glyph ? null : (color.icon ?? props.icon ?? null);
  const filled = props.weight === 'filled' && hasFillText(color.meaning);
  const className = [
    'atlas-badge',
    filled ? 'atlas-badge--filled' : 'atlas-badge--tinted',
    ...(dotted ? ['atlas-badge--dotted'] : []),
  ].join(' ');
  const style = filled
    ? { backgroundColor: color.graphic, color: color.text }
    : {
        backgroundColor: color.tint,
        color: color.tintText,
        ...(dotted ? { borderColor: color.graphic } : {}),
      };
  return (
    <span
      className={className}
      style={style}
      data-testid="status-badge"
      data-meaning={color.meaning}
      data-weight={filled ? 'filled' : 'tinted'}
    >
      {color.glyph && (
        // The glyph takes the text colour (4.5:1 on the tint).
        <span className="atlas-badge__glyph" aria-hidden="true">
          {color.glyph}
        </span>
      )}
      {icon && (
        // The icon takes the text colour like the glyph (Cloudscape "normal" inherits it).
        <span className="atlas-badge__glyph" aria-hidden="true" data-icon={icon}>
          <Icon name={icon} size="small" />
        </span>
      )}
      <span data-testid="status-badge-text">{text}</span>
    </span>
  );
}
