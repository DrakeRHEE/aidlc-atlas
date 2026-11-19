// U24 placement in the whole app (BR225.1-BR225.3, BR226.1-BR226.2, BR228.1; C42; AC7.1.1,
// AC7.1.2, AC1.2.1, AC1.3.2): the dashboard order (title -> lead -> onboarding -> hero ->
// summary -> recent decisions | right column of assurance, savings and then the unchanged
// organization table -> folded numbers), the scale row inside the folded numbers with the
// heading count unchanged, the summary-tab line right under the existing numbers with the
// intent's context, and the registry rules behind the places (card-list order and ties, one
// block filler only). Made-up answers only.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import {
  collectRegistrations,
  slotListItems,
  type SlotComponent,
  type UnitRegistration,
} from '../../../src/web/app-shell/registry.ts';
import { resetValueInsightsCache } from '../../../src/web/u10-value-insights/use-value-insights.ts';
import { SummaryTab } from '../../../src/web/u4-decisions-time/SummaryTab.tsx';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { renderPart } from '../../u11-intent-detail/web/helpers.tsx';
import { makeFake, type FakeU3 } from '../../u3-hierarchy-people/web/helpers.ts';
import {
  CLONE_KIM,
  detailOf,
  fixture,
  makeU4Fake,
  timelineOf,
} from '../../u4-decisions-time/web/helpers.ts';
import { ac331World } from '../../u5-cost/fixtures/cost-builder.ts';
import { makeU5Fake, u5Handlers } from '../../u5-cost/web/helpers.ts';
import { insights } from '../fixtures.ts';
import { makeValueFake, valueHandlers, type FakeValue } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeValue;
async function install(u3: FakeU3 = makeFake()) {
  const base = u5Handlers(makeU5Fake(await ac331World()), u3, makeU4Fake());
  const handlers = valueHandlers(fake, u3, base);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}

beforeEach(async () => {
  window.localStorage.clear();
  resetValueInsightsCache();
  fake = makeValueFake();
  await install();
});

/** a comes before b in the document. */
const before = (a: Element, b: Element): boolean =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

describe('dashboard rearrangement (BR225.1, AC7.1.1)', () => {
  // U39 (BR393.1): the summary line is gone, the folded numbers follow the hero, and the right
  // column became the right cells of the two 8:4 rows.
  it('orders title, lead, onboarding, hero, folded numbers, recent decisions | assurance, table | savings', async () => {
    const u3 = makeFake();
    // Two intents, so the onboarding card shows in sample mode (BR89.2, unchanged).
    u3.dashboard = { ...u3.dashboard, intentCount: 2, inFlightCount: 1 };
    await install(u3);
    renderApp('/');
    const lead = await screen.findByTestId('u10-lead');
    // U44 (BR446.1): the org briefing line's place follows the lead sentence.
    const parts = [
      screen.getByRole('heading', { level: 1, name: '조직 대시보드' }),
      lead,
      screen.getByTestId('slot-dashboard.org-briefing'),
      screen.getByTestId('onboarding-card'),
      screen.getByTestId('slot-dashboard.hero'),
      screen.getByTestId('dashboard-detailed-numbers'),
      screen.getByTestId('slot-dashboard.recentDecisions'),
      screen.getByTestId('slot-dashboard.assurance'),
      screen.getByTestId('dashboard-org-table'),
    ];
    for (let i = 1; i < parts.length; i += 1) expect(before(parts[i - 1]!, parts[i]!)).toBe(true);
  });

  // U39 (BR393.4): assurance is the right cell of the decisions row, savings the right cell of
  // the organization row - the same parts, now in their own places.
  it('puts assurance beside recent decisions and savings beside the unchanged organization table (BR393.4, AC7.1.2)', async () => {
    renderApp('/');
    const decisionsRow = await screen.findByTestId('dashboard-row-decisions');
    const orgsRow = screen.getByTestId('dashboard-row-orgs');
    const assurance = await within(decisionsRow).findByTestId('u10-assurance');
    const savings = await within(orgsRow).findByTestId('u10-savings');
    const table = within(orgsRow).getByTestId('dashboard-org-table');
    expect(before(assurance, savings) && before(table, savings)).toBe(true);
    // The table is moved, not rebuilt: same header, columns and rows as U3/U18 drew them.
    expect(within(table).getByRole('heading', { name: /조직/ })).toBeTruthy();
    expect(
      within(table)
        .getAllByTestId('dashboard-org-link')
        .map((l) => l.textContent),
    ).toEqual(['demo-data', 'demo-platform', '미분류']);
    // The four organization parts share one value request (BR227.1).
    await screen.findByTestId('u10-lead');
    expect(fake.valueGets.filter((p) => p === '/value/insights')).toHaveLength(1);
  });

  it('puts the scale row into the folded numbers without changing the heading count (BR226.2, AC1.2.1)', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const detailed = await screen.findByTestId('dashboard-detailed-numbers');
    const header = within(detailed).getByRole('button', { name: /자세한 숫자/ });
    expect(header.textContent).toContain('자세한 숫자 (9)');
    await user.click(header);
    await waitFor(() => expect(header.getAttribute('aria-expanded')).toBe('true'));
    const row = await within(detailed).findByTestId('u10-scale-text');
    expect(row.textContent).toBe(
      '완료 인텐트 6 · 완료 단위 21 · 상위 FR 15/16 · 하위 FR 66/67 · NFR Met 272',
    );
    expect(header.textContent).toContain('자세한 숫자 (9)');
    // The row comes after the cards.
    expect(before(screen.getByTestId('dashboard-card-unassigned'), row)).toBe(true);
  });
});

describe('summary-tab line (BR226.1, AC1.3.2)', () => {
  // U40 (BR402.3 change line): the leverage is a KPI cell (place intent.detail.leverage) before
  // the trace cell, and the scale pieces are the line right under the KPI row - one request.
  it("draws the intent's own leverage cell in the KPI row and its scale line right under it", async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
    fake.intents[t.intentKey] = insights({
      leverage: { available: true, humanHours: 1.4, totalHours: 5.7, multiplier: 4.07 },
      scale: { completedUnits: 7 },
    });
    renderPart(<SummaryTab />, detailOf(t));
    expect((await screen.findByTestId('u10-leverage')).textContent).toBe('×4.1');
    expect(screen.getByTestId('u10-leverage-hours').textContent).toBe(
      '사람 1.4h → 5.7h (0.2일) 분량',
    );
    expect((await screen.findByTestId('u10-leverage-scale')).textContent).toBe('완료 단위 7');
    const cell = screen.getByTestId('slot-intent.detail.leverage');
    expect(screen.getByTestId('u4-summary').contains(cell)).toBe(true);
    expect(before(cell, screen.getByTestId('slot-intent.detail.traceSummary'))).toBe(true);
    const place = screen.getByTestId('slot-intent-summary.extra-line');
    expect(before(screen.getByTestId('u4-summary'), place)).toBe(true);
    // The existing elapsed number is untouched (the number part of the cell).
    expect(screen.getByTestId('u4-summary-value').textContent).toBe('4.1');
    expect(fake.valueGets).toEqual([
      `/value/insights?intentKey=${encodeURIComponent(t.intentKey)}`,
    ]);
  });
});

describe('C42 registry rules (BR225.3, FD review R-03)', () => {
  const part = (() => null) as unknown as SlotComponent;
  const reg = (unit: string, extra: Partial<UnitRegistration>) => ({
    default: { unit, routes: [], menu: [], messages: { ko: {}, en: {} }, ...extra },
  });

  it('orders card-list items lower first and keeps the collection order on ties', () => {
    const [a, b, c] = [part, part, part].map(() => (() => null) as unknown as SlotComponent);
    const regs = collectRegistrations({
      'a/register.ts': reg('u90-a', { slotLists: { list: [{ order: 20, component: a! }] } }),
      'b/register.ts': reg('u91-b', {
        slotLists: {
          list: [
            { order: 10, component: b! },
            { order: 20, component: c! },
          ],
        },
      }),
    });
    expect(slotListItems(regs, 'list').map((i) => i.component)).toEqual([b, a, c]);
    expect(slotListItems(regs, 'other')).toEqual([]);
  });

  it('refuses a second filler of the dashboard.lead block at collection', () => {
    expect(() =>
      collectRegistrations({
        'a/register.ts': reg('u90-a', { slots: { 'dashboard.lead': part } }),
        'b/register.ts': reg('u91-b', { slots: { 'dashboard.lead': part } }),
      }),
    ).toThrow('block slot dashboard.lead is filled by u90-a and u91-b; only one may');
  });
});
