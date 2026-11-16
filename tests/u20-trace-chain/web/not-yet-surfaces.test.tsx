// U20 per-surface not-yet display (BR124.4-BR124.5; AC7.3.1-AC7.3.4; FD section 2 table):
// list ratio columns say "아직 추적 전" and the broken column is empty; the expanded area shows
// the waiting message instead of the gauges and no broken count while the tree nodes render
// unchanged; TraceTab shows the message in the gauges' place and drops the broken badge;
// TraceSummaryLine's value row carries the waiting wording without the broken term, link kept.
// Every other state keeps today's rendering; server values are shown as sent - display only.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { fetchTrace, fetchTraceList } from '../../../src/web/u9-traceability/api.ts';
import { TraceSummaryLine } from '../../../src/web/u9-traceability/TraceSummaryLine.tsx';
import { TraceTab } from '../../../src/web/u9-traceability/TraceTab.tsx';
import {
  env,
  listRow,
  renderInShell,
  shellHandlers,
  view,
} from '../../u9-traceability/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});
vi.mock('../../../src/web/u9-traceability/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/u9-traceability/api.ts')>();
  return { ...actual, fetchTrace: vi.fn(), fetchTraceNodes: vi.fn(), fetchTraceList: vi.fn() };
});

const KEY = 'github.com/demo-x/shop/default/261101-sample';
const WAITING = '아직 추적 전 — 코드 생성이 시작되면 사슬이 채워집니다';

beforeEach(() => {
  const handlers = shellHandlers({ snapshotId: 'snap-1' });
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
  vi.mocked(fetchTrace).mockReset();
  vi.mocked(fetchTraceList).mockReset();
});

const bodyRows = () => within(screen.getByTestId('u9-list-table')).getAllByRole('row').slice(1);
const cellsOf = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .map((c) => c.textContent);

describe('U20 not-yet on the list columns (AC7.3.1)', () => {
  it('says "아직 추적 전" in the three ratio columns and leaves the broken column empty; other states unchanged', async () => {
    vi.mocked(fetchTraceList).mockResolvedValue(
      env([
        listRow({ intentKey: 'k-notyet', label: 'refund', traceState: 'not-yet', brokenCount: 1 }),
        listRow({ intentKey: 'k-traced', label: 'orders', traceState: 'traced', brokenCount: 2 }),
        listRow({
          intentKey: 'k-none',
          label: 'checkout',
          hasTrace: false,
          traceState: 'none',
          topFr: undefined,
          subFr: undefined,
          nfrMet: undefined,
        }),
      ]),
    );
    window.history.pushState(null, '', '/trace');
    render(<App registrations={loadRegistrations()} />);
    await screen.findByTestId('u9-list-table');
    await waitFor(() => expect(bodyRows()).toHaveLength(3));
    // cells: toggle, context, top FR, sub FR, NFR, broken
    const [notYet, traced, none] = bodyRows().map(cellsOf);
    // U38 (BR384.4, AC6.4.2): the reason ("아직 추적 전" / "추적 정보 없음") is said once, by the
    // badge beside the name (tests/u38-shared-components/web/tables.test.tsx), and the four
    // value cells are the empty mark "—" (read "값 없음") - they repeated the reason before.
    const EMPTY = '—값 없음';
    expect(notYet?.slice(2)).toEqual([EMPTY, EMPTY, EMPTY, EMPTY]);
    expect(traced?.[2]).toBe('1/2'); // AC7.3.2-style: traced keeps the ratios
    expect(traced?.[5]).toBe('2'); // ... and its broken count
    expect(none?.slice(2)).toEqual([EMPTY, EMPTY, EMPTY, EMPTY]);
  });
});

describe('U20 not-yet in the expanded area (AC7.3.1, BR124.4)', () => {
  it('shows the waiting message instead of the gauges, hides the broken count, keeps the link and the tree', async () => {
    vi.mocked(fetchTraceList).mockResolvedValue(
      env([listRow({ intentKey: 'k-notyet', label: 'refund', traceState: 'not-yet' })]),
    );
    vi.mocked(fetchTrace).mockResolvedValue(
      env(view({ intentKey: 'k-notyet', traceState: 'not-yet' })),
    );
    window.history.pushState(null, '', '/trace');
    render(<App registrations={loadRegistrations()} />);
    await screen.findByTestId('u9-list-table');
    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    fireEvent.click(screen.getByTestId('u20-row-toggle'));
    const region = await screen.findByTestId('u20-trace-detail');
    expect((await within(region).findByTestId('u20-detail-not-yet')).textContent).toBe(WAITING);
    expect(within(region).queryByTestId('u20-detail-gauges')).toBeNull();
    expect(within(region).queryByTestId('u20-detail-broken')).toBeNull();
    expect(within(region).getByTestId('u20-detail-link')).toBeTruthy();
    // The tree nodes render unchanged - node statuses are not counts (FD section 2 table).
    expect(within(region).getAllByTestId('u9-trace-row').length).toBeGreaterThan(0);
  });
});

describe('U20 not-yet on TraceTab (BR124.5)', () => {
  const renderTab = () =>
    renderInShell(<TraceTab slotId="intent.detail.trace" context={{ intentKey: KEY }} />);
  const badgeTexts = () =>
    within(screen.getByTestId('u9-trace-badges'))
      .getAllByTestId('status-badge-text')
      .map((b) => b.textContent);

  it('shows the message in the gauges place and drops the broken badge; the tree stays', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(env(view({ traceState: 'not-yet' })));
    renderTab();
    const tab = await screen.findByTestId('u9-trace-tab');
    expect(within(tab).getByTestId('u9-trace-not-yet').textContent).toBe(WAITING);
    expect(within(tab).queryByTestId('u9-trace-gauges')).toBeNull();
    expect(badgeTexts()).toEqual([
      '해당 없음 1',
      '진행 중 0',
      '판정할 수 없음 0',
      '충족 안 됨 1',
      '확인 안 됨 1',
      'NFR 해당 없음 1',
      // U37 (BR375.3): the warning sign is the badge's status icon, no longer in the text.
      '읽기 문제 0',
    ]);
    expect(within(tab).getByRole('tree')).toBeTruthy();
  });

  it('keeps today rendering for a traced view - gauges and the broken badge stay (AC7.3.2)', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(env(view({ traceState: 'traced' })));
    renderTab();
    const tab = await screen.findByTestId('u9-trace-tab');
    expect(within(tab).getByTestId('u9-trace-gauges')).toBeTruthy();
    expect(within(tab).queryByTestId('u9-trace-not-yet')).toBeNull();
    expect(badgeTexts()).toContain('끊김 2');
  });
});

describe('U20 not-yet on TraceSummaryLine (BR124.5)', () => {
  const draw = () =>
    renderInShell(
      <TraceSummaryLine slotId="intent.detail.traceSummary" context={{ intentKey: KEY }} />,
    );

  it('writes the waiting wording without the broken term and keeps the link', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(env(view({ traceState: 'not-yet' })));
    draw();
    // U40 (BR402.4): the top FR ratio is the cell number, the waiting wording its line.
    expect((await screen.findByTestId('u9-summary-text')).textContent).toBe(
      '하위 FR 4/7 · NFR Met 3/6 · 아직 추적 전',
    );
    expect(screen.getByTestId('u9-summary-top').textContent).toBe('2/3');
    expect(screen.getByTestId('u9-summary-text').textContent).not.toContain('끊김');
    expect(screen.getByTestId('u9-summary-link')).toBeTruthy();
  });

  it('keeps today wording for a traced view', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(env(view({ traceState: 'traced' })));
    draw();
    expect((await screen.findByTestId('u9-summary-text')).textContent).toBe(
      '하위 FR 4/7 · NFR Met 3/6 · 끊김 2',
    );
    expect(screen.getByTestId('u9-summary-top').textContent).toBe('2/3');
  });
});
