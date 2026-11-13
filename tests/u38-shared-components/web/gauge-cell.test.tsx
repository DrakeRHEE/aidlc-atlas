// U38 GaugeCell (BR384.5; AC6.4.3; NFR3.385; security-design.md S8): the bar and "n/m · p%" in one
// element, a named meter with its values; no denominator is the empty mark and no meter at all.
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GaugeCell } from '../../../src/web/app-shell/visual/index.ts';
import { nonVarStyles, renderIn } from '../../u10-visual-kit/web/render.tsx';

describe('GaugeCell (BR384.5)', () => {
  it('draws the bar and "26/27 · 96%" on one line in one element', () => {
    renderIn(<GaugeCell numerator={26} denominator={27} label="NFR Met 결제" />);
    const cell = screen.getByTestId('gauge-cell');
    expect(cell.className).toBe('atlas-gauge-cell');
    expect(screen.getByTestId('gauge-cell-text').textContent).toBe('26/27 · 96%');
    expect(screen.getByTestId('gauge-cell-fill').style.inlineSize).toBe('96%');
  });

  it('is a meter named by its label with the ProgressBar values (S8)', () => {
    renderIn(<GaugeCell numerator={3} denominator={4} label="NFR Met 주문" />);
    const meter = screen.getByRole('meter', { name: 'NFR Met 주문' });
    expect(
      ['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext'].map((a) =>
        meter.getAttribute(a),
      ),
    ).toEqual(['75', '0', '100', '3/4 · 75%']);
  });

  it('draws the empty mark without a bar or a meter when the denominator is 0', () => {
    renderIn(<GaugeCell numerator={0} denominator={0} label="NFR Met 빈" />);
    expect(screen.queryByRole('meter')).toBeNull();
    expect(screen.getByTestId('empty-cell').textContent).toBe('—값 없음');
  });

  it('never draws a meter without a name, and keeps only the width out of var() styles', () => {
    const { container } = renderIn(
      <>
        <GaugeCell numerator={1} denominator={2} label="NFR Met a" />
        <GaugeCell numerator={2} denominator={2} label="NFR Met b" />
      </>,
    );
    const unnamed = screen
      .getAllByRole('meter')
      .filter((m) => !(m.getAttribute('aria-label') ?? '').trim());
    expect(unnamed).toEqual([]);
    // The fill width is the one computed style (a percent, not a colour).
    expect(nonVarStyles(container)).toEqual(['inline-size: 50%', 'inline-size: 100%']);
  });
});
