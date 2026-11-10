// Intent list filters (W15; BR21.1, BR21.2, AC2.6.1-AC2.6.3).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { parseFilters } from '../../../src/web/u3-hierarchy-people/IntentListPage.tsx';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { fakeHandlers, makeFake, summaries, type FakeU3 } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU3;
beforeEach(() => {
  fake = makeFake();
  const handlers = fakeHandlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const names = () => screen.queryAllByTestId('u3-intent-name-link').map((a) => a.textContent);

async function choose(testId: string, label: string) {
  const user = userEvent.setup();
  await user.click(within(screen.getByTestId(testId)).getByRole('button'));
  await user.click(await screen.findByRole('option', { name: label }));
}

describe('intent list filters', () => {
  it('keeps the chosen conditions in the address query (BR21.2)', async () => {
    renderApp('/intents');
    await waitFor(() => expect(names()).toHaveLength(6));
    await choose('filter-status', '진행 중');
    await waitFor(() => expect(window.location.search).toBe('?status=in-flight'));
    await waitFor(() => expect(names()).toHaveLength(4));
    await choose('filter-scope', 'feature');
    await waitFor(() =>
      expect(new URLSearchParams(window.location.search).get('scope')).toBe('feature'),
    );
    expect(fake.gets.at(-1)).toContain('status=in-flight');
    expect(
      parseFilters(new URLSearchParams('status=bogus&from=2026-1-1&orgKey=x')).filters,
    ).toEqual({ orgKey: 'x' });
  });

  it('offers only the values of the current snapshot as choices (facets)', async () => {
    const user = userEvent.setup();
    renderApp('/intents');
    await waitFor(() => expect(fake.gets).toContain('/intents/facets'));
    await user.click(within(screen.getByTestId('filter-org')).getByRole('button'));
    const options = (await screen.findAllByRole('option')).map((o) => o.textContent);
    // The selected "All" option also carries Cloudscape's hidden "selected" text.
    expect(options[0]).toContain('전체');
    expect(options.slice(1)).toEqual(['demo-data', 'demo-platform']);
  });

  it('pages by 20 and says "48개 중 1~20" (AC2.6.2)', async () => {
    fake.intents = Array.from({ length: 48 }, (_, i) => ({
      ...summaries()[0]!,
      intentKey: `k-${i}`,
      label: `i-${i}`,
    }));
    renderApp('/intents');
    expect((await screen.findByTestId('u3-intent-range')).textContent).toBe('48개 중 1~20');
    expect(names()).toHaveLength(20);
    renderApp('/intents?page=3');
    await waitFor(() =>
      expect(screen.getAllByTestId('u3-intent-range').map((r) => r.textContent)).toContain(
        '48개 중 41~48',
      ),
    );
  });

  it('says nothing matches and offers to clear the filters (AC2.6.3)', async () => {
    const user = userEvent.setup();
    renderApp(`/intents?orgKey=${encodeURIComponent('github.com/nobody')}`);
    const empty = await screen.findByTestId('u3-intent-empty');
    expect(empty.textContent).toContain('조건에 맞는 인텐트가 없습니다');
    // U28 (BR263.4): [Clear filters] moved into the empty-state kit as its action button
    // (`empty-state-action`); `u3-intent-clear` stays only on the line shown before the kit loads.
    await user.click(await within(empty).findByTestId('empty-state-action'));
    await waitFor(() => expect(window.location.search).toBe(''));
    await waitFor(() => expect(names()).toHaveLength(6));
  });

  it('shows a field error and sends no request when the start date range is reversed (BR21.1)', async () => {
    renderApp('/intents?from=2026-10-20&to=2026-10-01');
    expect(await screen.findByText('시작일 범위의 처음이 끝보다 늦습니다')).toBeTruthy();
    await waitFor(() => expect(fake.gets).toContain('/intents/facets'));
    expect(fake.gets.filter((p) => p.startsWith('/intents?'))).toEqual([]);
  });

  it('offers a way back to page 1 for a page past the last one (BR21.1)', async () => {
    const user = userEvent.setup();
    renderApp('/intents?status=complete&page=9');
    const beyond = await screen.findByTestId('u3-intent-beyond');
    await user.click(within(beyond).getByTestId('u3-intent-first-page'));
    await waitFor(() => expect(window.location.search).toBe('?status=complete'));
    await waitFor(() => expect(names()).toHaveLength(2));
  });
});
