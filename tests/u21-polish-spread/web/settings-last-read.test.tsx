// U21 last-read line in the [⚙ 설정] menu (BR132.1; NFR3.212, observability-design.md): the
// line moved out of the top bar into the [다시 읽기] item's secondaryText - same wording
// ('마지막 읽기 HH:MM'), same fallback ('아직 읽지 않음'). A menu item is in the DOM only while
// the menu is open, and Cloudscape items take no data-testid, so the OPEN menu's text is what
// is read. The bar itself no longer carries the line (one fewer flexible text at 900px).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { formatTime, resetU2State } from '../../../src/web/u2-ingestion/store.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { fakeHandlers, makeFake, type FakeU2 } from '../../u2-ingestion/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU2;
beforeEach(() => {
  resetU2State();
  fake = makeFake();
  const handlers = fakeHandlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const openSettings = async () =>
  userEvent.click(within(await screen.findByTestId('top-bar-settings')).getByRole('button'));

describe('U21 settings menu last read (BR132.1)', () => {
  it('shows the last read time below [다시 읽기] while the menu is open, and not in the bar', async () => {
    renderApp();
    const expected = formatTime('2026-11-01T03:04:00.000Z', 'ko');
    await openSettings();
    const item = await screen.findByTestId('top-bar-reload');
    await waitFor(() => expect(item.textContent).toContain(`마지막 읽기 ${expected}`));
    // The label itself is still the action; the time is the secondary line below it.
    expect(item.textContent).toContain('다시 읽기');
    // The bar carries the line no more (AC11.1.1: one fewer flexible text).
    expect(screen.queryByTestId('top-bar-last-read')).toBeNull();
    // Closed menu: the item (and so the line) leaves the DOM (Cloudscape reads the key code).
    fireEvent.keyDown(document.activeElement!, { key: 'Escape', keyCode: 27 });
    await waitFor(() => expect(screen.queryByTestId('top-bar-reload')).toBeNull());
  });

  it("shows the same fallback as before when nothing was read ('아직 읽지 않음')", async () => {
    fake.status = { ...fake.status, lastSuccessAt: null };
    renderApp();
    await openSettings();
    const item = await screen.findByTestId('top-bar-reload');
    await waitFor(() => expect(item.textContent).toContain('아직 읽지 않음'));
    expect(item.textContent).not.toContain('마지막 읽기');
  });
});
