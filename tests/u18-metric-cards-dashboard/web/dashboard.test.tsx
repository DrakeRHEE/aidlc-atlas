// U18 dashboard rearrangement (BR115.1, BR115.2, BR116.1-BR116.3, BR117.1; AC2.1.2, AC2.2.1,
// AC2.3.1, AC2.3.2; NFR1.181, NFR1.182, NFR5.181) in the whole app: the order of the parts,
// the one-line count summary with its explore link, the folded detailed numbers (always
// collapsed, not remembered, same values / test ids / links as the first screen gave up, the
// heading count, an unfilled or failed slot isolated), no storage / cookie / URL write on
// expand, and one /dashboard request with no extra fetch on expand.
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake, type FakeU3 } from '../../u3-hierarchy-people/web/helpers.ts';
import { ac331World } from '../../u5-cost/fixtures/cost-builder.ts';
import { makeU5Fake, u5Handlers, type FakeU5 } from '../../u5-cost/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU5;
function install(f: FakeU5, u3Fake: FakeU3 = makeFake()) {
  fake = f;
  const handlers = u5Handlers(f, u3Fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}

beforeEach(async () => {
  window.localStorage.clear();
  install(makeU5Fake(await ac331World()));
});

const CARD_IDS = ['orgs', 'projects', 'spaces', 'intents', 'in-flight', 'unassigned'];
/** a comes before b in the document. */
const before = (a: Element, b: Element): boolean =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

// U24: the section can hold another button (the scale-row place says so with a retry when its
// request fails, as it does with these fakes), so the header is picked by its own name.
const detailedHeader = () =>
  within(screen.getByTestId('dashboard-detailed-numbers')).getByRole('button', {
    name: /자세한 숫자/,
  });

async function expand(user: ReturnType<typeof userEvent.setup>) {
  await user.click(detailedHeader());
  await waitFor(() => expect(detailedHeader().getAttribute('aria-expanded')).toBe('true'));
}

/** A U3 fake with two intents, so the onboarding card shows in sample mode (BR89.2). */
function fewIntents(): FakeU3 {
  const u3 = makeFake();
  u3.dashboard = { ...u3.dashboard, intentCount: 2, inFlightCount: 1 };
  return u3;
}

describe('U18 dashboard layout (BR115.1, BR115.2)', () => {
  // U39 (BR393.1): the summary line is gone and the folded numbers moved under the hero, before
  // [recent decisions | assurance] and [organization table | savings].
  it('orders title, onboarding, hero, folded numbers, recent decisions, then the organization table', async () => {
    install(fake, fewIntents());
    renderApp('/');
    const onboarding = await screen.findByTestId('onboarding-card');
    const parts = [
      screen.getByRole('heading', { level: 1, name: '조직 대시보드' }),
      onboarding,
      screen.getByTestId('slot-dashboard.hero'),
      screen.getByTestId('dashboard-detailed-numbers'),
      screen.getByTestId('slot-dashboard.recentDecisions'),
      screen.getByTestId('slot-dashboard.assurance'),
      screen.getByTestId('dashboard-org-table'),
    ];
    for (let i = 1; i < parts.length; i += 1) expect(before(parts[i - 1]!, parts[i]!)).toBe(true);
  });

  it('keeps the six count cards off the first screen: they live only in the folded section (AC2.1.2)', async () => {
    renderApp('/');
    // U39: the ready signal is the organization list (the summary line is gone).
    await screen.findByTestId('dashboard-org-table');
    const detailed = screen.getByTestId('dashboard-detailed-numbers');
    for (const id of CARD_IDS) {
      const card = screen.getByTestId(`dashboard-card-${id}`);
      expect(detailed.contains(card)).toBe(true);
    }
    // The section starts collapsed (Cloudscape hides the content with its own stylesheet, which
    // jsdom does not compute - visible-element uniqueness runs for real in the end-to-end
    // tests). The cost and decision slot cards live only inside the folded section; the hero
    // cards outside it are the single first-screen occurrence (BR115.2).
    expect(detailedHeader().getAttribute('aria-expanded')).toBe('false');
    expect(detailed.contains(screen.getByTestId('slot-dashboard.card.cost'))).toBe(true);
    expect(detailed.contains(screen.getByTestId('slot-dashboard.card.decisions'))).toBe(true);
    expect(detailed.contains(screen.getByTestId('slot-dashboard.hero'))).toBe(false);
  });
});

// U39 (BR393.2, Q3 A): the summary line is gone. Its six counts are the folded detailed cards'
// values (the same /dashboard numbers), and its explore link heads the organization list.
describe('U18 summary line moved (BR117.1, AC2.2.1; U39 BR393.2)', () => {
  it('keeps the six counts in the detailed numbers and the explorer link on the organization list', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const table = await screen.findByTestId('dashboard-org-table');
    expect(
      CARD_IDS.map((id) => screen.getByTestId(`dashboard-card-${id}-value`).textContent).join(
        ' · ',
      ),
    ).toBe('2 · 3 · 5 · 6 · 4 · 1');
    const explore = within(table).getByTestId('dashboard-org-explore');
    expect(explore.textContent).toBe('조직 탐색 →');
    expect(explore.getAttribute('href')).toBe('/explore');
    await user.click(explore);
    await waitFor(() => expect(window.location.pathname).toBe('/explore'));
  });
});

describe('U18 detailed numbers (BR116.1-BR116.3)', () => {
  it('starts collapsed and forgets the open state when the screen is left (BR116.2)', async () => {
    const user = userEvent.setup();
    const first = renderApp('/');
    await screen.findByTestId('dashboard-detailed-numbers');
    expect(detailedHeader().getAttribute('aria-expanded')).toBe('false');
    await expand(user);
    first.unmount();
    renderApp('/');
    await screen.findByTestId('dashboard-detailed-numbers');
    expect(detailedHeader().getAttribute('aria-expanded')).toBe('false');
  });

  it('shows the nine numbers with their earlier values, test ids and links when expanded (AC2.3.1, AC2.3.2)', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('dashboard-detailed-numbers');
    expect(detailedHeader().textContent).toContain('자세한 숫자 (9)');
    await expand(user);
    const values = CARD_IDS.map(
      (id) => screen.getByTestId(`dashboard-card-${id}-value`).textContent,
    );
    expect(values).toEqual(['2', '3', '5', '6', '4', '1']);
    expect(screen.getByTestId('dashboard-card-orgs-link').getAttribute('href')).toBe('/explore');
    expect(screen.getByTestId('dashboard-card-intents-link').getAttribute('href')).toBe('/intents');
    expect(screen.getByTestId('dashboard-card-unassigned-link').getAttribute('href')).toBe(
      '/settings/orgs',
    );
    // The three filled slot cards, with the cost card's value, link and * footnote intact.
    expect(screen.getByTestId('slot-dashboard.card.elapsed')).toBeTruthy();
    expect(screen.getByTestId('slot-dashboard.card.decisions')).toBeTruthy();
    expect((await screen.findByTestId('u5-slot-dashboard-value')).textContent).toBe(
      '$6.28* (추정치)',
    );
    expect(screen.getByTestId('u5-slot-dashboard-link').getAttribute('href')).toBe('/cost');
    expect(screen.getByTestId('u5-slot-dashboard-line').textContent).toContain('* 추정치');
  });

  it('drops an unfilled slot from the grid and the heading count (BR116.1)', async () => {
    const withoutCost = loadRegistrations().filter((r) => r.unit !== 'u5-cost');
    window.history.pushState(null, '', '/');
    render(<App registrations={withoutCost} />);
    await screen.findByTestId('dashboard-detailed-numbers');
    expect(detailedHeader().textContent).toContain('자세한 숫자 (8)');
    expect(screen.queryByTestId('slot-dashboard.card.cost')).toBeNull();
  });

  it('isolates a failed slot: its own card says so, the others and the count stay (NFR9.182)', async () => {
    const user = userEvent.setup();
    fake.fail = new ApiClientError('INTERNAL', 500, 'req-500');
    renderApp('/');
    await screen.findByTestId('dashboard-detailed-numbers');
    expect(detailedHeader().textContent).toContain('자세한 숫자 (9)');
    await expand(user);
    await waitFor(() => expect(screen.getByTestId('u5-slot-failed')).toBeTruthy());
    expect(
      CARD_IDS.map((id) => screen.getByTestId(`dashboard-card-${id}-value`).textContent),
    ).toEqual(['2', '3', '5', '6', '4', '1']);
    expect(screen.getByTestId('slot-dashboard.card.elapsed')).toBeTruthy();
  });
});

describe('U18 no store, no extra request (NFR1.181, NFR1.182, NFR5.181)', () => {
  it('writes nothing to storage, cookies or the URL and fetches nothing when toggling', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('dashboard-detailed-numbers');
    const localSet = vi.spyOn(Storage.prototype, 'setItem');
    const cookie = document.cookie;
    const search = window.location.search;
    const gets = vi.mocked(apiGet).mock.calls.length;
    await expand(user);
    await user.click(detailedHeader());
    await waitFor(() => expect(detailedHeader().getAttribute('aria-expanded')).toBe('false'));
    expect(localSet).not.toHaveBeenCalled();
    expect(document.cookie).toBe(cookie);
    expect(window.location.search).toBe(search);
    expect(vi.mocked(apiGet).mock.calls.length).toBe(gets);
    localSet.mockRestore();
  });

  it('asks /dashboard once on mount (NFR1.181)', async () => {
    renderApp('/');
    await screen.findByTestId('dashboard-org-table');
    expect(
      vi.mocked(apiGet).mock.calls.filter(([p]) => String(p).startsWith('/dashboard')),
    ).toHaveLength(1);
  });
});
