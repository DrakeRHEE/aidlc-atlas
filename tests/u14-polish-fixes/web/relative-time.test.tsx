// U14 RelativeTime (BR101.2, AC8.2.2, NFR3.51 - WCAG 1.4.13): the relative text in Korean and
// English from the shared now, the absolute time in a tooltip on focus and hover (it stays while
// the pointer is on the tooltip, closes on Esc with the focus left on the cell, and when the
// focus leaves), no focus stop inside a control, "방금" for a later instant and "—" for none.
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import {
  formatDateTime,
  RelativeTime,
  TOOLTIP_CLOSE_DELAY_MS,
} from '../../../src/web/app-shell/visual/index.ts';
import { clampTooltipLeft } from '../../../src/web/app-shell/visual/RelativeTime.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { NOW, progressFake, renderInShell, u14Handlers } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

beforeEach(() => {
  const handlers = u14Handlers(makeFake(), progressFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const THREE_HOURS_AGO = new Date(NOW - 3 * 3_600_000).toISOString();
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const time = () => screen.getByTestId('rt');
const tooltip = () => screen.queryByTestId('relative-time-tooltip');
const pause = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

describe('U14 RelativeTime', () => {
  it('writes the relative time in Korean and English (AC8.2.2)', () => {
    const { unmount } = renderInShell(<RelativeTime instant={THREE_HOURS_AGO} testid="rt" />);
    expect(time().firstChild?.textContent).toBe('3시간 전');
    unmount();
    renderInShell(<RelativeTime instant={THREE_HOURS_AGO} testid="rt" />, { lang: 'en' });
    expect(time().firstChild?.textContent).toBe('3 hours ago');
  });

  it('shows the absolute time in the app language on focus and on hover', () => {
    renderInShell(<RelativeTime instant={THREE_HOURS_AGO} testid="rt" />);
    const absolute = formatDateTime(THREE_HOURS_AGO, 'ko', zone);
    expect(time().getAttribute('tabindex')).toBe('0');
    fireEvent.focus(time());
    expect(tooltip()?.textContent).toBe(absolute);
    expect(time().getAttribute('aria-describedby')).toBe(tooltip()?.id);
    fireEvent.blur(time());
    fireEvent.mouseEnter(time());
    expect(tooltip()?.textContent).toBe(absolute);
  });

  it('keeps the tooltip while the pointer moves onto it, closes after it leaves both', async () => {
    renderInShell(<RelativeTime instant={THREE_HOURS_AGO} testid="rt" />);
    fireEvent.mouseEnter(time());
    fireEvent.mouseLeave(time());
    fireEvent.mouseEnter(tooltip()!);
    await pause(TOOLTIP_CLOSE_DELAY_MS + 50);
    expect(tooltip()).not.toBeNull();
    fireEvent.mouseLeave(tooltip()!);
    await waitFor(() => expect(tooltip()).toBeNull());
  });

  it('closes on Esc and leaves the focus on the cell', () => {
    renderInShell(<RelativeTime instant={THREE_HOURS_AGO} testid="rt" />);
    act(() => time().focus());
    expect(tooltip()).not.toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(tooltip()).toBeNull();
    expect(document.activeElement).toBe(time());
  });

  it('closes when the focus moves away', () => {
    renderInShell(
      <>
        <RelativeTime instant={THREE_HOURS_AGO} testid="rt" />
        <button type="button">next</button>
      </>,
    );
    act(() => time().focus());
    expect(tooltip()).not.toBeNull();
    act(() => screen.getByRole('button', { name: 'next' }).focus());
    expect(tooltip()).toBeNull();
  });

  it('takes no focus inside a control and keeps the absolute time as screen reader text', () => {
    renderInShell(
      <button type="button">
        <RelativeTime instant={THREE_HOURS_AGO} focusable={false} testid="rt" />
      </button>,
    );
    expect(time().hasAttribute('tabindex')).toBe(false);
    expect(time().textContent).toBe(`3시간 전 (${formatDateTime(THREE_HOURS_AGO, 'ko', zone)})`);
    fireEvent.mouseEnter(time());
    expect(tooltip()).toBeNull();
  });

  it('writes "방금" for a later instant (clock difference) and "—" for none', () => {
    const { unmount } = renderInShell(
      <RelativeTime instant={new Date(NOW + 3_600_000).toISOString()} testid="rt" />,
    );
    expect(time().firstChild?.textContent).toBe('방금');
    unmount();
    renderInShell(<RelativeTime instant={null} testid="rt" />);
    expect(time().textContent).toBe('—');
  });

  it('closes on scroll and on window resize (a fixed box would drift from its cell)', () => {
    renderInShell(<RelativeTime instant={THREE_HOURS_AGO} testid="rt" />);
    fireEvent.mouseEnter(time());
    expect(tooltip()).not.toBeNull();
    fireEvent.scroll(window);
    expect(tooltip()).toBeNull();
    fireEvent.mouseEnter(time());
    expect(tooltip()).not.toBeNull();
    fireEvent(window, new Event('resize'));
    expect(tooltip()).toBeNull();
  });

  it('keeps the tooltip inside the window near the right edge', () => {
    expect(clampTooltipLeft(100, 200, 1000)).toBe(100);
    expect(clampTooltipLeft(900, 200, 1000)).toBe(792);
    expect(clampTooltipLeft(-5, 200, 1000)).toBe(8);
  });
});
