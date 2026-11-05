// U10 Sparkline (BR82.2, NFR3.3, AC2.1.4, AC2.1.5): null weeks are not drawn and break the
// line, the last point is hollow while the week runs, and the img name reads all 8 values with
// "기록 없음" for a null. Colours are var() references only.
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Sparkline } from '../../../src/web/app-shell/visual/index.ts';
import { MARKUP, nonVarStyles, renderIn, styleCount } from './render.tsx';

const FULL = [1, 2, 3, 4, 5, 6, 7, 8];

describe('Sparkline (BR82.2)', () => {
  it('draws one line through 8 points', () => {
    renderIn(<Sparkline points={FULL} currentWeekPartial={false} label="사람 차례" />);
    expect(screen.getAllByTestId('sparkline-line')).toHaveLength(1);
    expect(screen.getAllByTestId('sparkline-dot')).toHaveLength(8);
    expect(screen.getByTestId('sparkline-line').getAttribute('points')!.split(' ')).toHaveLength(8);
  });

  it('leaves out a null week and does not join the line over it', () => {
    renderIn(
      <Sparkline points={[1, 2, null, 4, 5, null, 7, 8]} currentWeekPartial label="사람 차례" />,
    );
    const lines = screen.getAllByTestId('sparkline-line');
    expect(lines.map((l) => l.getAttribute('points')!.split(' ').length)).toEqual([2, 2, 2]);
    expect(screen.getAllByTestId('sparkline-dot')).toHaveLength(6);
  });

  it('draws the last point hollow only while the current week runs', () => {
    const { unmount } = renderIn(<Sparkline points={FULL} currentWeekPartial label="x" />);
    const hollow = () =>
      screen.getAllByTestId('sparkline-dot').map((d) => d.getAttribute('data-hollow'));
    expect(hollow()).toEqual([...Array(7).fill('false'), 'true']);
    expect(screen.getAllByTestId('sparkline-dot').at(-1)!.getAttribute('fill')).toBe('none');
    unmount();
    renderIn(<Sparkline points={FULL} currentWeekPartial={false} label="x" />);
    expect(hollow()).toEqual(Array(8).fill('false'));
  });

  it('reads all 8 values in its img name, a null as "기록 없음" (NFR3.3)', () => {
    renderIn(
      <Sparkline
        points={[0.18, null, 0.2, 0.2, 0.25, 0.3, 0.1, 0.22]}
        currentWeekPartial
        label="사람 차례"
      />,
    );
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      '사람 차례: 7주 전 0.18, 6주 전 기록 없음, 5주 전 0.2, 4주 전 0.2, 3주 전 0.25, ' +
        '2주 전 0.3, 1주 전 0.1, 이번 주 진행 중 0.22',
    );
  });

  it('reads English names and draws nothing for 8 empty weeks', () => {
    renderIn(
      <Sparkline points={Array(8).fill(null)} currentWeekPartial={false} label="Cost" />,
      'en',
    );
    const name = screen.getByRole('img').getAttribute('aria-label')!;
    expect(name.startsWith('Cost: 7 weeks ago no record')).toBe(true);
    expect(name.endsWith('1 week ago no record, latest week no record')).toBe(true);
    expect(screen.queryAllByTestId('sparkline-line')).toEqual([]);
    expect(screen.queryAllByTestId('sparkline-dot')).toEqual([]);
  });

  it('keeps markup in the label as text and uses var() colours only (NFR2.3)', () => {
    const { container } = renderIn(<Sparkline points={FULL} currentWeekPartial label={MARKUP} />);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('img').getAttribute('aria-label')!.startsWith(MARKUP)).toBe(true);
    expect(styleCount(container)).toBeGreaterThan(8);
    expect(nonVarStyles(container)).toEqual([]);
  });
});
