// U39 dashboard layout (BR393.1-BR393.4, BR396.3; AC9.2.1, AC9.2.2): the DOM order title -> lead ->
// hero -> folded detailed numbers -> [recent decisions | assurance] -> [organization list |
// savings]; no summary line; "조직 탐색 →" on the organization list heading (same target); the
// detailed numbers right under the hero, the inline variant, collapsed, nine cards; the two U10
// places dashboard.assurance and dashboard.savings (no right-column list); the 8:4 grid cells.
// Over the U24 value fake on the U5 / U4 / U3 fakes - made-up answers only.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { resetValueInsightsCache } from '../../../src/web/u10-value-insights/use-value-insights.ts';
import { DASHBOARD_ROW } from '../../../src/web/u3-hierarchy-people/Dashboard.tsx';
import { SLOT_OWNERS } from '../../../src/web/u3-hierarchy-people/slots.tsx';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { makeU4Fake } from '../../u4-decisions-time/web/helpers.ts';
import { ac331World } from '../../u5-cost/fixtures/cost-builder.ts';
import { makeU5Fake, u5Handlers } from '../../u5-cost/web/helpers.ts';
import { makeValueFake, valueHandlers } from '../../u24-value-dashboard/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

beforeEach(async () => {
  window.localStorage.clear();
  resetValueInsightsCache();
  const u3 = makeFake();
  const base = u5Handlers(makeU5Fake(await ac331World()), u3, makeU4Fake());
  const handlers = valueHandlers(makeValueFake(), u3, base);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

/** a comes before b in the document. */
const before = (a: Element, b: Element): boolean =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
const detailedHeader = () =>
  within(screen.getByTestId('dashboard-detailed-numbers')).getByRole('button', {
    name: /자세한 숫자/,
  });

async function ready() {
  renderApp('/');
  await screen.findByTestId('dashboard-org-table');
  await screen.findByTestId('u10-lead');
}

describe('U39 dashboard order (BR393.1)', () => {
  it('orders title, lead, hero, detailed numbers, the decisions row and the organizations row', async () => {
    await ready();
    // U44 (BR446.1): the org briefing line's place sits between the lead and the hero.
    const parts = [
      screen.getByRole('heading', { level: 1, name: '조직 대시보드' }),
      screen.getByTestId('u10-lead'),
      screen.getByTestId('slot-dashboard.org-briefing'),
      screen.getByTestId('slot-dashboard.hero'),
      screen.getByTestId('dashboard-detailed-numbers'),
      screen.getByTestId('dashboard-row-decisions'),
      screen.getByTestId('dashboard-row-orgs'),
    ];
    for (let i = 1; i < parts.length; i += 1) expect(before(parts[i - 1]!, parts[i]!)).toBe(true);
  });

  it('puts recent decisions then assurance in row 1, the organization list then savings in row 2', async () => {
    await ready();
    const row1 = screen.getByTestId('dashboard-row-decisions');
    const row2 = screen.getByTestId('dashboard-row-orgs');
    const decisions = within(row1).getByTestId('slot-dashboard.recentDecisions');
    const assurance = within(row1).getByTestId('slot-dashboard.assurance');
    const table = within(row2).getByTestId('dashboard-org-table');
    const savings = within(row2).getByTestId('slot-dashboard.savings');
    expect(before(decisions, assurance)).toBe(true);
    expect(before(table, savings)).toBe(true);
    expect(await within(assurance).findByTestId('u10-assurance')).toBeTruthy();
    expect(await within(savings).findByTestId('u10-savings')).toBeTruthy();
  });
});

describe('U39 summary line removal (BR393.2)', () => {
  it('draws no summary line and no counts line on the first screen', async () => {
    await ready();
    expect(screen.queryByTestId('dashboard-summary-line')).toBeNull();
    expect(screen.queryByTestId('dashboard-summary-counts')).toBeNull();
    expect(screen.getByTestId('dashboard').textContent).not.toContain('조직 2 · 프로젝트 3');
  });

  it('heads the organization list with "조직 탐색 →" to the explorer', async () => {
    const user = userEvent.setup();
    await ready();
    const table = screen.getByTestId('dashboard-org-table');
    const link = within(table).getByRole('link', { name: '조직 탐색 →' });
    expect(link.getAttribute('data-testid')).toBe('dashboard-org-explore');
    expect(link.getAttribute('href')).toBe('/explore');
    await user.click(link);
    await waitFor(() => expect(window.location.pathname).toBe('/explore'));
  });
});

describe('U39 detailed numbers (BR393.3)', () => {
  it('sits right after the hero place, the inline variant, collapsed', async () => {
    await ready();
    const hero = screen.getByTestId('slot-dashboard.hero');
    const detailed = screen.getByTestId('dashboard-detailed-numbers');
    // Each part sits in its own SpaceBetween item: the next item holds the detailed numbers.
    expect(hero.parentElement?.nextElementSibling?.contains(detailed)).toBe(true);
    expect(detailedHeader().getAttribute('aria-expanded')).toBe('false');
    expect(detailed.querySelector('[class*="wrapper-inline"]')).not.toBeNull();
  });

  it('keeps the nine cards inside when expanded', async () => {
    const user = userEvent.setup();
    await ready();
    expect(detailedHeader().textContent).toContain('자세한 숫자 (9)');
    await user.click(detailedHeader());
    await waitFor(() => expect(detailedHeader().getAttribute('aria-expanded')).toBe('true'));
    const detailed = screen.getByTestId('dashboard-detailed-numbers');
    const cards = ['orgs', 'projects', 'spaces', 'intents', 'in-flight', 'unassigned'];
    expect(cards.filter((id) => within(detailed).queryByTestId(`dashboard-card-${id}`))).toEqual(
      cards,
    );
    expect(within(detailed).getAllByTestId(/^slot-dashboard\.card\./)).toHaveLength(3);
  });
});

describe('U39 places and grid (BR393.4, BR396.3)', () => {
  it('owns dashboard.assurance and dashboard.savings by U10, with no right-column list left', () => {
    expect(SLOT_OWNERS['dashboard.assurance']).toBe('u10-value-insights');
    expect(SLOT_OWNERS['dashboard.savings']).toBe('u10-value-insights');
    expect(Object.keys(SLOT_OWNERS)).not.toContain('dashboard.right-column');
    const u10 = loadRegistrations().find((r) => r.unit === 'u10-value-insights')!;
    expect(Object.keys(u10.slots ?? {})).toEqual(
      expect.arrayContaining(['dashboard.assurance', 'dashboard.savings']),
    );
    expect(u10.slotLists).toBeUndefined();
  });

  it('lays both rows out as 8 and 4 of 12 columns from the s breakpoint, full width below', async () => {
    expect(DASHBOARD_ROW).toEqual([
      { colspan: { default: 12, s: 8 } },
      { colspan: { default: 12, s: 4 } },
    ]);
    await ready();
    for (const id of ['dashboard-row-decisions', 'dashboard-row-orgs']) {
      const grid = screen.getByTestId(id).firstElementChild!;
      expect(grid.children).toHaveLength(2);
    }
    expect(screen.queryByTestId('slot-dashboard.right-column')).toBeNull();
  });
});
