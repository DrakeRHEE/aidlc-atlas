// U14 app shell (BR99.1, BR99.2, BR99.4, AC7.3.3, NFR7.52, NFR1.53): the app name appears
// once and opens the dashboard, the top-bar slots follow topBarOrder (registration order
// without it), the menu items and active mark are unchanged, one minute timer survives route
// changes, and a route change drops the detail name from the document title.
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import { NOW_TICK_MS } from '../../../src/web/app-shell/now.tsx';
import { loadRegistrations, type UnitRegistration } from '../../../src/web/app-shell/registry.ts';
import { navigate } from '../../../src/web/app-shell/router.ts';
import { ShellLayout } from '../../../src/web/app-shell/ShellLayout.tsx';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake, project, type FakeU3 } from '../../u3-hierarchy-people/web/helpers.ts';
import { progressFake, u14Handlers } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU3;
beforeEach(() => {
  fake = makeFake();
  const handlers = u14Handlers(fake, progressFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const slotOrder = (): string[] =>
  [...screen.getByTestId('top-bar-slots').children].map(
    (el) =>
      el.getAttribute('data-testid') ??
      el.querySelector('[data-testid]')?.getAttribute('data-testid') ??
      el.className,
  );

/** A unit with one top-bar slot and nothing else (for the order tests). */
function slotUnit(name: string, topBarOrder?: number): UnitRegistration {
  return {
    unit: `u9${name}-slot`,
    routes: [],
    menu: [],
    messages: { ko: {}, en: {} },
    topBar: () => <span data-testid={`slot-${name}`}>{name}</span>,
    ...(topBarOrder !== undefined ? { topBarOrder } : {}),
  };
}

const page: UnitRegistration = {
  unit: 'u90-page',
  routes: [{ path: '/', component: () => <ShellLayout>page</ShellLayout> }],
  menu: [],
  messages: { ko: {}, en: {} },
};

describe('U14 app shell', () => {
  it('shows the app name once, in the top bar, and it opens the dashboard (AC7.3.3)', async () => {
    const user = userEvent.setup();
    renderApp('/explore');
    await screen.findByTestId('shell-navigation');
    expect(screen.getAllByText('AIDLC Atlas')).toHaveLength(1);
    const name = screen.getByTestId('top-bar-app-name');
    expect(name.tagName).toBe('A');
    await user.click(name);
    await waitFor(() => expect(window.location.pathname).toBe('/'));
  });

  it('orders the top bar: search, data mode, U2 settings, then the demo controls', async () => {
    renderApp('/explore');
    await screen.findByTestId('u2-top-bar');
    const order = slotOrder();
    const at = (id: string) => order.findIndex((o) => o.includes(id));
    expect(at('top-bar-data-mode')).toBeGreaterThan(-1);
    expect(order.indexOf('u2-top-bar')).toBe(at('top-bar-data-mode') + 1);
    expect(order.indexOf('u7-top-bar')).toBe(order.length - 1);
    // The search (U3, order 10) is the first slot.
    expect(at('top-bar-data-mode')).toBe(1);
  });

  it('keeps registration order for slots without topBarOrder (default 50, NFR7.52)', async () => {
    window.history.pushState(null, '', '/');
    // U39 (BR391.6): a unit's topBarItems join the same sorted list - an item at 5 after the
    // earlier slot at 5 (registration order), an item at 15 after the data mode text (15).
    const items: UnitRegistration = {
      unit: 'u91e-items',
      routes: [],
      menu: [],
      messages: { ko: {}, en: {} },
      topBarItems: [
        { id: 'late', component: () => <span data-testid="item-late">late</span>, order: 15 },
        { id: 'early', component: () => <span data-testid="item-early">early</span>, order: 5 },
      ],
    };
    render(
      <App
        registrations={[
          page,
          slotUnit('1b'),
          slotUnit('1a'),
          slotUnit('1c', 5),
          slotUnit('1d', 50),
          items,
        ]}
        now={0}
      />,
    );
    await screen.findByTestId('slot-1b');
    expect(slotOrder()).toEqual([
      'slot-1c',
      'item-early',
      'top-bar-data-mode',
      'item-late',
      'slot-1b',
      'slot-1a',
      'slot-1d',
    ]);
  });

  it('keeps the menu items, their order and the active mark (BR99.4)', async () => {
    renderApp('/intents');
    const nav = await screen.findByTestId('shell-navigation');
    const links = within(nav).getAllByRole('link');
    const menu = loadRegistrations()
      .flatMap((r) => r.menu)
      .map((m, i) => ({ m, i }))
      .sort((a, b) => (a.m.order ?? 50) - (b.m.order ?? 50) || a.i - b.i);
    expect(links.map((a) => a.getAttribute('href'))).toEqual(menu.map(({ m }) => m.href));
    expect(within(nav).getByRole('link', { current: 'page' }).getAttribute('href')).toBe(
      '/intents',
    );
  });

  it('runs one minute timer for the whole app across route changes (NFR1.53)', async () => {
    const spy = vi.spyOn(globalThis, 'setInterval');
    renderApp('/explore');
    await screen.findByTestId('shell-navigation');
    act(() => navigate('/intents'));
    await screen.findByTestId('u3-intent-list');
    act(() => navigate('/people'));
    await screen.findByTestId('people-table');
    expect(spy.mock.calls.filter(([, ms]) => ms === NOW_TICK_MS)).toHaveLength(1);
  });

  it('drops the detail name from the title when the route changes (NFR6.52)', async () => {
    const key = 'github.com/demo-platform/orders';
    fake.projects[key] = project({ projectKey: key, name: 'orders' });
    renderApp(`/projects/${encodeURIComponent(key)}`);
    await waitFor(() => expect(document.title).toBe('orders · 프로젝트 — AIDLC Atlas'));
    act(() => navigate('/intents'));
    await waitFor(() => expect(document.title).toBe('인텐트 — AIDLC Atlas'));
  });
});
