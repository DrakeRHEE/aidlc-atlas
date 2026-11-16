// Dashboard S1 (BR19.1-BR19.3, BR24.2, AC2.1.1, AC2.1.3, NFR2.18).
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import { loadRegistrations, type UnitRegistration } from '../../../src/web/app-shell/registry.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { fakeHandlers, makeFake, org, type FakeU3 } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU3;
function use(f: FakeU3) {
  fake = f;
  const handlers = fakeHandlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}
beforeEach(() => use(makeFake()));

const value = (id: string) => screen.getByTestId(`dashboard-card-${id}-value`).textContent;

/** U18 (BR118.4): the count cards live in the folded detailed numbers - expand before reading. */
async function expandDetailed(user: ReturnType<typeof userEvent.setup>) {
  const header = within(screen.getByTestId('dashboard-detailed-numbers')).getByRole('button');
  await user.click(header);
  await waitFor(() => expect(header.getAttribute('aria-expanded')).toBe('true'));
}

describe('dashboard', () => {
  it('shows the organization count on the organization list and the expanded cards (AC2.1.1)', async () => {
    const user = userEvent.setup();
    renderApp('/');
    // U39 (BR393.2): the summary line is gone; the first screen shows the organization list with
    // its row count (two organizations and the unassigned row), and the six cards keep their
    // values (organizations 2 among them) in the folded section.
    const table = await screen.findByTestId('dashboard-org-table');
    expect(within(table).getByRole('heading', { level: 2 }).textContent).toMatch(
      /조직 목록\s*\(3\)/,
    );
    await expandDetailed(user);
    expect(['orgs', 'projects', 'spaces', 'intents', 'in-flight', 'unassigned'].map(value)).toEqual(
      ['2', '3', '5', '6', '4', '1'],
    );
    expect(
      within(screen.getByTestId('dashboard-card-unassigned')).getByText('미분류 프로젝트'),
    ).toBeTruthy();
  });

  it('lists organizations with their counts and the unassigned group last', async () => {
    renderApp('/');
    const table = await screen.findByTestId('dashboard-org-table');
    const names = within(table)
      .getAllByTestId('dashboard-org-link')
      .map((l) => l.textContent);
    expect(names).toEqual(['demo-data', 'demo-platform', '미분류']);
    const rows = within(table)
      .getAllByRole('row')
      .slice(1)
      .map((r) => r.textContent);
    expect(rows[1]).toContain('3');
  });

  it('opens the matching list from each card and an organization from its row (AC2.1.3)', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('dashboard-detailed-numbers');
    await expandDetailed(user);
    await user.click(await screen.findByTestId('dashboard-card-in-flight-link'));
    await waitFor(() =>
      expect(window.location.pathname + window.location.search).toBe('/intents?status=in-flight'),
    );
    renderApp('/');
    await screen.findByTestId('dashboard-detailed-numbers');
    await expandDetailed(user);
    await user.click(await screen.findByTestId('dashboard-card-unassigned-link'));
    await waitFor(() => expect(window.location.pathname).toBe('/settings/orgs'));
    renderApp('/');
    const table = await screen.findByTestId('dashboard-org-table');
    await user.click(within(table).getByText('demo-platform'));
    await waitFor(() =>
      expect(window.location.pathname + window.location.search).toBe(
        `/explore?orgKey=${encodeURIComponent('github.com/demo-platform')}`,
      ),
    );
  });

  it('shows the "no records yet" guide when nothing is connected (BR19.3)', async () => {
    const empty = makeFake();
    empty.dashboard = {
      orgCount: 0,
      projectCount: 0,
      spaceCount: 0,
      intentCount: 0,
      inFlightCount: 0,
      unassignedProjectCount: 0,
      orgs: [],
    };
    use(empty);
    renderApp('/');
    // U12 (BR89.1, Q2 A): the onboarding card replaces the "no records" guide (test ids only).
    const guide = await screen.findByTestId('onboarding-card');
    expect(guide.textContent).toContain('아직 연결된 기록이 없습니다');
    expect(screen.getByTestId('onboarding-settings')).toBeTruthy();
    expect(screen.queryByTestId('onboarding-demo-mode')).toBeNull();
    expect(screen.queryByTestId('dashboard-card-orgs')).toBeNull();
  });

  it('draws a number-slot card only when a unit registers it (BR24.2, NFR11.3)', async () => {
    // U5 fills dashboard.card.cost now; without its registration the slot is not drawn.
    const withoutCost = loadRegistrations().filter((r) => r.unit !== 'u5-cost');
    window.history.pushState(null, '', '/');
    const { unmount } = render(<App registrations={withoutCost} />);
    await screen.findByTestId('dashboard-card-orgs');
    expect(screen.queryByTestId('slot-dashboard.card.cost')).toBeNull();
    unmount();
    const filler: UnitRegistration = {
      unit: 'u9-test',
      routes: [],
      menu: [],
      messages: { ko: {}, en: {} },
      slots: { 'dashboard.card.cost': () => <span>비용 12.5 USD</span> },
    };
    window.history.pushState(null, '', '/');
    render(<App registrations={[...withoutCost, filler]} />);
    expect((await screen.findByTestId('slot-dashboard.card.cost')).textContent).toBe(
      '비용 12.5 USD',
    );
  });

  it('renders organization names with markup as plain text (NFR2.18)', async () => {
    const hostile = makeFake();
    hostile.dashboard = {
      ...hostile.dashboard,
      orgs: [
        org('github.com/x', '<script>alert(1)</script>'),
        org('github.com/y', '<img src=x onerror=alert(1)>'),
      ],
    };
    use(hostile);
    renderApp('/');
    const table = await screen.findByTestId('dashboard-org-table');
    expect(within(table).getByText('<script>alert(1)</script>')).toBeTruthy();
    expect(within(table).getByText('<img src=x onerror=alert(1)>')).toBeTruthy();
    expect(table.querySelector('script')).toBeNull();
    expect(table.querySelector('img')).toBeNull();
  });
});
