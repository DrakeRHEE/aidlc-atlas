// U10 TraceGauge (BR82.3, NFR3.3, NFR6.1): a meter named by its title with min 0, max =
// denominator, now = numerator and a value text; denominator 0 gives the text only. Colours are
// var() references only and record text stays text (NFR2.3).
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TraceGauge } from '../../../src/web/app-shell/visual/index.ts';
import { MARKUP, nonVarStyles, renderIn, styleCount } from './render.tsx';

describe('TraceGauge (BR82.3)', () => {
  it('is a meter with its title as name and the min, max and current values', () => {
    renderIn(<TraceGauge title="상위 FR" numerator={6} denominator={7} caption="코드·시험 연결" />);
    const meter = screen.getByRole('meter', { name: '상위 FR' });
    expect(meter.getAttribute('aria-valuemin')).toBe('0');
    expect(meter.getAttribute('aria-valuemax')).toBe('7');
    expect(meter.getAttribute('aria-valuenow')).toBe('6');
    expect(meter.getAttribute('aria-valuetext')).toBe('7개 중 6개 코드·시험 연결');
    expect(screen.getByTestId('trace-gauge-value').textContent).toBe('6 / 7');
  });

  it('writes the value text in English', () => {
    renderIn(<TraceGauge title="NFR" numerator={1} denominator={5} caption="verdicts met" />, 'en');
    expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('1 of 5 verdicts met');
    expect(screen.getByTestId('trace-gauge-fill').getAttribute('stroke-dasharray')).toBe('20 100');
  });

  it('shows "판정 대상 없음" and no meter when the denominator is 0', () => {
    renderIn(<TraceGauge title="NFR" numerator={0} denominator={0} caption="시험 판정" />);
    expect(screen.queryByRole('meter')).toBeNull();
    expect(screen.getByTestId('trace-gauge-empty').textContent).toBe('판정 대상 없음');
    expect(screen.getByTestId('trace-gauge-title').textContent).toBe('NFR');
  });

  it('keeps the current value between 0 and the denominator for bad input (NFR6.1)', () => {
    const { unmount } = renderIn(
      <TraceGauge title="a" numerator={9} denominator={4} caption="c" />,
    );
    expect(screen.getByRole('meter').getAttribute('aria-valuenow')).toBe('4');
    unmount();
    renderIn(<TraceGauge title="b" numerator={Number.NaN} denominator={4} caption="c" />);
    expect(screen.getByRole('meter').getAttribute('aria-valuenow')).toBe('0');
  });

  it('shows a markup title as text and uses var() colours only (NFR2.3)', () => {
    const { container } = renderIn(
      <TraceGauge title={MARKUP} numerator={2} denominator={3} caption={MARKUP} />,
    );
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByTestId('trace-gauge-title').textContent).toBe(MARKUP);
    expect(screen.getByRole('meter', { name: MARKUP })).toBeTruthy();
    expect(styleCount(container)).toBe(2);
    expect(nonVarStyles(container)).toEqual([]);
  });
});
