// U19 role removal (FR14, BR122, AC14.1.x): the role select left the top bar, the stored
// atlas.role value is never read ('/' always opens the dashboard, every earlier role value and
// a hostile one included), a blocked browser storage changes nothing, the leftover value is
// neither deleted nor overwritten (rollback safety), and the menu is the same with or without
// a stored role. These replace the earlier role-behaviour tests; the surviving content (the
// stored value's effect on screens, the first screen, the menu) keeps the same assertions.
import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { navigate } from '../../../src/web/app-shell/router.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { here, makeU7Fake, u7Handlers } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const ROLE_STORAGE_KEY = 'atlas.role'; // planted by the test only - src/ never reads it

beforeEach(() => {
  window.localStorage.clear();
  const handlers = u7Handlers(makeU7Fake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});
afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

const menuCount = () => within(screen.getByTestId('shell-navigation')).getAllByRole('link').length;

describe('U7 role removal (U19, FR14)', () => {
  it("ignores every earlier stored role: '/' stays the dashboard and nothing redirects (AC14.1.2)", async () => {
    for (const stored of ['executive', 'team-lead', 'adoption', 'auditor', 'developer']) {
      window.localStorage.setItem(ROLE_STORAGE_KEY, stored);
      const replace = vi.spyOn(window.history, 'replaceState');
      const { unmount } = renderApp('/');

      await waitFor(() => expect(screen.getByTestId('dashboard-summary-line')).toBeTruthy());
      expect(here(), stored).toBe('/');
      expect(replace, stored).not.toHaveBeenCalled();
      replace.mockRestore();
      unmount();
    }
    // The leftover value is neither deleted nor overwritten (rollback safety).
    expect(window.localStorage.getItem(ROLE_STORAGE_KEY)).toBe('developer');
  });

  it('treats a hostile stored value as inert: no redirect, no error, value untouched', async () => {
    window.localStorage.setItem(ROLE_STORAGE_KEY, 'admin<script>');
    renderApp('/');
    await waitFor(() => expect(screen.getByTestId('dashboard-summary-line')).toBeTruthy());
    expect(here()).toBe('/');
    expect(screen.queryByTestId('shell-notices')).toBeNull();
    expect(window.localStorage.getItem(ROLE_STORAGE_KEY)).toBe('admin<script>');
  });

  it('shows no role box in the top bar while the guide button stays (AC14.1.1)', async () => {
    renderApp('/explore');
    await waitFor(() => expect(screen.getByTestId('u7-top-bar')).toBeTruthy());
    expect(screen.queryByTestId('u7-role-select')).toBeNull();
    expect(screen.getByTestId('u7-demo-start').textContent).toBe('▶ 시연 시작');
    // No role option list exists anywhere on the screen.
    expect(screen.queryByRole('option', { name: '감사' })).toBeNull();
    expect(screen.queryByText('역할 없음')).toBeNull();
  });

  it('works unchanged when the browser storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    renderApp('/');
    await waitFor(() => expect(screen.getByTestId('dashboard-summary-line')).toBeTruthy());
    expect(here()).toBe('/');
    expect(screen.queryByTestId('shell-notices')).toBeNull();
  });

  it('keeps an opening at another address where it is', async () => {
    window.localStorage.setItem(ROLE_STORAGE_KEY, 'adoption');
    renderApp('/cost');
    await waitFor(() => expect(here()).toBe('/cost'));
    expect(screen.queryByTestId('u7-role-select')).toBeNull();
    act(() => navigate('/'));
    await waitFor(() => expect(here()).toBe('/'));
  });

  it('shows the same menu items with and without a stored role (AC5.4.2 content moved)', async () => {
    renderApp('/explore');
    await waitFor(() => expect(menuCount()).toBeGreaterThan(5));
    const before = menuCount();
    for (const stored of ['auditor', 'adoption', 'developer']) {
      window.localStorage.setItem(ROLE_STORAGE_KEY, stored);
      act(() => navigate('/'));

      await waitFor(() => expect(here()).toBe('/'));
      expect(menuCount(), stored).toBe(before);
      act(() => navigate('/explore'));
    }
  });
});
