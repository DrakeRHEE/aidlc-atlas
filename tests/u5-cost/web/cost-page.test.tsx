// Cost screen (W24; AC3.3.1, AC3.3.3, AC3.4.1-AC3.4.3, BR41.1-BR41.5, NFR2.30, NFR7.12).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CostSummary, Envelope } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { ac331World, CLONE_A, CLONE_B, costWorld, readFixture } from '../fixtures/cost-builder.ts';
import { ledgerSummary, makeU5Fake, u5Handlers, type FakeU5 } from './helpers.ts';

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

const text = (id: string) => screen.getByTestId(id).textContent;

// U41 (BR414.1): the share tables are the "표로 보기" view of their share containers; the tests
// switch the container first, then read the same table and test ids as before.
async function showShareTable(side: 'model' | 'agent'): Promise<HTMLElement> {
  const card = await screen.findByTestId(`u5-share-${side}-card`);
  await userEvent.click(within(card).getByTestId('table-view-toggle-button'));
  return within(card).findByTestId(`u5-share-${side}`);
}

describe('cost screen', () => {
  it('shows the total with the estimate line: $6.28* and one exclusion (AC3.3.1, BR41.2)', async () => {
    renderApp('/cost');
    await screen.findByTestId('u5-total');
    expect(text('u5-total')).toBe('$6.28* (추정치)');
    expect(text('u5-estimate-line')).toBe(
      '* 추정치 · Claude Code 작업만 · 1건 제외 (다른 하니스 1)',
    );
    expect(fake.gets[0]).toBe('/cost/summary?level=org');
  });

  it('draws the table, the ranking and the share bars (AC3.4.1)', async () => {
    renderApp('/cost');
    await screen.findByTestId('u5-ranking');
    const table = screen.getByTestId('u5-table');
    expect(
      within(table)
        .getAllByTestId('u5-table-link')
        .map((l) => l.textContent),
    ).toEqual(['demo-sample']);
    expect(
      within(screen.getByTestId('u5-ranking'))
        .getAllByTestId('u5-ranking-link')
        .map((l) => [l.textContent, l.getAttribute('href')]),
    ).toEqual([
      [
        'checkout',
        `/intents/${encodeURIComponent('github.com/demo-sample/shop/default/261005-checkout')}`,
      ],
      [
        'search',
        `/intents/${encodeURIComponent('github.com/demo-sample/shop/default/261012-search')}`,
      ],
    ]);
    const agents = await showShareTable('agent');
    expect(
      within(agents)
        .getAllByTestId('u5-share-name')
        .map((n) => n.textContent),
    ).toEqual(['주 대화', 'aidlc-product-lead-agent']);
    expect(within(await showShareTable('model')).getAllByTestId('u5-share-bar')).toHaveLength(2);
  });

  it('writes the amount and the percent beside every bar (AC3.4.2)', async () => {
    renderApp('/cost');
    const models = await showShareTable('model');
    expect(
      within(models)
        .getAllByTestId('u5-share-amount')
        .map((a) => a.textContent),
    ).toEqual(['$5.85* (추정치)', '$0.42* (추정치)']);
    expect(
      within(models)
        .getAllByTestId('u5-share-percent')
        .map((a) => a.textContent),
    ).toEqual(['93.3%', '6.7%']);
    const bars = within(models).getAllByTestId('u5-share-bar');
    expect(bars.map((b) => b.style.inlineSize)).toEqual(['93.3%', '6.7%']);
    expect(bars[0]!.parentElement!.getAttribute('aria-hidden')).toBe('true');
  });

  it('tells "no Claude Code work" from "no cost in this period" (AC3.4.3, BR41.5)', async () => {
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
    const { unmount } = renderApp('/cost');
    expect((await screen.findByTestId('u5-empty-no-claude')).textContent).toBe(
      'Claude Code 작업이 없어 비용 정보가 없습니다',
    );
    expect(text('u5-estimate-line')).toContain('1건 제외');
    expect(screen.queryByTestId('u5-ranking')).toBeNull();
    unmount();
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
    expect((await screen.findByTestId('u5-empty-period')).textContent).toBe(
      '이 기간에는 비용이 없습니다',
    );
    expect(text('u5-total')).toBe('$0.00* (추정치)');
    expect(screen.queryByTestId('u5-share-model')).toBeNull();
    expect(fake.gets.at(-1)).toBe('/cost/summary?level=org&from=2026-10-01&to=2026-10-31');
  });

  it('shows the rounding difference under the share tables (AC3.3.3, BR39.2)', async () => {
    renderApp('/cost');
    await showShareTable('model');
    expect((await screen.findByTestId('u5-share-model-diff')).textContent).toBe(
      '반올림 차이 $0.01',
    );
    await showShareTable('agent');
    expect(text('u5-share-agent-diff')).toBe('반올림 차이 $0.01');
    expect(text('u5-footnotes')).toContain('같은 단계를 다시 끝내면');
  });

  it('keeps period and scope in the address and clears the choices below a changed one (BR41.1)', async () => {
    const platform = await costWorld([
      {
        name: 'orders',
        org: 'demo-platform',
        spaces: {
          default: [
            { dirName: '261005-checkout', audit: { [CLONE_A]: readFixture('rounding-4-76.md') } },
          ],
        },
      },
    ]);
    install(makeU5Fake(platform));
    const user = userEvent.setup();
    renderApp(
      `/cost?orgKey=${encodeURIComponent('github.com/demo-platform')}&projectKey=${encodeURIComponent('github.com/demo-platform/orders')}`,
    );
    await screen.findByTestId('u5-total');
    expect(fake.gets.at(-1)).toBe(
      `/cost/summary?level=project&key=${encodeURIComponent('github.com/demo-platform/orders')}`,
    );
    await user.click(within(screen.getByTestId('u5-scope-org')).getByRole('button'));
    await user.click(await screen.findByRole('option', { name: 'demo-data' }));
    await waitFor(() => expect(window.location.search).toBe('?orgKey=github.com%2Fdemo-data'));
    await user.click(within(screen.getByTestId('u5-period')).getByText('이번 달'));
    await waitFor(() => expect(window.location.search).toContain('period=thisMonth'));
    await waitFor(() =>
      expect(fake.gets.at(-1)).toMatch(/&from=\d{4}-\d{2}-01&to=\d{4}-\d{2}-\d{2}$/),
    );
    expect(text('u5-period-text')).toMatch(
      /^기간: \d{4}-\d{2}-01 ~ \d{4}-\d{2}-\d{2} · 시간대 Asia\/Seoul$/,
    );
  });

  it('draws a model name with markup as text (NFR2.30)', async () => {
    const world = await ac331World();
    const real = ledgerSummary(world);
    install({
      ...makeU5Fake(world),
      summary: (q) => {
        const answer = real(q)!;
        const data: CostSummary = {
          ...answer.data,
          byModel: [
            {
              name: '<img src=x onerror=alert(1)>',
              usd: '6.27',
              percent: 100,
              partlyUnpriced: false,
            },
          ],
        };
        return { ...answer, data } as Envelope<CostSummary>;
      },
    });
    renderApp('/cost');
    const models = await showShareTable('model');
    expect(within(models).getByTestId('u5-share-name').textContent).toBe(
      '<img src=x onerror=alert(1)>',
    );
    expect(models.querySelector('img')).toBeNull();
  });

  it('reads "(추정치)" in the accessibility tree after every amount (NFR7.12)', async () => {
    renderApp('/cost');
    await screen.findByTestId('u5-ranking');
    expect(screen.getAllByRole('cell', { name: '$4.76* (추정치)' }).length).toBeGreaterThan(0);
    // U41 (BR415.1): the context is the intent cell's secondary line, so it follows the name.
    expect(screen.getAllByRole('rowheader', { name: /^checkout/ })).toHaveLength(1);
    const hidden = within(screen.getByTestId('u5-total')).getByText('(추정치)');
    expect(hidden.style.position).toBe('absolute');
    expect(hidden.style.display).not.toBe('none');
  });

  it('shows a picked organization without intents as an empty scope, a typed unknown key as not found (review R-01)', async () => {
    // The U3 fake lists demo-data; the cost world has no intent there, so the server says 404.
    const { unmount } = renderApp(`/cost?orgKey=${encodeURIComponent('github.com/demo-data')}`);
    expect((await screen.findByTestId('u5-empty-scope')).textContent).toBe(
      '이 범위에는 아직 인텐트가 없어 비용이 없습니다',
    );
    expect(text('u5-total')).toBe('$0.00* (추정치)');
    expect(screen.queryByTestId('u5-not-found')).toBeNull();
    expect(fake.gets.at(-1)).toBe(
      `/cost/summary?level=org&key=${encodeURIComponent('github.com/demo-data')}`,
    );
    unmount();
    renderApp(`/cost?orgKey=${encodeURIComponent('github.com/typed-nowhere')}`);
    expect((await screen.findByTestId('u5-not-found')).textContent).toContain('찾을 수 없습니다.');
    expect(screen.queryByTestId('u5-empty-scope')).toBeNull();
  });
});
