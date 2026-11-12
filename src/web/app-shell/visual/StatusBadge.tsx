// U10 C25 StatusBadge (BR80.2, NFR3.3, NFR3.4; design-system-mapping.md section 2): a status
// or verdict drawn as colour + glyph + text. The glyph is aria-hidden; the text is read. A
// meaning not in the list (a server value that grew) is drawn neutral with "알 수 없음". The
// text is React text only (NFR2.3); colours are var() references only.
// U37 (BR375.3, Q4 A, Q5 A): a meaning whose sign was an emoji (deferred / unverified: pause,
// unit not found: warning) draws a small Cloudscape status icon in the glyph's place; a caller
// may give the same icon to a badge of its own (the trace tab's read issues).
import Icon from '@cloudscape-design/components/icon';
import { useT } from '../messages.ts';
import { semanticColor, type SemanticMeaning, type StatusIconName } from './colors.ts';
import './visual-kit.css';

export interface StatusBadgeProps {
  readonly meaning: SemanticMeaning;
  /** e.g. "끊김: 코드 생성"; empty -> the meaning's name. */
  readonly text: string;
  /** U37: a status icon before the text when the meaning has no glyph or icon of its own. */
  readonly icon?: StatusIconName;
}

export function StatusBadge(props: StatusBadgeProps) {
  const t = useT();
  const color = semanticColor(props.meaning);
  const known = color.meaning === props.meaning;
  const name = t(color.labelKey);
  const text = known ? props.text || name : props.text ? `${name}: ${props.text}` : name;
  const dotted = props.meaning === 'trace.cannot-judge';
  const icon = color.glyph ? null : (color.icon ?? props.icon ?? null);
  return (
    <span
      className={dotted ? 'atlas-badge atlas-badge--dotted' : 'atlas-badge'}
      style={{ color: color.text, borderColor: color.graphic }}
      data-testid="status-badge"
      data-meaning={color.meaning}
    >
      {color.glyph && (
        // The glyph takes the text colour (4.5:1), the border the graphic colour (3:1).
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
