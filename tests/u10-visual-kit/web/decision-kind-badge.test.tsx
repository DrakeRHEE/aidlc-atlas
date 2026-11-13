// U10 DecisionKindBadge (BR80.2, NFR3.4; design-system-mapping.md section 2): the kind colour
// with the badge text colour, glyph + letter + full name; automatic approval has no fill and
// "○ 자동 승인". Colours are var() references only. U14 (BR102.1): plain spaces between the
// glyph, letter and name, so the text and an accessible name read "A 승인" (values only).
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  DecisionKindBadge,
  type DecisionKindLetter,
} from '../../../src/web/app-shell/visual/index.ts';
import { nonVarStyles, renderIn, styleCount } from './render.tsx';

const badge = () => screen.getByTestId('decision-kind-badge');

describe('DecisionKindBadge', () => {
  // U38 (BR385.1, AC6.3.1): A is tinted now - its tint behind its tint text colour, no border.
  it('draws "● A 승인" on the kind tint with its tint text colour', () => {
    renderIn(<DecisionKindBadge letter="A" autonomous={false} />);
    expect(badge().textContent).toBe('● A 승인');
    expect(badge().querySelector('[aria-hidden="true"]')!.textContent).toBe('●');
    expect(badge().getAttribute('style')).toBe(
      'background-color: var(--atlas-tint-kind-A); color: var(--atlas-tint-text-kind-A);',
    );
  });

  // U38 (BR385.2): the automatic approval is the neutral tint (was a border only).
  it('draws an automatic approval tinted, with no border and "○ 자동 승인"', () => {
    renderIn(<DecisionKindBadge letter="A" autonomous />);
    expect(badge().textContent).toBe('○ 자동 승인');
    expect(badge().getAttribute('data-meaning')).toBe('kind.autonomous');
    expect(badge().getAttribute('style')).not.toContain('border-color');
  });

  it('names all five kinds with their own glyph', () => {
    const letters: DecisionKindLetter[] = ['A', 'R', 'a', 'D', 'RV'];
    const seen = letters.map((letter) => {
      const { unmount } = renderIn(<DecisionKindBadge letter={letter} autonomous={false} />);
      const text = badge().textContent;
      unmount();
      return text;
    });
    expect(seen).toEqual([
      '● A 승인',
      '■ R 변경 요청',
      '• a 답변',
      '◆ D 지적 처리',
      '⬡ RV AI 리뷰',
    ]);
  });

  it('uses the English names', () => {
    renderIn(<DecisionKindBadge letter="R" autonomous={false} />, 'en');
    expect(badge().textContent).toBe('■ R Changes requested');
  });

  it('puts only var() references in its style', () => {
    const { container } = renderIn(<DecisionKindBadge letter="D" autonomous={false} />);
    // U38 (BR385.1): a filled badge is background + text colour, no border colour (3 -> 2).
    expect(styleCount(container)).toBe(2);
    expect(nonVarStyles(container)).toEqual([]);
  });
});
