// U10 StatusBadge (BR80.2, NFR3.3, NFR3.4, NFR6.1, AC3.2.1): colour always with a glyph and
// text; the glyph is aria-hidden and the text is read; an unknown meaning is neutral with
// "알 수 없음". Colours are var() references only and record text stays text (NFR2.3).
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBadge, type SemanticMeaning } from '../../../src/web/app-shell/visual/index.ts';
import { MARKUP, nonVarStyles, renderIn, styleCount } from './render.tsx';

describe('StatusBadge (BR80.2)', () => {
  it('draws the glyph hidden from screen readers and the text read aloud', () => {
    renderIn(<StatusBadge meaning="trace.broken" text="끊김: 코드 생성" />);
    const badge = screen.getByTestId('status-badge');
    const glyph = badge.querySelector('[aria-hidden="true"]')!;
    expect(glyph.textContent).toBe('✕');
    expect(screen.getByTestId('status-badge-text').textContent).toBe('끊김: 코드 생성');
    // U38 (BR385.1, AC6.3.1): tinted - the tint behind its tint text colour, no border.
    expect(badge.getAttribute('style')).toBe(
      'background-color: var(--atlas-tint-trace-broken); color: var(--atlas-tint-text-trace-broken);',
    );
  });

  it("uses the meaning's name when the text is empty, in Korean and English", () => {
    const { unmount } = renderIn(<StatusBadge meaning="verdict.unverified" text="" />);
    expect(screen.getByTestId('status-badge-text').textContent).toBe('확인 안 됨');
    unmount();
    renderIn(<StatusBadge meaning="verdict.unverified" text="" />, 'en');
    expect(screen.getByTestId('status-badge-text').textContent).toBe('Unverified');
  });

  it('draws an unknown meaning neutral with "알 수 없음" (NFR6.1)', () => {
    renderIn(<StatusBadge meaning={'trace.renamed' as SemanticMeaning} text="renamed" />);
    const badge = screen.getByTestId('status-badge');
    expect(badge.getAttribute('data-meaning')).toBe('neutral');
    expect(screen.getByTestId('status-badge-text').textContent).toBe('알 수 없음: renamed');
    expect(badge.getAttribute('style')).toContain('var(--atlas-t-neutral)');
  });

  it('gives "판정할 수 없음" a dotted border and its own glyph', () => {
    renderIn(<StatusBadge meaning="trace.cannot-judge" text="" />);
    const badge = screen.getByTestId('status-badge');
    expect(badge.className).toContain('atlas-badge--dotted');
    expect(badge.querySelector('[aria-hidden="true"]')!.textContent).toBe('⊘');
  });

  it('shows markup text as text and uses var() colours only (NFR2.3)', () => {
    const { container } = renderIn(<StatusBadge meaning="trace.linked" text={MARKUP} />);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByTestId('status-badge-text').textContent).toBe(MARKUP);
    expect(styleCount(container)).toBe(2);
    expect(nonVarStyles(container)).toEqual([]);
  });
});
