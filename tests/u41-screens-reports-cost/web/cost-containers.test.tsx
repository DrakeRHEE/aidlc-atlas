// U41 cost chart containers (BR414.1-BR414.3, BR416.1; NFR1.412, NFR3.416, NFR6.411; AC9.8.2,
// AC9.8.3): from the summary alone the screen draws one state box (no record, zero) or three
// containers - model and agent shares side by side from the s breakpoint, then the daily cost
// container. A share container shows its donut by default and its share table as "표로 보기"
// (never both, each container on its own), one h2 and no table head; the table view is there
// while the chunk loads or failed and for unpriced costs only (the <synthetic> row reads
// "기타(가격 모름)"); each lazy place has its own test ids. Made-up records over the real U5
// ledger (the U5 test fakes) and made-up answers.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  CostDaily,
  CostSummary,
  Envelope,
  ShareRow,
} from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend, ApiClientError } from '../../../src/web/api/client.ts';
import { ShareCard } from '../../../src/web/u5-cost/CostPage.tsx';
import { LazyCostCharts } from '../../../src/web/u5-cost/LazyCostCharts.tsx';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { renderInShell } from '../../u14-polish-fixes/web/helpers.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import {
  ac331World,
  CLONE_A,
  CLONE_B,
  costWorld,
  readFixture,
} from '../../u5-cost/fixtures/cost-builder.ts';
import { ledgerSummary, makeU5Fake, u5Handlers, type FakeU5 } from '../../u5-cost/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

/** A chunk loader the share container's lazy place uses instead of the real one (null: real). */
const chunk = vi.hoisted(() => ({ load: null as null | (() => Promise<never>) }));
vi.mock('../../../src/web/u5-cost/LazyCostCharts.tsx', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../../src/web/u5-cost/LazyCostCharts.tsx')>();
  return {
    ...actual,
    LazyCostCharts: (props: Parameters<typeof actual.LazyCostCharts>[0]) =>
      chunk.load ? (
        <actual.LazyCostCharts {...props} load={chunk.load} />
      ) : (
        <actual.LazyCostCharts {...props} />
      ),
  };
});

let fake: FakeU5;
function install(f: FakeU5) {
  fake = f;
  const handlers = u5Handlers(f, makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}

beforeEach(async () => {
  install(makeU5Fake(await ac331World()));
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  chunk.load = null;
});

const WAIT = { timeout: 5000 };
const card = (side: 'model' | 'agent') => screen.getByTestId(`u5-share-${side}-card`);
const toggleIn = (el: HTMLElement) => within(el).getByTestId('table-view-toggle-button');
const unpriced = (name: string): ShareRow => ({
  name,
  usd: null,
  percent: null,
  partlyUnpriced: false,
});

/** The period's costs all have unknown amounts: <synthetic> on the model side (made up). */
async function unpricedOnly(): Promise<FakeU5> {
  const world = await ac331World();
  const real = ledgerSummary(world);
  const base = makeU5Fake(world);
  return {
    ...base,
    summary: (q) => {
      const answer = real(q)!;
      const data: CostSummary = {
        ...answer.data,
        totalUsd: '0.00',
        hasUnpriced: true,
        byModel: [unpriced('<synthetic>')],
        byAgent: [unpriced('main')],
      };
      return { ...answer, data } as Envelope<CostSummary>;
    },
    daily: (q) => {
      const answer = base.daily(q)!;
      const data: CostDaily = {
        ...answer.data,
        points: [{ date: '2026-10-16', usd: '0.00', knownCount: 0, unknownCount: 2 }],
      };
      return { ...answer, data };
    },
  };
}

describe('U41 cost state from the summary (costShell)', () => {
  it('draws one state box and no container without any record', async () => {
    const kiroOnly = await costWorld([
      {
        name: 'mobile',
        harnessDirs: ['.kiro'],
        spaces: {
          default: [
            { dirName: '261014-app', audit: { [CLONE_B]: readFixture('kiro-no-cost.md') } },
          ],
        },
      },
    ]);
    install(makeU5Fake(kiroOnly));
    renderApp('/cost');
    expect((await screen.findByTestId('u5-charts-no-record')).textContent).toBe(
      'Claude Code 작업이 없어 비용 정보가 없습니다',
    );
    expect(screen.queryByTestId('u5-share-model-card')).toBeNull();
    expect(screen.queryByTestId('u5-chart-daily-card')).toBeNull();
  });

  it('draws one state box and no container for a period without cost', async () => {
    const may = await costWorld([
      {
        name: 'shop',
        spaces: {
          default: [
            { dirName: '260510-old', audit: { [CLONE_A]: readFixture('out-of-period.md') } },
          ],
        },
      },
    ]);
    install(makeU5Fake(may));
    renderApp('/cost?period=custom&from=2026-10-01&to=2026-10-31');
    expect((await screen.findByTestId('u5-charts-zero')).textContent).toBe(
      '이 기간에는 비용이 없습니다',
    );
    expect(screen.queryByTestId('u5-share-agent-card')).toBeNull();
    expect(screen.queryByTestId('u5-chart-daily-card')).toBeNull();
  });

  it('draws the two share containers side by side from s and the daily one under them', async () => {
    renderApp('/cost');
    await screen.findByTestId('u5-chart-model', {}, WAIT);
    // Two cells of one Cloudscape Grid; jsdom has no width, so the default 12 columns each (the
    // s breakpoint's 6 + 6 is the e2e's, at 1440 px).
    const cells = [card('model'), card('agent')].map((c) => c.parentElement!.parentElement!);
    expect(
      cells.every((c) => /grid-column/.test(c.className) && /colspan-12/.test(c.className)),
    ).toBe(true);
    expect(cells[0]!.parentElement).toBe(cells[1]!.parentElement);
    const daily = await screen.findByTestId('u5-chart-daily-card', {}, WAIT);
    expect(
      card('agent').compareDocumentPosition(daily) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe('U41 share containers', () => {
  it('shows the donut by default and the share table as 표로 보기, never both, each on its own', async () => {
    const user = userEvent.setup();
    renderApp('/cost');
    await screen.findByTestId('u5-chart-model', {}, WAIT);
    expect(screen.queryByTestId('u5-share-model')).toBeNull();
    await user.click(toggleIn(card('model')));
    expect(within(card('model')).getByTestId('u5-share-model')).toBeTruthy();
    expect(screen.queryByTestId('u5-chart-model')).toBeNull();
    // The agent container is still on its donut.
    expect(within(card('agent')).getByTestId('u5-chart-agent')).toBeTruthy();
    await user.click(toggleIn(card('model')));
    expect(await within(card('model')).findByTestId('u5-chart-model', {}, WAIT)).toBeTruthy();
    expect(screen.queryByTestId('u5-share-model')).toBeNull();
  });

  it('names each container with one h2 and draws the share table without a head of its own', async () => {
    const user = userEvent.setup();
    renderApp('/cost');
    await screen.findByTestId('u5-chart-agent', {}, WAIT);
    expect(
      within(card('agent'))
        .getAllByRole('heading')
        .map((h) => [h.tagName, h.textContent]),
    ).toEqual([['H2', '에이전트별 비중']]);
    await user.click(toggleIn(card('agent')));
    const table = within(card('agent')).getByTestId('u5-share-agent');
    expect(within(table).queryAllByRole('heading')).toEqual([]);
    expect(within(table).getByRole('table', { name: '에이전트별 비중' })).toBeTruthy();
  });

  it('keeps the table view while the chunk loads (NFR1.412)', async () => {
    const user = userEvent.setup();
    const summary = fake.summary(new URLSearchParams('level=org'))!.data;
    chunk.load = () => new Promise<never>(() => undefined);
    renderInShell(
      <ShareCard side="model" summary={summary} level="org" period={{ from: null, to: null }} />,
    );
    expect(await screen.findByTestId('u5-chart-model-chunk-loading', {}, WAIT)).toBeTruthy();
    await user.click(toggleIn(card('model')));
    expect(within(card('model')).getAllByTestId('u5-share-bar')).toHaveLength(2);
  });

  it('keeps the table view when the chunk failed, the failure in the chart place only (NFR6.411)', async () => {
    const user = userEvent.setup();
    const summary = fake.summary(new URLSearchParams('level=org'))!.data;
    chunk.load = () => Promise.reject(new Error('chunk'));
    renderInShell(
      <ShareCard side="agent" summary={summary} level="org" period={{ from: null, to: null }} />,
    );
    const failed = await screen.findByTestId('u5-chart-agent-chunk-failed', {}, WAIT);
    expect(within(card('agent')).getByRole('button', { name: '다시 시도' })).toBeTruthy();
    expect(failed.textContent).toBe('불러오지 못함');
    await user.click(toggleIn(card('agent')));
    expect(within(card('agent')).getByTestId('u5-share-agent')).toBeTruthy();
  });

  it('gives each lazy place its own loading test id', async () => {
    chunk.load = () => new Promise<never>(() => undefined);
    const summary = fake.summary(new URLSearchParams('level=org'))!.data;
    renderInShell(
      <>
        {(['model', 'agent', 'daily'] as const).map((view) => (
          <LazyCostCharts
            key={view}
            view={view}
            summary={summary}
            level="org"
            period={{ from: null, to: null }}
          />
        ))}
      </>,
    );
    for (const view of ['model', 'agent', 'daily']) {
      expect(await screen.findByTestId(`u5-chart-${view}-chunk-loading`, {}, WAIT)).toBeTruthy();
    }
    expect(screen.getAllByText('차트를 불러오는 중…')).toHaveLength(3);
  });
});

describe('U41 unpriced costs only and the daily container', () => {
  it('says the costs have unknown amounts in the chart view and shows <synthetic> as 기타(가격 모름) in the table', async () => {
    const user = userEvent.setup();
    install(await unpricedOnly());
    renderApp('/cost');
    await waitFor(
      () =>
        expect(within(card('model')).getByTestId('u5-charts-unpriced-only').textContent).toBe(
          '이 기간의 비용 2건은 금액을 알 수 없습니다',
        ),
      WAIT,
    );
    expect(within(card('agent')).getByTestId('u5-chart-agent-unpriced-only')).toBeTruthy();
    await user.click(toggleIn(card('model')));
    const table = within(card('model')).getByTestId('u5-share-model');
    expect(within(table).getByTestId('u5-share-name').textContent).toBe('기타(가격 모름)');
    expect(within(table).getByTestId('u5-share-amount').textContent).toBe('가격 모름');
    expect(within(table).getByTestId('u5-share-percent').textContent).toContain('—');
  });

  it('draws the daily toggle once the daily answer is there, also for no days, never on a failure', async () => {
    fake.dailyFail = new ApiClientError('INTERNAL', 500, 'req-500');
    const { unmount } = renderApp('/cost');
    const failedCard = await screen.findByTestId('u5-chart-daily-card', {}, WAIT);
    await within(failedCard).findByTestId('u5-chart-daily-failed', {}, WAIT);
    expect(within(failedCard).queryByTestId('table-view-toggle-button')).toBeNull();
    unmount();
    fake.dailyFail = null;
    const base = fake.daily;
    fake.daily = (q) => {
      const answer = base(q)!;
      return { ...answer, data: { ...answer.data, points: [] } };
    };
    renderApp('/cost');
    const emptyCard = await screen.findByTestId('u5-chart-daily-card', {}, WAIT);
    await within(emptyCard).findByTestId('u5-daily-empty', {}, WAIT);
    await userEvent.click(toggleIn(emptyCard));
    expect(within(emptyCard).getByTestId('u5-chart-daily-table')).toBeTruthy();
  });
});
