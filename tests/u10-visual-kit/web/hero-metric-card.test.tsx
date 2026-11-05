// U10 HeroMetricCard (interaction-spec.md HeroMetricCard, C25): the seven states default,
// partial-gap, loading, empty, no-cost, zero-cost and error; a region named by the label; text
// stays text (NFR2.3) and colours are var() references only.
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  HeroMetricCard,
  type HeroMetricCardProps,
} from '../../../src/web/app-shell/visual/index.ts';
import { MARKUP, nonVarStyles, renderIn } from './render.tsx';

const BASE: HeroMetricCardProps = {
  label: '사람 차례',
  value: '22%',
  secondary: '대기 3.2h / 경과 14.5h',
  meaning: '사람을 기다린 시간의 몫',
  points: [0.18, 0.2, 0.2, 0.21, 0.25, 0.3, 0.1, 0.22],
};

const card = () => screen.getByTestId('hero-metric-card');

describe('HeroMetricCard states', () => {
  it('default: a region named by the label with the number, secondary text and 8 points', () => {
    renderIn(<HeroMetricCard {...BASE} />);
    const region = screen.getByRole('region', { name: '사람 차례' });
    expect(region.getAttribute('data-state')).toBe('default');
    expect(within(region).getByTestId('hero-metric-value').textContent).toBe(
      '22% 대기 3.2h / 경과 14.5h',
    );
    expect(within(region).getAllByTestId('sparkline-dot')).toHaveLength(8);
    expect(within(region).getAllByTestId('sparkline-dot').at(-1)!.getAttribute('data-hollow')).toBe(
      'true',
    );
    expect(within(region).getByTestId('hero-metric-meaning').textContent).toBe(
      '사람을 기다린 시간의 몫',
    );
  });

  it('partial-gap: empty weeks have no point and break the line', () => {
    renderIn(<HeroMetricCard {...BASE} points={[0.1, null, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2]} />);
    expect(card().getAttribute('data-state')).toBe('partial-gap');
    expect(screen.getAllByTestId('sparkline-dot')).toHaveLength(7);
    expect(screen.getAllByTestId('sparkline-line')).toHaveLength(1);
  });

  it('loading: a busy region with the default skeleton instead of the number', () => {
    renderIn(<HeroMetricCard {...BASE} status="loading" />);
    expect(card().getAttribute('aria-busy')).toBe('true');
    expect(screen.getByTestId('skeleton').textContent).toContain('불러오는 중');
    expect(screen.queryByTestId('hero-metric-value')).toBeNull();
  });

  it('empty: "—" with the reason and no sparkline when all 8 weeks are empty', () => {
    renderIn(
      <HeroMetricCard
        {...BASE}
        value={null}
        secondary="사람 결정 기록 없음"
        points={Array(8).fill(null)}
      />,
    );
    expect(card().getAttribute('data-state')).toBe('empty');
    expect(screen.getByTestId('hero-metric-value').textContent).toBe('— 사람 결정 기록 없음');
    expect(screen.queryByTestId('sparkline')).toBeNull();
  });

  it('no-cost: "비용 정보 없음" with the cost text and no sparkline', () => {
    renderIn(
      <HeroMetricCard {...BASE} label="비용" status="no-cost" secondary="비용 기록이 없습니다" />,
    );
    expect(screen.getByTestId('hero-metric-value').textContent).toBe(
      '비용 정보 없음 비용 기록이 없습니다',
    );
    expect(screen.queryByTestId('sparkline')).toBeNull();
  });

  it('zero-cost: "$0.00" with a flat line', () => {
    renderIn(<HeroMetricCard {...BASE} label="비용" value="$0.00" points={Array(8).fill(0)} />);
    expect(card().getAttribute('data-state')).toBe('zero-cost');
    const ys = screen.getAllByTestId('sparkline-dot').map((d) => d.getAttribute('cy'));
    expect(new Set(ys).size).toBe(1);
    expect(screen.getByTestId('hero-metric-value').textContent).toContain('$0.00');
  });

  it('error: only "불러오지 못함"; markup in the label stays text; var() colours only', () => {
    const { unmount } = renderIn(<HeroMetricCard {...BASE} status="error" />);
    expect(screen.getByRole('region', { name: '사람 차례' }).getAttribute('data-state')).toBe(
      'error',
    );
    expect(screen.getByTestId('hero-metric-error').textContent).toBe('불러오지 못함');
    expect(screen.queryByTestId('sparkline')).toBeNull();
    expect(screen.queryByTestId('hero-metric-meaning')).toBeNull();
    unmount();
    const marked = renderIn(<HeroMetricCard {...BASE} label={MARKUP} secondary={MARKUP} />);
    expect(marked.container.querySelector('img')).toBeNull();
    expect(screen.getByRole('region', { name: MARKUP })).toBeTruthy();
    expect(nonVarStyles(marked.container)).toEqual([]);
  });
});
