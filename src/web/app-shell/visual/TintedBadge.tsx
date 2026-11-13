// U38 TintedBadge (BR385.1, BR385.2; AC6.3.1, AC6.3.3; C61 Badge.weight; SG-22): a name-tag badge
// with no glyph - a meaning's tint behind its tint text colour, no border. It replaces the
// Cloudscape filled Badge where nobody has to act: the source badges ("git", "매핑표", "샘플"),
// "봇" and the self repository badge. Every caller passes the default meaning 'neutral', so the
// same kind of badge always looks the same (AC6.3.3). The text is a React text child only
// (NFR2.381); the colours are var() references only (NFR2.383).
import { semanticColor, type SemanticMeaning } from './colors.ts';
import './visual-kit.css';

export interface TintedBadgeProps {
  /** The badge text, drawn as given (React text only). */
  readonly text: string;
  /** The colour meaning; default 'neutral'. */
  readonly meaning?: SemanticMeaning;
  /** The test id of the badge itself; default 'tinted-badge'. */
  readonly testId?: string;
}

export function TintedBadge({
  text,
  meaning = 'neutral',
  testId = 'tinted-badge',
}: TintedBadgeProps) {
  const color = semanticColor(meaning);
  return (
    <span
      className="atlas-badge atlas-badge--tinted"
      style={{ backgroundColor: color.tint, color: color.tintText }}
      data-testid={testId}
      data-meaning={color.meaning}
      data-weight="tinted"
    >
      {text}
    </span>
  );
}
