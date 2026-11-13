// U10 C25 DecisionKindBadge (BR80.2, NFR3.4; design-system-mapping.md section 2 "의사결정 종류
// 배지"): the badge colour is the kind's colour with the fixed badge text colour on it (4.5:1),
// and the badge always shows the glyph, the letter and the full name ("● A 승인"). An automatic
// approval has no fill, a neutral border and "○ 자동 승인". The glyph is aria-hidden.
// U14 (BR102.1): plain spaces between the glyph, letter and name, so the badge's text and the
// accessible name of a control holding it read "A 승인" (the flex gap draws the same layout).
// U38 (BR385.1, BR385.2; SG-22): two weights. R (changes requested) and D (finding disposition)
// stay filled - a person has to act; A, a, RV and the automatic approval are tinted (the
// meaning's tint behind its tint text colour, no border). Glyph, letter and name are unchanged.
import { useT } from '../messages.ts';
import { semanticColor, type SemanticMeaning } from './colors.ts';
import './visual-kit.css';

export type DecisionKindLetter = 'A' | 'R' | 'a' | 'D' | 'RV';

export interface DecisionKindBadgeProps {
  readonly letter: DecisionKindLetter;
  readonly autonomous: boolean;
}

/** U38 (BR385.1): the kinds a person has to act on are the only filled ones. */
const FILLED_LETTERS: ReadonlySet<DecisionKindLetter> = new Set(['R', 'D']);

export function DecisionKindBadge(props: DecisionKindBadgeProps) {
  const t = useT();
  const meaning: SemanticMeaning = props.autonomous ? 'kind.autonomous' : `kind.${props.letter}`;
  const color = semanticColor(meaning);
  const filled = !props.autonomous && color.meaning === meaning && FILLED_LETTERS.has(props.letter);
  const style = filled
    ? { backgroundColor: color.graphic, color: color.text }
    : { backgroundColor: color.tint, color: color.tintText };
  return (
    <span
      className={filled ? 'atlas-badge atlas-badge--filled' : 'atlas-badge atlas-badge--tinted'}
      style={style}
      data-testid="decision-kind-badge"
      data-meaning={color.meaning}
      data-weight={filled ? 'filled' : 'tinted'}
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
