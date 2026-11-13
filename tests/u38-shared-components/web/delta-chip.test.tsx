// U38 delta chip big changes (BR386.3, BR386.4; AC6.2.4, AC6.2.5; NFR3.384, NFR3.385): a big
// change shows its words ("크게 늘어남"), and its signed exact value sits in the info-icon popover
// - the exact line first, then the note line; the period label stays last; the state words are
// always in the accessible name. The chip is tinted.
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DeltaChip } from '../../../src/web/app-shell/visual/DeltaChip.tsx';
import { renderIn } from '../../u10-visual-kit/web/render.tsx';

describe('DeltaChip big change (BR386.4)', () => {
  it('shows "▲ 크게 늘어남" with visible words and no figure, tinted', () => {
    renderIn(<DeltaChip delta={{ state: 'up', pct: 5285.2, goodDirection: 'down' }} />);
    expect(screen.queryByTestId('delta-chip-pct')).toBeNull();
    const state = screen.getByTestId('delta-chip-state');
    expect(state.textContent).toBe('크게 늘어남');
    expect(state.className).not.toContain('atlas-visually-hidden');
    expect(screen.getByTestId('delta-chip-body').getAttribute('style')).toBe(
      'color: var(--atlas-tint-text-delta-bad); background-color: var(--atlas-tint-delta-bad);',
    );
  });

  it('opens the exact value in the popover with Enter and closes it with Esc', async () => {
    const user = userEvent.setup();
    renderIn(<DeltaChip delta={{ state: 'down', pct: -1200 }} />);
    expect(screen.getByTestId('delta-chip-state').textContent).toBe('크게 줄어듦');
    const trigger = screen.getByTestId('delta-chip-note-trigger');
    await user.tab();
    expect(document.activeElement).toBe(trigger);
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('delta-chip-exact').textContent).toBe('정확한 값: -1200%');
    fireEvent.keyDown(trigger, { key: 'Escape', keyCode: 27 });
    expect(screen.queryByTestId('delta-chip-exact')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('puts the exact line before the note line in one popover', async () => {
    const user = userEvent.setup();
    renderIn(
      <DeltaChip
        delta={{ state: 'up', pct: 2685.3 }}
        noteText="일부 금액 모름"
        periodLabel="전주"
      />,
    );
    await user.click(screen.getByTestId('delta-chip-note-trigger'));
    const popover = screen.getByTestId('delta-chip-popover');
    expect([...popover.children].map((c) => c.textContent)).toEqual([
      '정확한 값: +2685%',
      '일부 금액 모름',
    ]);
    expect(screen.getAllByTestId('delta-chip-note-trigger')).toHaveLength(1);
  });

  it('keeps the period label last and the words in English', () => {
    renderIn(<DeltaChip delta={{ state: 'up', pct: 1000 }} periodLabel="prior week" />, 'en');
    const body = screen.getByTestId('delta-chip-body');
    expect(body.textContent).toBe('▲Sharply up(prior week)');
    expect(body.lastElementChild!.getAttribute('data-testid')).toBe('delta-chip-period');
  });

  it('keeps the state words in the accessible text of a normal chip, with no popover', () => {
    renderIn(<DeltaChip delta={{ state: 'up', pct: 999.4 }} />);
    expect(screen.getByTestId('delta-chip-pct').textContent).toBe('999%');
    expect(screen.getByTestId('delta-chip-state').textContent).toBe('증가');
    expect(screen.queryByTestId('delta-chip-note-trigger')).toBeNull();
  });
});
