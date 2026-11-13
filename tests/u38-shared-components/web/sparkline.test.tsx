// U38 sparkline (BR386.2; AC6.2.2; NFR3.384; security-design.md S10a): two layers - the stretched
// line SVG with its viewBox, and a dot SVG without one (cx in %, cy in px) - every dot still drawn
// (counts unchanged), only the last point with a value marked data-last="true", the hollow dot kept,
// and the frame focusable (tabIndex 0, Tab reaches it) with its img name. Whether the hidden dots
// show on focus is measured in the browser (S10b, e2e): jsdom computes no external CSS.
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Sparkline } from '../../../src/web/app-shell/visual/index.ts';
import { renderIn } from '../../u10-visual-kit/web/render.tsx';

const FULL = [1, 2, 3, 4, 5, 6, 7, 8];
const lastFlags = () => screen.getAllByTestId('sparkline-dot').map((d) => d.dataset.last);

describe('Sparkline layers and dots (BR386.2)', () => {
  it('draws a stretched line layer and a dot layer without a viewBox', () => {
    renderIn(<Sparkline points={FULL} currentWeekPartial={false} label="사람 차례" />);
    const lines = screen.getByTestId('sparkline-lines');
    const dots = screen.getByTestId('sparkline-dots');
    expect([lines.getAttribute('viewBox'), lines.getAttribute('preserveAspectRatio')]).toEqual([
      '0 0 100 32',
      'none',
    ]);
    expect(dots.hasAttribute('viewBox')).toBe(false);
    const first = screen.getAllByTestId('sparkline-dot')[0]!;
    expect([first.getAttribute('cx'), first.getAttribute('cy')]).toEqual(['4%', '28px']);
  });

  it('keeps every dot (8) and marks only the last one data-last="true"', () => {
    renderIn(<Sparkline points={FULL} currentWeekPartial={false} label="x" />);
    expect(lastFlags()).toEqual([...Array(7).fill('false'), 'true']);
  });

  it('marks the last point WITH a value when the last weeks are empty', () => {
    renderIn(<Sparkline points={[1, 2, 3, 4, 5, 6, null, null]} currentWeekPartial label="x" />);
    expect(lastFlags()).toEqual([...Array(5).fill('false'), 'true']);
    // A last point that is not the current week is not hollow.
    expect(screen.getAllByTestId('sparkline-dot').at(-1)!.dataset.hollow).toBe('false');
  });

  it('keeps the hollow dot of a running week on the last point', () => {
    renderIn(<Sparkline points={FULL} currentWeekPartial label="x" />);
    const last = screen.getAllByTestId('sparkline-dot').at(-1)!;
    expect([last.dataset.hollow, last.dataset.last, last.getAttribute('fill')]).toEqual([
      'true',
      'true',
      'none',
    ]);
  });

  it('takes no focus when its caller hides it inside a named wrapper (focusable={false})', () => {
    renderIn(<Sparkline points={FULL} currentWeekPartial={false} label="x" focusable={false} />);
    expect(screen.getByTestId('sparkline').hasAttribute('tabindex')).toBe(false);
  });

  it('takes the keyboard focus with Tab, keeping its img name (S10a)', async () => {
    const user = userEvent.setup();
    renderIn(<Sparkline points={FULL} currentWeekPartial={false} label="사람 차례" />);
    const frame = screen.getByRole('img');
    expect(frame.tabIndex).toBe(0);
    await user.tab();
    expect(document.activeElement).toBe(frame);
    expect(frame.getAttribute('aria-label')!.startsWith('사람 차례: ')).toBe(true);
  });
});
