// U13 cost charts on the cost screen (BR95.2-BR95.4, BR98.1; AC6.1.1, AC6.1.2, AC6.2.1): the
// lazy chart row over the real U5 ledger answers (test api client, Cloudscape drawn for real):
// two donuts with the total in the middle above the unchanged tables, the three empty states,
// the daily line with [표로 보기] and the clipped line, a failed request or chunk kept to its
// place, and a new daily request for a new period. Made-up records.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CostDaily, Envelope } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend, ApiClientError } from '../../../src/web/api/client.ts';
import { LazyCostCharts } from '../../../src/web/u5-cost/LazyCostCharts.tsx';
import { renderApp, renderWithCatalog } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { costAudit } from '../../u12-dashboard-hero/fixtures/cost-audit.ts';
import { ac331World, CLONE_A, costWorld } from '../../u5-cost/fixtures/cost-builder.ts';
import { makeU5Fake, u5Handlers, type FakeU5 } from '../../u5-cost/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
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
});

const oneIntent = (usd: string | null) =>
  costWorld([
    {
      name: 'shop',
      spaces: {
        default: [
          {
            dirName: '261005-one',
            audit: {
              [CLONE_A]: costAudit([{ at: '2026-10-16T01:00:00Z', stage: 'intent-capture', usd }]),
            },
          },
        ],
      },
    },
  ]);

describe('U13 cost charts', () => {
  it('draws the model and agent donuts with the total in the middle above the unchanged tables (AC6.1.1)', async () => {
    renderApp('/cost');
    const model = await screen.findByTestId('u5-chart-model', {}, { timeout: 5000 });
    expect(within(model).getByRole('heading', { name: '모델별 비중' })).toBeTruthy();
    expect(model.textContent).toContain('$6.28');
    expect(model.textContent).toContain('합계(추정)');
    expect(screen.getByTestId('u5-chart-agent').textContent).toContain('$6.28');
    // The earlier share tables and their test ids stay below (demo scene 5).
    expect(screen.getByTestId('u5-share-model')).toBeTruthy();
    expect(screen.getByTestId('u5-share-agent')).toBeTruthy();
    expect(
      screen.getByTestId('u5-charts').compareDocumentPosition(screen.getByTestId('u5-table')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('shows the earlier reason sentence without any record, and the zero sentence for an empty period (AC6.1.2)', async () => {
    const kiroOnly = await costWorld([
      { name: 'mobile', harnessDirs: ['.kiro'], spaces: { default: [{ dirName: '261014-app' }] } },
    ]);
    install(makeU5Fake(kiroOnly));
    const first = renderApp('/cost');
    expect(
      (await screen.findByTestId('u5-charts-no-record', {}, { timeout: 5000 })).textContent,
    ).toBe('Claude Code 작업이 없어 비용 정보가 없습니다');
    first.unmount();
    install(makeU5Fake(await ac331World()));
    renderApp('/cost?period=custom&from=2020-01-01&to=2020-01-31');
    expect((await screen.findByTestId('u5-charts-zero', {}, { timeout: 5000 })).textContent).toBe(
      '이 기간에는 비용이 없습니다',
    );
    expect(screen.queryByTestId('u5-chart-model')).toBeNull();
  });

  it('says how many costs have an unknown amount when none is known', async () => {
    install(makeU5Fake(await oneIntent(null)));
    renderApp('/cost');
    await waitFor(
      () =>
        expect(screen.getByTestId('u5-charts-unpriced-only').textContent).toBe(
          '이 기간의 비용 1건은 금액을 알 수 없습니다',
        ),
      { timeout: 5000 },
    );
    expect(screen.queryByTestId('u5-chart-model')).toBeNull();
  });

  it('draws the daily line and its table with one row per day (AC6.2.1)', async () => {
    const user = userEvent.setup();
    renderApp('/cost?period=custom&from=2026-10-01&to=2026-10-31');
    const line = await screen.findByTestId('u5-chart-daily', {}, { timeout: 5000 });
    expect(within(line).getByText('날짜별 비용')).toBeTruthy();
    await user.click(screen.getByTestId('u5-chart-daily-toggle'));
    const table = await screen.findByTestId('u5-chart-daily-table');
    expect(within(table).getAllByRole('row')).toHaveLength(31 + 1);
    expect(document.activeElement?.textContent).toBe('날짜별 비용');
    expect(screen.getByTestId('u5-chart-daily-toggle').textContent).toBe('표 닫기');
    expect(fake.dailyGets.at(-1)).toBe('/cost/daily?level=org&from=2026-10-01&to=2026-10-31');
  });

  it('says only the last 366 days are shown for a clipped answer', async () => {
    const base = fake.daily;
    fake.daily = (q) => {
      const answer = base(q) as Envelope<CostDaily>;
      return { ...answer, data: { ...answer.data, clipped: true } };
    };
    renderApp('/cost');
    expect(
      (await screen.findByTestId('u5-chart-daily-clipped', {}, { timeout: 5000 })).textContent,
    ).toBe('최근 366일만 보입니다');
  });

  it('keeps a failed daily request to the line place, with [다시 시도]', async () => {
    const user = userEvent.setup();
    fake.dailyFail = new ApiClientError('INTERNAL', 500, 'req-500');
    renderApp('/cost');
    await screen.findByTestId('u5-chart-daily-failed', {}, { timeout: 5000 });
    expect(screen.getByTestId('u5-chart-model')).toBeTruthy();
    expect(screen.getByTestId('u5-total')).toBeTruthy();
    fake.dailyFail = null;
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(await screen.findByTestId('u5-chart-daily')).toBeTruthy();
  });

  it('keeps a chunk that cannot load to its place and loads it again on [다시 시도]', async () => {
    const user = userEvent.setup();
    let fail = true;
    const load = () =>
      fail
        ? Promise.reject(new Error('chunk'))
        : Promise.resolve({ default: () => <div data-testid="charts-stub">ok</div> });
    const summary = (await fake.summary(new URLSearchParams('level=org')))!.data;
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderWithCatalog(
      <LazyCostCharts
        summary={summary}
        level="org"
        period={{ from: null, to: null }}
        load={load as never}
      />,
    );
    expect((await screen.findByTestId('u5-charts-failed')).textContent).toBe('불러오지 못함');
    fail = false;
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(await screen.findByTestId('charts-stub')).toBeTruthy();
  });

  it('asks for the daily line again when the period changes', async () => {
    const user = userEvent.setup();
    renderApp('/cost');
    await screen.findByTestId('u5-chart-daily', {}, { timeout: 5000 });
    expect(fake.dailyGets.at(-1)).toBe('/cost/daily?level=org');
    await user.click(within(screen.getByTestId('u5-period')).getByText('이번 달'));
    await waitFor(() =>
      expect(fake.dailyGets.at(-1)).toMatch(/^\/cost\/daily\?level=org&from=\d{4}-\d{2}-01&to=/),
    );
  });
});
