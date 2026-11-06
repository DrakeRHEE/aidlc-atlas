// U9 TraceListPage (BR93.4; AC1.4.1, AC1.4.2): the columns and the "추적 정보 없음" row, 50 rows
// a page, a row click and the intent link opening /intents/<key>?tab=trace, "✓ 완료", the NFR
// Met ProgressBar with its value text, and the error with [다시 시도]. The app is drawn at /trace
// (menu "추적") with the registrations; the u9 api module answers.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { fetchTraceList } from '../../../src/web/u9-traceability/api.ts';
import { env, failure, listRow, shellHandlers } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});
vi.mock('../../../src/web/u9-traceability/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/u9-traceability/api.ts')>();
  return { ...actual, fetchTrace: vi.fn(), fetchTraceNodes: vi.fn(), fetchTraceList: vi.fn() };
});

beforeEach(() => {
  const handlers = shellHandlers({ snapshotId: 'snap-1' });
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
  vi.mocked(fetchTraceList).mockReset();
});

function openList() {
  window.history.pushState(null, '', '/trace');
  render(<App registrations={loadRegistrations()} />);
  return screen.findByTestId('u9-list-table');
}

const bodyRows = () => within(screen.getByTestId('u9-list-table')).getAllByRole('row').slice(1);

describe('U9 TraceListPage', () => {
  it('shows a row per intent with its context, ratios and broken links; no-trace rows say so (AC1.4.1)', async () => {
    vi.mocked(fetchTraceList).mockResolvedValue(
      env([
        listRow({ label: 'order-export', brokenCount: 2 }),
        listRow({
          intentKey: 'k-none',
          label: 'tax-rules',
          orgName: null,
          hasTrace: false,
          topFr: undefined,
          subFr: undefined,
          nfrMet: undefined,
        }),
      ]),
    );
    await openList();
    await waitFor(() => expect(bodyRows()).toHaveLength(2));
    // The intent column is the row header; the cells are context, top FR, sub FR, NFR, broken.
    const [first, second] = bodyRows().map((r) =>
      within(r)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    );
    expect(first?.slice(0, 2)).toEqual(['demo-x · shop · default', '1/2']);
    expect(first?.[2]).toBe('3/4');
    expect(first?.[4]).toBe('2');
    expect(second).toEqual([
      '미분류 · shop · default',
      '추적 정보 없음',
      '추적 정보 없음',
      '추적 정보 없음',
      '추적 정보 없음',
    ]);
    // The menu item "추적" (FR1.6).
    expect(
      within(screen.getByTestId('shell-navigation'))
        .getByRole('link', { name: '추적' })
        .getAttribute('href'),
    ).toBe('/trace');
  });

  it('splits the rows into pages of 50 in the server order', async () => {
    const rows = Array.from({ length: 120 }, (_, i) =>
      listRow({ intentKey: `k-${i}`, label: `intent-${String(i).padStart(3, '0')}` }),
    );
    vi.mocked(fetchTraceList).mockResolvedValue(env(rows));
    await openList();
    await waitFor(() => expect(bodyRows()).toHaveLength(50));
    expect(within(bodyRows()[0]!).getByTestId('u9-list-link').textContent).toBe('intent-000');
    fireEvent.click(screen.getByRole('button', { name: '3 쪽' }));
    await waitFor(() => expect(bodyRows()).toHaveLength(20));
    expect(within(bodyRows()[0]!).getByTestId('u9-list-link').textContent).toBe('intent-100');
  });

  it('opens the intent trace tab from a row click and from the intent link (AC1.4.2)', async () => {
    vi.mocked(fetchTraceList).mockResolvedValue(
      env([listRow({ intentKey: 'org/p/s/261101-a', label: 'a' })]),
    );
    await openList();
    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    const href = `/intents/${encodeURIComponent('org/p/s/261101-a')}?tab=trace`;
    expect(within(bodyRows()[0]!).getByTestId('u9-list-link').getAttribute('href')).toBe(href);
    fireEvent.click(within(bodyRows()[0]!).getAllByRole('cell')[4]!);
    await waitFor(() => expect(window.location.pathname + window.location.search).toBe(href));
    window.history.pushState(null, '', '/trace');
    window.dispatchEvent(new PopStateEvent('popstate'));
    const link = await screen.findByTestId('u9-list-link');
    fireEvent.click(link);
    await waitFor(() => expect(window.location.pathname + window.location.search).toBe(href));
  });

  it('marks a complete intent with "✓ 완료"', async () => {
    vi.mocked(fetchTraceList).mockResolvedValue(
      env([listRow({ completed: true }), listRow({ intentKey: 'k2', label: 'b' })]),
    );
    await openList();
    await waitFor(() => expect(bodyRows()).toHaveLength(2));
    expect(screen.getAllByTestId('u9-list-completed').map((c) => c.textContent)).toEqual([
      '✓ 완료',
    ]);
  });

  it('draws NFR Met as a ProgressBar with its value text', async () => {
    vi.mocked(fetchTraceList).mockResolvedValue(
      env([
        listRow({
          nfrMet: {
            numerator: 3,
            denominator: 4,
            notMet: 1,
            unverified: 0,
            notApplicable: 0,
            unknown: 0,
          },
        }),
      ]),
    );
    await openList();
    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    const bar = within(bodyRows()[0]!).getByRole('progressbar') as HTMLProgressElement;
    expect(bar.value).toBe(75);
    const cell = within(bodyRows()[0]!).getAllByRole('cell')[3]!;
    expect(cell.textContent).toContain('3/4');
    expect(cell.textContent).toContain('75%');
  });

  it('shows an error with [다시 시도] and the rows after a successful retry', async () => {
    vi.mocked(fetchTraceList)
      .mockRejectedValueOnce(failure())
      .mockResolvedValue(env([listRow()]));
    window.history.pushState(null, '', '/trace');
    render(<App registrations={loadRegistrations()} />);
    fireEvent.click(await screen.findByTestId('u9-list-retry'));
    await screen.findByTestId('u9-list-table');
    await waitFor(() => expect(bodyRows()).toHaveLength(1));
  });
});
