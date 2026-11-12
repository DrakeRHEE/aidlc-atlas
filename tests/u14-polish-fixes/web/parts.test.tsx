// U14 shared parts (BR103.1, BR103.2, BR104.1; AC7.1.1, AC7.1.2, AC7.4.1; NFR1.54, NFR2.53):
// the MetricCard frame (label / tabular number / secondary, the label as the link), the hero
// card on the same frame, the Skeleton place shapes (busy status, reduced motion, the card
// height of the number card), and the initial Avatar (neutral circle as decoration, dashed "?"
// with "미확인" when unresolved). Record text stays text.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  Avatar,
  HeroMetricCard,
  initialOf,
  MetricCard,
  Skeleton,
} from '../../../src/web/app-shell/visual/index.ts';
import { renderIn } from '../../u10-visual-kit/web/render.tsx';
import { MARKUP_VECTORS } from './helpers.tsx';

// Vitest runs from the project root.
const CSS = readFileSync(join(process.cwd(), 'src/web/app-shell/visual/visual-kit.css'), 'utf8');
/** The declarations of one CSS rule in visual-kit.css. */
const rule = (selector: string): string => {
  const at = CSS.indexOf(`${selector} {`);
  return at < 0 ? '' : CSS.slice(at, CSS.indexOf('}', at));
};

describe('U14 MetricCard and HeroMetricCard', () => {
  it('draws label / number / secondary with tabular figures and the label as the link (AC7.1.1)', () => {
    const onFollow = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(
      <MetricCard
        label="조직"
        value={4}
        secondary="샘플 데이터"
        href="/explore"
        onFollow={onFollow}
        testids={{ root: 'card', link: 'card-link', value: 'card-value' }}
      />,
    );
    const card = screen.getByTestId('card');
    expect(screen.getByTestId('card-link').textContent).toBe('조직');
    expect(screen.getByTestId('card-value').textContent).toBe('4');
    expect(within(screen.getByTestId('card-value')).getByText('4').className).toBe('atlas-number');
    expect(card.textContent).toBe('조직4 샘플 데이터');
    fireEvent.click(screen.getByTestId('card-link'));
    expect(onFollow).toHaveBeenCalledTimes(1);
  });

  it('keeps the secondary line height when there is none, and the hero card uses the frame', () => {
    const { container, unmount } = render(<MetricCard label="x" value="1" />);
    expect(container.querySelector('.atlas-metric__secondary')).not.toBeNull();
    unmount();
    renderIn(
      <HeroMetricCard
        label="사람 차례"
        value="22%"
        secondary="대기 3.2h / 경과 14.5h"
        meaning="사람을 기다린 시간의 몫"
        points={[0.1, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2]}
      />,
    );
    const hero = screen.getByTestId('hero-metric-card');
    expect(hero.querySelector('.atlas-metric')).not.toBeNull();
    expect(screen.getByTestId('hero-metric-value').textContent).toBe('22% 대기 3.2h / 경과 14.5h');
  });
});

describe('U14 Skeleton', () => {
  it('draws the place shape of a card, a row and a chart as a busy status (AC7.1.2)', () => {
    const bars = (['card', 'row', 'chart'] as const).map((shape) => {
      const { unmount } = render(<Skeleton shape={shape} busyLabel="불러오는 중" />);
      const box = screen.getByRole('status');
      expect(box.getAttribute('aria-busy')).toBe('true');
      const names = [...box.querySelectorAll('[data-testid="skeleton-bar"]')].map((b) =>
        b.getAttribute('aria-hidden'),
      );
      unmount();
      return names.length;
    });
    expect(bars).toEqual([3, 1, 1]);
  });

  // U37 (BR375.2): the skeleton no longer moves at all - the brightness animation and its
  // reduced-motion branch are gone - so "stops moving" holds for every motion setting.
  it('has the busy text for screen readers only and stops moving with reduced motion', () => {
    render(<Skeleton shape="row" busyLabel="불러오는 중" />);
    expect(screen.getByText('불러오는 중').className).toBe('atlas-visually-hidden');
    const rules = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(rules).not.toMatch(/\banimation\b|@keyframes|\btransition\b/);
  });

  it('keeps the card skeleton as tall as the number card, so nothing moves (NFR1.54)', () => {
    expect(rule('.atlas-skeleton--card')).toContain('height: 96px');
    expect(rule('.atlas-metric')).toContain('min-height: 96px');
  });
});

describe('U14 Avatar', () => {
  it('draws the initial in a neutral decorative circle beside the name (AC7.4.1)', () => {
    renderIn(<Avatar name="kim minji" unresolved={false} />);
    const avatar = screen.getByTestId('avatar');
    const circle = within(avatar).getByTestId('avatar-circle');
    expect(circle.getAttribute('aria-hidden')).toBe('true');
    expect(circle.getAttribute('data-initial')).toBe('K');
    expect(circle.getAttribute('style')).toContain('var(--atlas-t-neutral)');
    expect(avatar.textContent).toBe('kim minji');
  });

  it('is a dashed "?" with "미확인 <name>" when unresolved, "미확인" without a name', () => {
    const { unmount } = renderIn(<Avatar name="c21ec8c54d10" unresolved />);
    expect(screen.getByTestId('avatar').className).toContain('atlas-avatar--unresolved');
    expect(screen.getByTestId('avatar-circle').getAttribute('data-initial')).toBe('?');
    expect(screen.getByTestId('avatar').textContent).toBe('미확인 c21ec8c54d10');
    unmount();
    renderIn(<Avatar name="  " unresolved={false} />);
    expect(screen.getByTestId('avatar').textContent).toBe('미확인');
  });

  it('keeps markup in names as text, with the first syllable of a Korean name', () => {
    expect(initialOf('이수진')).toBe('이');
    expect(initialOf(null)).toBe('?');
    for (const name of MARKUP_VECTORS) {
      const { container, unmount } = renderIn(<Avatar name={name} unresolved={false} />);
      expect(container.querySelector('img, b')).toBeNull();
      expect(screen.getByTestId('avatar').textContent).toBe(name);
      unmount();
    }
    const { container } = render(
      <MetricCard label={MARKUP_VECTORS[1]!} value={MARKUP_VECTORS[0]!} />,
    );
    expect(container.querySelector('img, b')).toBeNull();
  });
});
