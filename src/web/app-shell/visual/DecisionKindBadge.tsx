// U10 C25 DecisionKindBadge (BR80.2, NFR3.4; design-system-mapping.md section 2 "의사결정 종류
// 배지"): the badge colour is the kind's colour with the fixed badge text colour on it (4.5:1),
// and the badge always shows the glyph, the letter and the full name ("● A 승인"). An automatic
// approval has no fill, a neutral border and "○ 자동 승인". The glyph is aria-hidden.
// U14 (BR102.1): plain spaces between the glyph, letter and name, so the badge's text and the
// accessible name of a control holding it read "A 승인" (the flex gap draws the same layout).
import { useT } from '../messages.ts';
import { semanticColor, type SemanticMeaning } from './colors.ts';
import './visual-kit.css';

export type DecisionKindLetter = 'A' | 'R' | 'a' | 'D' | 'RV';

export interface DecisionKindBadgeProps {
  readonly letter: DecisionKindLetter;
  readonly autonomous: boolean;
}

export function DecisionKindBadge(props: DecisionKindBadgeProps) {
  const t = useT();
  const meaning: SemanticMeaning = props.autonomous ? 'kind.autonomous' : `kind.${props.letter}`;
  const color = semanticColor(meaning);
  const filled = !props.autonomous && color.meaning === meaning;
  const style = filled
    ? { backgroundColor: color.graphic, borderColor: color.graphic, color: color.text }
    : { borderColor: color.graphic, color: color.text };
  return (
    <span
      className="atlas-badge"
      style={style}
      data-testid="decision-kind-badge"
      data-meaning={color.meaning}
    >
      <span className="atlas-badge__glyph" aria-hidden="true">
        {color.glyph}
      </span>{' '}
      {!props.autonomous && (
        <>
          <span>{props.letter}</span>{' '}
        </>
      )}
      <span>{t(color.labelKey)}</span>
    </span>
  );
}
