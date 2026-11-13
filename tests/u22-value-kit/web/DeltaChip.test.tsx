// U22 DeltaChip (BR201.1-BR201.5; AC5.1.1-AC5.1.3, AC5.2.1; NFR2.221, NFR3.221, NFR3.222):
// the four states in one chip shape, colour by good/bad through the delta variables only, the
// symbol aria-hidden with the state words always in the accessible text, the note in a
// keyboard-operable popover with focus kept on the trigger, and markup rendered as text.
// U38 (BR386.3): the figures lose their sign ("12%", "2.3%p") and the chip is tinted (its tint
// behind its tint text colour, no border); the expected values moved, the assertions stayed.
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DeltaChip } from '../../../src/web/app-shell/visual/DeltaChip.tsx';
import { MARKUP, nonVarStyles, renderIn, styleCount } from '../../u10-visual-kit/web/render.tsx';

describe('DeltaChip (BR201.2, BR201.4)', () => {
  it('draws up as aria-hidden "▲" + "12%" + SR-only words + the period label', () => {
    const { container } = renderIn(
      <DeltaChip delta={{ state: 'up', pct: 12.4, goodDirection: 'up' }} periodLabel="전주" />,
    );
    const body = screen.getByTestId('delta-chip-body');
    expect(body.querySelector('[aria-hidden="true"]')!.textContent).toBe('▲');
    expect(screen.getByTestId('delta-chip-pct').textContent).toBe('12%');
    const state = screen.getByTestId('delta-chip-state');
    expect(state.textContent).toBe('증가');
    expect(state.className).toContain('atlas-visually-hidden');
    expect(screen.getByTestId('delta-chip-period').textContent).toBe('(전주)');
    expect(nonVarStyles(container)).toEqual([]);
    expect(styleCount(container)).toBe(2);
  });

  it('draws down as "▼ 52%" without a period label', () => {
    renderIn(<DeltaChip delta={{ state: 'down', pct: -52, goodDirection: 'up' }} />);
    const body = screen.getByTestId('delta-chip-body');
    expect(body.querySelector('[aria-hidden="true"]')!.textContent).toBe('▼');
    expect(screen.getByTestId('delta-chip-pct').textContent).toBe('52%');
    expect(screen.queryByTestId('delta-chip-period')).toBeNull();
  });

  it('draws none and new as "—" with visible words, in Korean and English (AC5.1.3)', () => {
    const { unmount } = renderIn(<DeltaChip delta={{ state: 'none' }} />);
    expect(screen.getByTestId('delta-chip-state').textContent).toBe('변화 없음');
    expect(screen.getByTestId('delta-chip-state').className).not.toContain('atlas-visually-hidden');
    expect(screen.queryByTestId('delta-chip-pct')).toBeNull();
    unmount();
    renderIn(<DeltaChip delta={{ state: 'new', pct: 100 }} />, 'en');
    expect(screen.getByTestId('delta-chip-state').textContent).toBe('New');
    expect(
      screen.getByTestId('delta-chip-body').querySelector('[aria-hidden="true"]')!.textContent,
    ).toBe('—');
    expect(screen.queryByTestId('delta-chip-pct')).toBeNull();
  });

  it('shows the visible state words when the percent is missing (NFR6.221)', () => {
    renderIn(<DeltaChip delta={{ state: 'up' }} />);
    expect(screen.queryByTestId('delta-chip-pct')).toBeNull();
    const state = screen.getByTestId('delta-chip-state');
    expect(state.textContent).toBe('증가');
    expect(state.className).not.toContain('atlas-visually-hidden');
  });

  it('colours by good/bad, not direction: same ▲, different meaning (AC5.2.1, BR201.3)', () => {
    const { unmount } = renderIn(
      <DeltaChip delta={{ state: 'up', pct: 12, goodDirection: 'down' }} />,
    );
    let body = screen.getByTestId('delta-chip-body');
    expect(body.getAttribute('data-meaning')).toBe('delta.bad');
    expect(body.getAttribute('style')).toBe(
      'color: var(--atlas-tint-text-delta-bad); background-color: var(--atlas-tint-delta-bad);',
    );
    unmount();
    const good = renderIn(<DeltaChip delta={{ state: 'up', pct: 12, goodDirection: 'up' }} />);
    body = screen.getByTestId('delta-chip-body');
    expect(body.getAttribute('data-meaning')).toBe('delta.good');
    expect(body.getAttribute('style')).toContain('var(--atlas-tint-text-delta-good)');
    good.unmount();
    renderIn(<DeltaChip delta={{ state: 'up', pct: 12 }} />);
    expect(screen.getByTestId('delta-chip-body').getAttribute('data-meaning')).toBe(
      'delta.neutral',
    );
  });

  it('puts a note behind the info icon and opens it with the keyboard (BR201.5, AC5.1.2)', async () => {
    const user = userEvent.setup();
    renderIn(<DeltaChip delta={{ state: 'up', pct: 12 }} noteText="일부 인텐트 비용 정보 없음" />);
    expect(screen.queryByTestId('delta-chip-note')).toBeNull();
    // Cloudscape puts data-testid on the <button> itself.
    const trigger = screen.getByTestId('delta-chip-note-trigger') as HTMLButtonElement;
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger.getAttribute('aria-label')).toBe('단서 보기');
    await user.tab();
    expect(document.activeElement).toBe(trigger);
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('delta-chip-note').textContent).toBe('일부 인텐트 비용 정보 없음');
    // Cloudscape's trigger key handler reads event.keyCode, which user-event does not set.
    fireEvent.keyDown(trigger, { key: 'Escape', keyCode: 27 });
    expect(screen.queryByTestId('delta-chip-note')).toBeNull();
    // Cloudscape's own focus handling keeps focus on the trigger (NFR3.222).
    expect(document.activeElement).toBe(trigger);
  });

  it('renders no icon without a note, and closes on an outside click', async () => {
    const user = userEvent.setup();
    const bare = renderIn(<DeltaChip delta={{ state: 'up', pct: 12 }} />);
    expect(screen.queryByTestId('delta-chip-note-trigger')).toBeNull();
    bare.unmount();
    renderIn(<DeltaChip delta={{ state: 'down', pct: -3 }} noteText="단서" />);
    const trigger = screen.getByTestId('delta-chip-note-trigger') as HTMLButtonElement;
    await user.click(trigger);
    expect(screen.getByTestId('delta-chip-note')).toBeTruthy();
    // Cloudscape's built-in dismissal (W2): a click outside the popover closes it. The
    // "click was inside" marker clears on the next animation frame, so wait one out first.
    await new Promise((resolve) => requestAnimationFrame(resolve));
    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId('delta-chip-note')).toBeNull();
  });

  it('renders markup in the note and the period label as text only (NFR2.221)', async () => {
    const user = userEvent.setup();
    const { container } = renderIn(
      <DeltaChip delta={{ state: 'none' }} periodLabel={MARKUP} noteText={MARKUP} />,
    );
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByTestId('delta-chip-period').textContent).toBe(`(${MARKUP})`);
    await user.click(screen.getByTestId('delta-chip-note-trigger'));
    expect(screen.getByTestId('delta-chip-note').textContent).toBe(MARKUP);
    expect(container.querySelector('img')).toBeNull();
  });

  // U25 (BR235.4, NFR8.251): the percentage-point figure in its message template, in this owner
  // folder (team.md owner rule).
  it('draws a percentage-point change as "2.3%p" in Korean, words SR-only (U25)', () => {
    renderIn(<DeltaChip delta={{ state: 'up', pct: 2.34, unit: 'pp', goodDirection: 'down' }} />);
    expect(screen.getByTestId('delta-chip-pct').textContent).toBe('2.3%p');
    expect(screen.getByTestId('delta-chip-state').className).toContain('atlas-visually-hidden');
    expect(screen.getByTestId('delta-chip-body').getAttribute('data-meaning')).toBe('delta.bad');
  });

  it('draws a percentage-point change as "1.0 pp" in English; a plain pct is unchanged (U25)', () => {
    const { unmount } = renderIn(
      <DeltaChip delta={{ state: 'down', pct: -1, unit: 'pp' }} periodLabel="prior week" />,
      'en',
    );
    expect(screen.getByTestId('delta-chip-pct').textContent).toBe('1.0 pp');
    expect(screen.getByTestId('delta-chip-period').textContent).toBe('(prior week)');
    unmount();
    renderIn(<DeltaChip delta={{ state: 'down', pct: -1, unit: 'pct' }} />, 'en');
    expect(screen.getByTestId('delta-chip-pct').textContent).toBe('1%');
  });

  it('reads the state words and the note label in English too (NFR8.221)', () => {
    renderIn(<DeltaChip delta={{ state: 'up', pct: 5 }} noteText="note" />, 'en');
    expect(screen.getByTestId('delta-chip-state').textContent).toBe('Up');
    expect(screen.getByTestId('delta-chip-note-trigger').getAttribute('aria-label')).toBe(
      'Show note',
    );
  });
});
