// U18 card replacements (BR118.3, AC3.1.1, NFR9.182): the four screens that drew a number
// card by hand now render it through the shared MetricCard frame (.atlas-metric inside
// .atlas-metric-box) with the same values, test ids and links, and their failure branches
// stay. NumberSlots and CostSlots already render through MetricCard (U14); none of their
// values carries a separable unit today, so no unit prop lands there (code-summary.md).
import { I18nProvider } from '@cloudscape-design/components/i18n';
import koMessages from '@cloudscape-design/components/i18n/messages/all.ko';
import { render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { buildCatalog, CatalogContext } from '../../../src/web/app-shell/messages.ts';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { ShellProvider } from '../../../src/web/app-shell/shell-context.tsx';
import { MetricCard } from '../../../src/web/app-shell/visual/index.ts';
import { IntentCost } from '../../../src/web/u5-cost/IntentCostSlot.tsx';
import { ChartMessages } from '../../../src/web/u8-reports-analytics/chart-messages.ts';
import { TrendLine } from '../../../src/web/u8-reports-analytics/TrendLine.tsx';
import { fetchTrace } from '../../../src/web/u9-traceability/api.ts';
import { TraceSummaryLine } from '../../../src/web/u9-traceability/TraceSummaryLine.tsx';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake, project } from '../../u3-hierarchy-people/web/helpers.ts';
import { costSummary } from '../../u11-intent-detail/web/helpers.tsx';
import { makeU5Fake, u5Handlers } from '../../u5-cost/web/helpers.ts';
import { makeU6Fake, ORDERS, u6Handlers, type FakeU6 } from '../../u6-governance/web/helpers.ts';
import { env, failure, view } from '../../u9-traceability/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});
vi.mock('../../../src/web/u9-traceability/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/u9-traceability/api.ts')>();
  return { ...actual, fetchTrace: vi.fn(), fetchTraceNodes: vi.fn(), fetchTraceList: vi.fn() };
});

const KEY = 'github.com/demo-sample/shop/default/260501-sample';
const META = {
  dataMode: 'demo',
  snapshotId: 's',
  readAt: '2026-11-04T00:00:00.000Z',
  partial: false,
  failedSources: [],
  timeZone: 'Asia/Seoul',
  brokenCostFields: 0,
  nonMonotonicCostStages: 0,
} as const;

function renderInShell(ui: ReactElement) {
  const registrations = loadRegistrations();
  return render(
    <I18nProvider locale="ko" messages={[koMessages]}>
      <CatalogContext.Provider value={buildCatalog(registrations, 'ko')}>
        <ShellProvider registrations={registrations} lang="ko" onLangChange={() => undefined}>
          {ui}
        </ShellProvider>
      </CatalogContext.Provider>
    </I18nProvider>,
  );
}

function installU6(f: FakeU6 = makeU6Fake()) {
  const u3 = makeFake();
  u3.projects[ORDERS] = project();
  const handlers = u6Handlers(f, u3);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}

/** The value sits in the shared frame: inside .atlas-number inside .atlas-metric-box. */
function inFrame(el: Element): boolean {
  return el.closest('.atlas-number') !== null && el.closest('.atlas-metric-box') !== null;
}

beforeEach(() => {
  vi.mocked(fetchTrace).mockReset();
});

describe('U18 card replacements (BR118.3)', () => {
  it('intent detail cost: the amount renders through the summary-tab MetricCard, no own big-number draw', async () => {
    const fake = makeU5Fake();
    fake.summary = () => ({ data: costSummary({ key: KEY }), meta: META });
    const handlers = u5Handlers(fake, makeFake());
    vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
    vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
    // The same composition SummaryTab.tsx (U11) uses: the slot fills the card's value row.
    renderInShell(
      <MetricCard
        label="비용 (추정)"
        value={<IntentCost slotId="intent.detail.cost" context={{ intentKey: KEY }} />}
      />,
    );
    const value = await screen.findByTestId('u5-slot-intent-detail-value');
    expect(value.textContent).toBe('$4.76* (추정치)');
    expect(inFrame(value)).toBe(true);
    // The hand-drawn large-number variant is gone from the slot's own markup.
    const slot = screen.getByTestId('u5-slot-intent-detail');
    expect(slot.tagName).toBe('SPAN');
    expect(slot.querySelector('[class*="value-large"]')).toBeNull();
  });

  it('intent detail cost: the failure branch still says 불러오지 못함 in its place', async () => {
    const fake = makeU5Fake();
    fake.fail = new ApiClientError('INTERNAL', 500, 'req-500');
    const handlers = u5Handlers(fake, makeFake());
    vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
    vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
    renderInShell(<IntentCost slotId="intent.detail.cost" context={{ intentKey: KEY }} />);
    expect((await screen.findByTestId('u5-slot-failed')).textContent).toBe('불러오지 못함');
  });

  it('project plugins and versions render the same values and links inside the frame', async () => {
    installU6();
    renderApp(`/projects/${encodeURIComponent(ORDERS)}`);
    const value = await screen.findByTestId('u6-slot-plugins-value');
    // U16 (FR9): the plugin cell's wording is the AI-DLC adoption sentence now; the frame,
    // the link and the version card beside it are unchanged.
    await waitFor(() =>
      expect(value.textContent).toBe('적용 1개 · prd-doc 0.1.0 버전 다름(저작 0.2.0) · 꺼짐 1개'),
    );
    expect(value.getAttribute('href')).toBe(
      `/plugins?tab=status&projectKey=${encodeURIComponent(ORDERS)}`,
    );
    expect(inFrame(value)).toBe(true);
    const badges = await screen.findAllByTestId('u6-slot-version-badge');
    expect(badges.map((b) => b.textContent)).toEqual(['2.11.2 (Claude Code)']);
    expect(inFrame(badges[0]!)).toBe(true);
  });

  it('project plugins and versions keep their failure branch inside the frame', async () => {
    installU6({ ...makeU6Fake(), failGet: new ApiClientError('INTERNAL', 500, 'req-500') });
    renderApp(`/projects/${encodeURIComponent(ORDERS)}`);
    const failed = await screen.findAllByTestId('u6-slot-failed');
    expect(failed.length).toBeGreaterThanOrEqual(2);
    expect(failed.every((f) => f.closest('.atlas-metric') !== null)).toBe(true);
  });

  // U40 (BR402.4 change line): the top FR ratio is the value row, the other three values the
  // secondary line, and the tab link is the card's label (no longer under the value).
  it('trace summary: the top FR ratio is the value row, the rest below, the label the tab link, states kept', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(env(view()));
    window.history.replaceState(null, '', `/intents/${encodeURIComponent(KEY)}`);
    const good = renderInShell(
      <TraceSummaryLine slotId="intent.detail.traceSummary" context={{ intentKey: KEY }} />,
    );
    const text = await screen.findByTestId('u9-summary-text');
    expect(screen.getByTestId('u9-summary-top').textContent).toBe('2/3');
    expect(text.textContent).toBe('하위 FR 4/7 · NFR Met 3/6 · 끊김 2');
    expect(inFrame(screen.getByTestId('u9-summary-top'))).toBe(true);
    const link = screen.getByTestId('u9-summary-link');
    expect(link.closest('.atlas-metric')).not.toBeNull();
    expect(link.closest('.atlas-number')).toBeNull();
    good.unmount();
    vi.mocked(fetchTrace).mockRejectedValue(failure());
    renderInShell(
      <TraceSummaryLine slotId="intent.detail.traceSummary" context={{ intentKey: KEY }} />,
    );
    const failed = await screen.findByTestId('u9-summary-failed');
    expect(failed.textContent).toBe('불러오지 못함');
    expect(failed.closest('.atlas-metric')).not.toBeNull();
  });

  // U25 (BR233.1, BR233.2; code-summary.md): the value row is now the current value ("12") and
  // the change moved to the secondary line as a chip with the period label inside
  // ("▲ +20% (직전 31일)"); the frame checks are unchanged and one chip check is added.
  it('report trend line: the current value is the value row with the change chip, sparkline and note below', () => {
    const weekly = Array.from({ length: 8 }, (_, i) => ({
      weekStart: `2026-09-${String(7 + i).padStart(2, '0')}`,
      partial: i === 7,
      metrics: {
        completedIntents: i,
        inFlightIntents: 1,
        elapsedHours: 10 + i,
        waitHours: 2,
        costUsd: '1.00',
        decisionCount: 3,
      },
    }));
    renderInShell(
      <ChartMessages>
        <TrendLine
          metric="completedIntents"
          delta={{
            metric: 'completedIntents',
            current: 12,
            previous: 10,
            change: 0.2,
            isNew: false,
          }}
          weekly={weekly}
          periodLabel="직전 31일"
          facts={{ previousHasData: true, costHasUnpriced: false }}
          thisWeekStart="2026-11-02"
        />
      </ChartMessages>,
    );
    const text = screen.getByTestId('u8-trend-text');
    expect(text.textContent).toBe('12');
    expect(inFrame(text)).toBe(true);
    // U38 (BR386.3): no sign before the chip figure ("▲+20%..." -> "▲20%...").
    expect(screen.getByTestId('delta-chip-body').textContent).toBe('▲20%증가(직전 31일)');
    const spark = screen.getByTestId('u8-trend-spark');
    expect(spark.closest('.atlas-metric')).not.toBeNull();
    expect(spark.closest('.atlas-number')).toBeNull();
    expect(screen.getByTestId('u8-trend-partial').closest('.atlas-metric')).not.toBeNull();
  });
});
