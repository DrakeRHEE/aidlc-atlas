// U26 before-tracing list row (BR242.1-BR242.4, BR243.2; AC6.1.1-AC6.1.3, AC6.3.1, AC6.3.3;
// NFR8.261): the neutral badge "도입 전" / "Before tracing" leads in front of the intent name,
// the three ratio cells show the plain ratio in secondary text with no progress bar, the broken
// cell shows the count in secondary text (shown, not hidden), no other wording is added, the
// other states draw exactly as before, and the expanded detail of a before-tracing row keeps
// the gauges and the broken count. Server values are made up and shown as sent.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import { loadRegistrations, type Lang } from '../../../src/web/app-shell/registry.ts';
import { fetchTrace, fetchTraceList } from '../../../src/web/u9-traceability/api.ts';
import type { TraceListRow } from '../../../src/shared/contracts/index.ts';
import { env, fr, listRow, nfr, shellHandlers, view } from '../../u9-traceability/web/helpers.tsx';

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
  vi.mocked(fetchTrace).mockReset();
  vi.mocked(fetchTraceList).mockReset();
});

/** A made-up completed intent with trace records but no code-generation file. */
const beforeRow = (extra: Partial<TraceListRow> = {}): TraceListRow =>
  listRow({
    intentKey: 'k-before',
    label: 'made-up-kit',
    completed: true,
    topFr: fr(0, 8),
    subFr: fr(0, 40),
    nfrMet: nfr(1, 4),
    brokenCount: 37,
    traceState: 'before-tracing',
    ...extra,
  });

async function openList(rows: TraceListRow[], lang: Lang = 'ko') {
  vi.mocked(fetchTraceList).mockResolvedValue(env(rows));
  if (lang === 'en') {
    // The app follows the stored language setting, so the fake /settings answers English.
    const handlers = shellHandlers({ snapshotId: 'snap-1' });
    vi.mocked(apiGet).mockImplementation((async (path: string) => {
      const answer = await handlers.apiGet(path);
      return path === '/settings'
        ? { ...answer, data: { ...(answer.data as object), language: 'en' } }
        : answer;
    }) as typeof apiGet);
  }
  window.history.pushState(null, '', '/trace');
  render(<App registrations={loadRegistrations()} lang={lang} />);
  await screen.findByTestId('u9-list-table');
  await waitFor(() => expect(bodyRows()).toHaveLength(rows.length));
}

const bodyRows = () => within(screen.getByTestId('u9-list-table')).getAllByRole('row').slice(1);
// cells: toggle, context, top FR, sub FR, NFR, broken (the intent column is the row header)
const cellsOf = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .map((c) => c.textContent);
const headerOf = (row: HTMLElement) => within(row).getByRole('rowheader');
const isSecondary = (el: Element) => /color-text-body-secondary/.test(el.className);

describe('U26 before-tracing list row (BR242)', () => {
  it('leads with the badge in front of the intent name (AC6.1.1, BR242.1)', async () => {
    await openList([beforeRow()]);
    const [row] = bodyRows();
    const header = headerOf(row!);
    const badge = within(header).getByTestId('u26-before-badge');
    const link = within(header).getByTestId('u9-list-link');
    expect(badge.textContent).toBe('도입 전');
    // The badge comes before the name in reading order, and before every ratio and count.
    expect(badge.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const firstRatio = within(row!).getAllByTestId('u26-before-ratio')[0]!;
    expect(
      badge.compareDocumentPosition(firstRatio) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(link.textContent).toBe('made-up-kit');
  });

  it('shows the ratios as secondary text with no bar and the broken count as secondary text (AC6.1.2, BR242.2)', async () => {
    await openList([beforeRow()]);
    const [row] = bodyRows();
    expect(cellsOf(row!).slice(2)).toEqual(['0/8', '0/40', '1/4', '37']);
    const ratios = within(row!).getAllByTestId('u26-before-ratio');
    expect(ratios.map((r) => r.textContent)).toEqual(['0/8', '0/40', '1/4']);
    for (const r of ratios) expect(isSecondary(r)).toBe(true);
    expect(within(row!).queryByRole('progressbar')).toBeNull();
    const brokenCell = within(row!).getByTestId('u26-before-broken');
    expect(brokenCell.textContent).toBe('37'); // shown, not hidden (FR6.3)
    expect(isSecondary(brokenCell)).toBe(true);
    expect(/text-status-error/.test(brokenCell.className)).toBe(false);
  });

  it('keeps the ratio from being the main mark: name and badge lead, the ratios are secondary (AC6.1.3)', async () => {
    await openList([beforeRow()]);
    const [row] = bodyRows();
    const header = headerOf(row!);
    expect(within(header).getByTestId('u26-before-badge')).toBeTruthy();
    expect(within(header).getByTestId('u9-list-link').textContent).toBe('made-up-kit');
    // No ratio text in the row header, and every ratio sits in secondary text.
    expect(header.textContent).not.toMatch(/\d+\/\d+/);
    const ratioCells = within(row!).getAllByRole('cell').slice(2, 5);
    for (const cell of ratioCells) {
      expect(within(cell).getByTestId('u26-before-ratio')).toBeTruthy();
    }
  });

  it('adds no other wording than the badge (BR242.3)', async () => {
    await openList([beforeRow()]);
    const [row] = bodyRows();
    // The row header is badge + name + the existing completed mark - nothing else.
    expect(headerOf(row!).textContent).toBe('도입 전made-up-kit✓ 완료');
    expect(row!.textContent).not.toContain('추적 기록');
  });

  it('writes the badge in English as "Before tracing" (NFR8.261)', async () => {
    await openList([beforeRow()], 'en');
    const [row] = bodyRows();
    expect(within(headerOf(row!)).getByTestId('u26-before-badge').textContent).toBe(
      'Before tracing',
    );
    expect(headerOf(row!).textContent).toBe('Before tracingmade-up-kit✓ Complete');
  });

  it('draws traced, not-yet and none rows exactly as before (AC6.3.1, AC6.3.3, BR242.4)', async () => {
    await openList([
      beforeRow(),
      listRow({
        intentKey: 'k-traced',
        label: 'orders',
        completed: true,
        traceState: 'traced',
        brokenCount: 12, // a completed intent with real breaks
      }),
      listRow({ intentKey: 'k-notyet', label: 'refund', traceState: 'not-yet', brokenCount: 1 }),
      listRow({
        intentKey: 'k-none',
        label: 'checkout',
        hasTrace: false,
        traceState: 'none',
        topFr: undefined,
        subFr: undefined,
        nfrMet: undefined,
      }),
    ]);
    const [, traced, notYet, none] = bodyRows();
    for (const row of [traced, notYet, none]) {
      expect(within(row!).queryByTestId('u26-before-badge')).toBeNull();
      expect(within(row!).queryByTestId('u26-before-ratio')).toBeNull();
      expect(within(row!).queryByTestId('u26-before-broken')).toBeNull();
    }
    // traced: ratios, the NFR gauge and the plain broken count (as U9/U20 draw it). U38
    // (BR384.5): the NFR ProgressBar is the one-line GaugeCell, a named meter.
    expect(cellsOf(traced!).slice(2, 4)).toEqual(['1/2', '3/4']);
    expect(within(traced!).getByRole('meter')).toBeTruthy();
    expect(cellsOf(traced!)[5]).toBe('12');
    expect(headerOf(traced!).textContent).toBe('orders✓ 완료');
    // U38 (BR384.4): not-yet and none say their reason once (the badge beside the name) and
    // their four value cells are the empty mark.
    const EMPTY = '—값 없음';
    expect(cellsOf(notYet!).slice(2)).toEqual([EMPTY, EMPTY, EMPTY, EMPTY]);
    expect(cellsOf(none!).slice(2)).toEqual([EMPTY, EMPTY, EMPTY, EMPTY]);
  });

  it('keeps the expanded detail of a before-tracing row: gauges and broken count stay (BR243.2)', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(
      env(view({ intentKey: 'k-before', traceState: 'before-tracing' })),
    );
    await openList([beforeRow()]);
    // Keyboard and click behaviour unchanged: the toggle still opens the detail.
    fireEvent.click(screen.getByTestId('u20-row-toggle'));
    const region = await screen.findByTestId('u20-trace-detail');
    expect(await within(region).findByTestId('u20-detail-gauges')).toBeTruthy();
    expect(within(region).getByTestId('u20-detail-broken').textContent).toBe('끊김 2');
    expect(within(region).queryByTestId('u20-detail-not-yet')).toBeNull();
    expect(within(region).queryByTestId('u26-before-badge')).toBeNull();
    expect(screen.getByTestId('u20-row-toggle').getAttribute('aria-expanded')).toBe('true');
  });
});
