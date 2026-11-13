// U38 hero card (BR386.1; AC6.2.1, AC6.2.3; NFR3.385): label -> number + chip -> one secondary
// line -> sparkline, inside the fixed hero frame (.atlas-metric--hero) in every state, at most two
// lines of text outside the number, and the meaning read through aria-describedby instead of being
// drawn. The heights themselves are measured in the browser (e2e).
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  HeroMetricCard,
  type HeroMetricCardProps,
} from '../../../src/web/app-shell/visual/index.ts';
import { renderIn } from '../../u10-visual-kit/web/render.tsx';

const BASE: HeroMetricCardProps = {
  label: '사람 차례',
  value: '22%',
  secondary: '대기 3.2h / 경과 14.5h',
  valueAside: <span data-testid="aside-chip">▲ 12%</span>,
  meaning: '사람을 기다린 시간의 몫',
  points: [0.18, 0.2, 0.2, 0.21, 0.25, 0.3, 0.1, 0.22],
};

const frame = () => screen.getByTestId('hero-metric-card').querySelector('.atlas-metric')!;

describe('HeroMetricCard order and frame (BR386.1)', () => {
  it('draws label, number + chip, secondary, then the sparkline (AC6.2.1)', () => {
    renderIn(<HeroMetricCard {...BASE} />);
    const parts = [
      screen.getByText('사람 차례'),
      screen.getByText('22%'),
      screen.getByTestId('aside-chip'),
      screen.getByText('대기 3.2h / 경과 14.5h'),
      screen.getByTestId('sparkline'),
    ];
    for (let i = 1; i < parts.length; i += 1) {
      expect(
        parts[i - 1]!.compareDocumentPosition(parts[i]!) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
    expect(frame().className).toBe('atlas-metric atlas-metric--hero');
  });

  it('has at most two text lines outside the number: the label and one secondary line', () => {
    renderIn(<HeroMetricCard {...BASE} />);
    const body = screen.getByTestId('hero-metric-value');
    expect(body.querySelectorAll('.atlas-metric__one-line')).toHaveLength(1);
    // The label is the frame's first line; the meaning is not drawn (screen-reader text only).
    expect(frame().firstElementChild!.textContent).toBe('사람 차례');
    expect(screen.getByTestId('hero-metric-meaning').className).toBe('atlas-visually-hidden');
  });

  it('names the meaning through aria-describedby (NFR3.385)', () => {
    renderIn(<HeroMetricCard {...BASE} />);
    const region = screen.getByRole('region', { name: '사람 차례' });
    const id = region.getAttribute('aria-describedby')!;
    expect(document.getElementById(id)!.textContent).toBe('사람을 기다린 시간의 몫');
    expect(within(region).getByTestId('hero-metric-meaning').id).toBe(id);
  });

  it('keeps the same fixed frame without a sparkline (empty, no-cost) and while loading', () => {
    const states: Partial<HeroMetricCardProps>[] = [
      { value: null, points: Array(8).fill(null) },
      { status: 'no-cost' },
      { status: 'loading' },
      { status: 'error' },
    ];
    const frames = states.map((extra) => {
      const { unmount } = renderIn(<HeroMetricCard {...BASE} {...extra} />);
      const className = frame().className;
      const sparkline = screen.queryByTestId('sparkline');
      unmount();
      return [className, sparkline];
    });
    expect(frames).toEqual(Array(4).fill(['atlas-metric atlas-metric--hero', null]));
  });

  it('describes nothing in the error state, where no meaning is drawn', () => {
    renderIn(<HeroMetricCard {...BASE} status="error" />);
    expect(screen.getByRole('region', { name: '사람 차례' }).hasAttribute('aria-describedby')).toBe(
      false,
    );
  });
});
