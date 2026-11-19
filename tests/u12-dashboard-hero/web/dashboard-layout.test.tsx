// U12 dashboard layout (BR89.1; AC2.3.1, AC2.2.1; NFR1.24, NFR1.25; C26) in the whole app: the
// hero above the earlier cards with their values unchanged, the order of the parts, the empty
// dashboard with the onboarding card only, the earlier cards while the hero is still loading,
// one /metrics/hero request, and no hero place when no unit fills the slot.
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake, type FakeU3 } from '../../u3-hierarchy-people/web/helpers.ts';
import { heroHandlers, makeHeroFake, type HeroFake } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let hero: HeroFake;
function use(u3: FakeU3 = makeFake()) {
  hero = makeHeroFake();
  const handlers = heroHandlers(hero, u3);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}
beforeEach(() => {
  window.localStorage.clear();
  use();
});

const CARD_IDS = ['orgs', 'projects', 'spaces', 'intents', 'in-flight', 'unassigned'];
const cardValues = () =>
  CARD_IDS.map((id) => screen.getByTestId(`dashboard-card-${id}-value`).textContent);
/** a comes before b in the document. */
const before = (a: Element, b: Element): boolean =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

/** A U3 fake with two intents (the onboarding card shows in sample mode, BR89.2). */
function fewIntents(): FakeU3 {
  const u3 = makeFake();
  u3.dashboard = { ...u3.dashboard, intentCount: 2, inFlightCount: 1 };
  return u3;
}

describe('U12 dashboard layout (BR89.1)', () => {
  it('AC2.3.1: keeps the earlier card values and draws them below the hero numbers', async () => {
    renderApp('/');
    await screen.findByTestId('dashboard-card-orgs');
    expect(cardValues()).toEqual(['2', '3', '5', '6', '4', '1']);
    const heroSection = await screen.findByTestId('hero');
    expect(before(heroSection, screen.getByTestId('dashboard-card-orgs'))).toBe(true);
    await waitFor(() => expect(heroSection.dataset.phase).toBe('ready'));
    expect(cardValues()).toEqual(['2', '3', '5', '6', '4', '1']);
  });

  it('orders title, onboarding card, hero, the folded numbers, the decisions row and the organization table', async () => {
    // U18 (BR115.1): the onboarding card sits above the metrics. U39 (BR393.1): the summary line
    // is gone and the folded detailed numbers moved right under the hero, before the two rows.
    use(fewIntents());
    renderApp('/');
    const card = await screen.findByTestId('onboarding-card');
    // U44 (BR446.1): the org briefing line's place comes before the onboarding card.
    const parts = [
      screen.getByRole('heading', { level: 1, name: '조직 대시보드' }),
      screen.getByTestId('slot-dashboard.org-briefing'),
      card,
      screen.getByTestId('slot-dashboard.hero'),
      screen.getByTestId('dashboard-detailed-numbers'),
      screen.getByTestId('dashboard-row-decisions'),
      screen.getByTestId('dashboard-org-table'),
    ];
    for (let i = 1; i < parts.length; i += 1) expect(before(parts[i - 1]!, parts[i]!)).toBe(true);
  });

  it('draws only the onboarding card on an empty dashboard and asks no hero numbers', async () => {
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
    await screen.findByTestId('onboarding-card');
    expect(screen.queryByTestId('slot-dashboard.hero')).toBeNull();
    expect(screen.queryByRole('button', { name: '안내 닫기' })).toBeNull();
    expect(hero.calls).toBe(0);
  });

  it('draws the earlier cards while the hero numbers have not answered (NFR1.24)', async () => {
    hero.replies.push('hold');
    renderApp('/');
    await screen.findByTestId('dashboard-card-orgs');
    expect(cardValues()).toEqual(['2', '3', '5', '6', '4', '1']);
    expect(screen.getByTestId('hero').dataset.phase).toBe('loading');
    expect(screen.getByTestId('dashboard-org-table')).toBeTruthy();
  });

  it('asks /metrics/hero once; the onboarding card asks nothing (NFR1.25)', async () => {
    use(fewIntents());
    renderApp('/');
    await screen.findByTestId('onboarding-card');
    await waitFor(() => expect(screen.getByTestId('hero').dataset.phase).toBe('ready'));
    expect(hero.calls).toBe(1);
    expect(
      vi.mocked(apiGet).mock.calls.filter(([p]) => String(p).startsWith('/metrics')),
    ).toHaveLength(1);
  });

  it('draws no hero place when no unit fills dashboard.hero (C26)', async () => {
    const withoutU8 = loadRegistrations().filter((r) => r.unit !== 'u8-reports-analytics');
    window.history.pushState(null, '', '/');
    render(<App registrations={withoutU8} />);
    await screen.findByTestId('dashboard-card-orgs');
    expect(screen.queryByTestId('slot-dashboard.hero')).toBeNull();
    expect(screen.queryByTestId('hero')).toBeNull();
    expect(hero.calls).toBe(0);
  });
});
