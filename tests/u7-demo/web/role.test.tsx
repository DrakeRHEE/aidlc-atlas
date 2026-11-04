// U7 role select (W32, BR57.1, BR57.2, NFR2.39): each role's first screen, an unknown stored
// value means no role, a blocked browser storage keeps the role in memory, opening the app at
// '/' replaces the address once (other addresses stay), and the menu is the same for every role.
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { navigate } from '../../../src/web/app-shell/router.ts';
import { ROLE_STORAGE_KEY } from '../../../src/web/u7-demo/role.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { here, makeU7Fake, u7Handlers } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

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

const roleBox = () => screen.getByTestId('u7-role-select');
const shownRole = () => within(roleBox()).getByRole('button').textContent ?? '';

async function choose(user: ReturnType<typeof userEvent.setup>, label: string) {
  await user.click(within(roleBox()).getByRole('button'));
  await user.click(await screen.findByRole('option', { name: label }));
}

const menuCount = () => within(screen.getByTestId('shell-navigation')).getAllByRole('link').length;

describe('U7 roles', () => {
  it('opens the first screen of each role and remembers the choice', async () => {
    const user = userEvent.setup();
    renderApp('/explore');
    for (const [label, home] of [
      ['감사', '/decisions'],
      ['확산 담당', '/plugins?tab=status'],
      ['팀 리더', '/intents?status=in-flight'],
      ['개발자', '/intents'],
      ['경영진', '/'],
    ] as const) {
      await choose(user, label);
      expect(here(), label).toBe(home);
      await waitFor(() => expect(shownRole()).toContain(label));
    }
    expect(window.localStorage.getItem(ROLE_STORAGE_KEY)).toBe('executive');
    act(() => navigate('/cost'));
    await choose(user, '역할 없음');
    expect(here()).toBe('/cost');
  });

  it('treats an unknown stored value as no role', async () => {
    window.localStorage.setItem(ROLE_STORAGE_KEY, 'admin<script>');
    renderApp('/');
    await waitFor(() => expect(shownRole()).toContain('역할 없음'));
    expect(here()).toBe('/');
  });

  it('keeps the role in memory for this tab when browser storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const user = userEvent.setup();
    renderApp('/explore');
    await choose(user, '감사');
    expect(here()).toBe('/decisions');
    act(() => navigate('/explore'));
    await waitFor(() => expect(shownRole()).toContain('감사'));
  });

  it("replaces '/' with the stored role's first screen once per page load", async () => {
    window.localStorage.setItem(ROLE_STORAGE_KEY, 'auditor');
    const replace = vi.spyOn(window.history, 'replaceState');
    const push = vi.spyOn(window.history, 'pushState');
    renderApp('/');
    push.mockClear();
    await waitFor(() => expect(here()).toBe('/decisions'));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
    // Going back to '/' in the same page load stays there.
    act(() => navigate('/'));
    await new Promise((r) => setTimeout(r, 20));
    expect(here()).toBe('/');
  });

  it('does not move when the app is opened at another address', async () => {
    window.localStorage.setItem(ROLE_STORAGE_KEY, 'adoption');
    renderApp('/cost');
    await waitFor(() => expect(shownRole()).toContain('확산 담당'));
    expect(here()).toBe('/cost');
  });

  it('shows the same menu items for every role (AC5.4.2)', async () => {
    const user = userEvent.setup();
    renderApp('/explore');
    const before = menuCount();
    expect(before).toBeGreaterThan(5);
    for (const label of ['감사', '확산 담당', '개발자']) {
      await choose(user, label);
      expect(menuCount(), label).toBe(before);
    }
  });
});
