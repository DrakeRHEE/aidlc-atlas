// U39 top bar, shell and U2 parts (BR391.1-BR391.4, A-5; AC9.1.3): below 1024 px the switch and
// the unreadable text leave the bar, the data mode text is one word, switching / failed stay;
// the narrow [설정] menu starts with the "데이터" group (one checked item that saves like the
// switch) and lists "읽지 못한 기록 N개" (to the settings screen) before [다시 읽기]; [설정] is
// named with the count and carries an aria-hidden badge; the wide bar is unchanged except while
// a switch failure shows, when the count moves onto [설정] as well; the result texts keep the
// whole text in the DOM. Over the U2 fake with a controllable narrow query.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { resetU2State } from '../../../src/web/u2-ingestion/store.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { fakeHandlers, makeFake, type FakeU2 } from '../../u2-ingestion/web/helpers.ts';
import { fakeTopBarWidth, type NarrowControl } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU2;
let width: NarrowControl;
function install(narrow: boolean, change: (f: FakeU2) => void = () => undefined) {
  fake = makeFake();
  change(fake);
  const handlers = fakeHandlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
  width = fakeTopBarWidth(narrow);
}
beforeEach(() => resetU2State());
afterEach(() => width.restore());

const unreadable = (n: number) => (f: FakeU2) => {
  f.status = { ...f.status, unreadableLines: n };
};
/** A saved real mode whose read failed: the snapshot stays sample (switchStateOf: failed). */
const switchFailed = (f: FakeU2) => {
  f.status = {
    ...f.status,
    state: 'failed',
    settingsDataMode: 'real',
    lastFailureAt: '2026-11-01T03:05:00.000Z',
  };
};

const settings = async () =>
  within(await screen.findByTestId('top-bar-settings')).getByRole('button');
const menuIds = () =>
  [...document.querySelectorAll('[data-testid="top-bar-settings"] li[data-testid]')].map((li) =>
    li.getAttribute('data-testid'),
  );

describe('U39 narrow top bar (BR391.1, BR391.2)', () => {
  it('drops the switch and the unreadable text, and shortens the data mode text', async () => {
    install(true, unreadable(12));
    renderApp();
    await screen.findByTestId('u2-top-bar');
    await waitFor(() => expect(screen.getByTestId('top-bar-data-mode').textContent).toBe('샘플'));
    expect(screen.queryByTestId('top-bar-mode-switch')).toBeNull();
    expect(screen.queryByTestId('top-bar-unreadable')).toBeNull();
  });

  it('keeps the switch failure and [다시 시도] in the bar', async () => {
    install(true, switchFailed);
    renderApp();
    expect(await screen.findByTestId('top-bar-switch-failed')).toBeTruthy();
    expect(screen.getByTestId('top-bar-switch-retry').textContent).toBe('다시 시도');
  });

  it('follows a width change across 1024 px while mounted', async () => {
    install(false);
    renderApp();
    expect(await screen.findByTestId('top-bar-mode-switch')).toBeTruthy();
    width.set(true);
    await waitFor(() => expect(screen.queryByTestId('top-bar-mode-switch')).toBeNull());
    expect(screen.getByTestId('top-bar-data-mode').textContent).toBe('샘플');
  });
});

describe('U39 narrow settings menu (BR391.3)', () => {
  it('starts with the data group and puts the unreadable item before [다시 읽기]', async () => {
    const user = userEvent.setup();
    install(true, unreadable(12));
    renderApp();
    await user.click(await settings());
    expect(menuIds()).toEqual([
      'top-bar-real-data',
      'top-bar-lang-ko',
      'top-bar-lang-en',
      'top-bar-theme',
      'top-bar-unreadable-item',
      'top-bar-reload',
    ]);
    const real = within(screen.getByTestId('top-bar-real-data')).getByRole('menuitemcheckbox');
    expect(real.textContent).toContain('실제 데이터');
    expect(real.getAttribute('aria-checked')).toBe('false');
    expect(screen.getByTestId('top-bar-unreadable-item').textContent).toContain(
      '읽지 못한 기록 12개',
    );
  });

  it('saves the real mode from the checked item like the switch did', async () => {
    const user = userEvent.setup();
    install(true);
    renderApp();
    await user.click(await settings());
    await user.click(screen.getByTestId('top-bar-real-data'));
    await waitFor(() => expect(fake.sent.map((s) => s.body)).toEqual([{ dataMode: 'real' }]));
  });

  it('opens the settings screen from the unreadable item', async () => {
    const user = userEvent.setup();
    install(true, unreadable(3));
    renderApp();
    await user.click(await settings());
    const link = within(screen.getByTestId('top-bar-unreadable-item')).getByRole('menuitem');
    expect(link.getAttribute('href')).toBe('/settings');
    await user.click(link);
    await waitFor(() => expect(window.location.pathname).toBe('/settings'));
  });

  it('names [설정] with the count and hides the badge number from screen readers (A-5)', async () => {
    install(true, unreadable(12));
    renderApp();
    await settings();
    // The name comes from hidden text (no aria-label: axe label-content-name-mismatch).
    expect(
      await within(screen.getByTestId('top-bar-settings')).findByRole('button', {
        // Review Minor 2: the name starts with the drawn "설정" and "12".
        name: '설정 12, 읽지 못한 기록 12개',
      }),
    ).toBeTruthy();
    const badge = screen.getByTestId('top-bar-settings-badge');
    expect(badge.textContent).toBe('12');
    expect(badge.getAttribute('aria-hidden')).toBe('true');
  });

  it('has no badge, no unreadable item and the plain name without unreadable records', async () => {
    const user = userEvent.setup();
    install(true);
    renderApp();
    const button = await settings();
    expect(
      within(screen.getByTestId('top-bar-settings')).getByRole('button', { name: '설정' }),
    ).toBe(button);
    expect(screen.queryByTestId('top-bar-settings-badge')).toBeNull();
    await user.click(button);
    expect(menuIds()).not.toContain('top-bar-unreadable-item');
  });
});

describe('U39 wide top bar (BR391.4)', () => {
  // Review Minor 1: with the count on [설정], the wide menu also lists the unreadable item (the
  // way to the settings screen); the data group stays narrow-only.
  it('moves the count onto [설정] while a switch failure shows, with the unreadable item in the menu', async () => {
    const user = userEvent.setup();
    install(false, (f) => {
      switchFailed(f);
      unreadable(12)(f);
    });
    renderApp();
    await screen.findByTestId('top-bar-switch-failed');
    expect(screen.queryByTestId('top-bar-unreadable')).toBeNull();
    expect(screen.getByTestId('top-bar-settings-badge').textContent).toBe('12');
    expect(screen.getByTestId('top-bar-mode-switch')).toBeTruthy();
    await user.click(await settings());
    expect(menuIds()).toEqual([
      'top-bar-lang-ko',
      'top-bar-lang-en',
      'top-bar-theme',
      'top-bar-unreadable-item',
      'top-bar-reload',
    ]);
    const link = within(screen.getByTestId('top-bar-unreadable-item')).getByRole('menuitem');
    expect(link.getAttribute('href')).toBe('/settings');
  });

  it('keeps the wide menu without the unreadable item while the text is in the bar', async () => {
    const user = userEvent.setup();
    install(false, unreadable(12));
    renderApp();
    await screen.findByTestId('top-bar-unreadable');
    await user.click(await settings());
    expect(menuIds()).not.toContain('top-bar-unreadable-item');
    expect(menuIds()).not.toContain('top-bar-real-data');
  });

  it('keeps the whole unreadable text in the DOM of its shrinking text (A-5)', async () => {
    install(false, unreadable(12));
    renderApp();
    const text = await screen.findByTestId('top-bar-unreadable');
    expect(text.textContent).toBe('읽지 못한 기록 12개');
    expect(text.className).toContain('u2-top__text');
    expect(screen.queryByTestId('top-bar-settings-badge')).toBeNull();
  });
});
