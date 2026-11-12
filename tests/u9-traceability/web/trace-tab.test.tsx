// U9 TraceTab (BR93.1, BR93.2; AC1.1.1, AC1.1.3, AC1.3.4, AC1.3.6; NFR6.34, NFR6.35): gauge
// numbers as text, "코드·시험 연결" on the FR side and never "시험 통과", the badge row counts,
// the read issue box (absent at 0), "추적 정보 없음" without an error notice, the error with
// [다시 시도], a new snapshot asking C15 again with the open rows kept and a 404 row closed, and
// the empty gauge state.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { fetchTrace, fetchTraceNodes } from '../../../src/web/u9-traceability/api.ts';
import { TraceTab } from '../../../src/web/u9-traceability/TraceTab.tsx';
import {
  env,
  failure,
  fr,
  newSnapshot,
  node,
  nfr,
  notFound,
  pageOf,
  renderInShell,
  shellHandlers,
  view,
} from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});
vi.mock('../../../src/web/u9-traceability/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/u9-traceability/api.ts')>();
  return { ...actual, fetchTrace: vi.fn(), fetchTraceNodes: vi.fn(), fetchTraceList: vi.fn() };
});

const status = { snapshotId: 'snap-1' };
beforeEach(() => {
  status.snapshotId = 'snap-1';
  const handlers = shellHandlers(status);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
  vi.mocked(fetchTrace).mockReset();
  vi.mocked(fetchTraceNodes).mockReset();
});

const KEY = 'github.com/demo-x/shop/default/261101-sample';
const renderTab = () =>
  renderInShell(<TraceTab slotId="intent.detail.trace" context={{ intentKey: KEY }} />);
const tab = () => screen.findByTestId('u9-trace-tab');

describe('U9 TraceTab', () => {
  it('shows the three gauges with their numbers as text (AC1.1.1)', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(
      env(
        view({
          gauges: {
            topFr: fr(15, 16),
            subFr: fr(66, 67),
            nfr: nfr(272, 274, { notApplicable: 2 }),
          },
        }),
      ),
    );
    renderTab();
    await tab();
    const values = screen.getAllByTestId('trace-gauge-value').map((v) => v.textContent);
    expect(values).toEqual(['15 / 16', '66 / 67', '272 / 274']);
    expect(screen.getByTestId('u9-trace-nfr-na').textContent).toBe('N/A 2');
    expect(screen.getAllByTestId('trace-gauge-title').map((t) => t.textContent)).toEqual([
      '상위 FR',
      '하위 FR',
      'NFR 판정',
    ]);
  });

  it('says "코드·시험 연결" on the FR gauges and never "시험 통과" (AC1.1.3)', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(env(view()));
    renderTab();
    const area = within(await screen.findByTestId('u9-trace-gauges'));
    expect(area.getAllByText('코드·시험 연결')).toHaveLength(2);
    expect(screen.getByTestId('u9-trace-tab').textContent).not.toContain('시험 통과');
  });

  it('shows the badge row: sub FR counts, broken links, NFR counts and read issues', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(
      env(
        view({
          readIssueCount: 1,
          unknownValueCount: 2,
          readIssues: [{ filePath: 'a.json', line: null, reason: 'invalid-json' }],
        }),
      ),
    );
    renderTab();
    await tab();
    const texts = within(screen.getByTestId('u9-trace-badges'))
      .getAllByTestId('status-badge-text')
      .map((b) => b.textContent);
    expect(texts).toEqual([
      '해당 없음 1',
      '진행 중 0',
      '판정할 수 없음 0',
      '끊김 2',
      '충족 안 됨 1',
      '확인 안 됨 1',
      'NFR 해당 없음 1',
      // U37 (BR375.3): the warning sign is the badge's status icon, no longer in the text.
      '읽기 문제 3',
    ]);
    expect(
      document.querySelector('[data-badge="read-issues"] [data-icon="status-warning"]'),
    ).not.toBeNull();
  });

  it('shows the read issue box with relative paths and fixed reasons only when there is one', async () => {
    vi.mocked(fetchTrace).mockResolvedValueOnce(env(view()));
    const { unmount } = renderTab();
    await tab();
    expect(screen.queryByTestId('u9-trace-issues')).toBeNull();
    unmount();
    vi.mocked(fetchTrace).mockResolvedValue(
      env(
        view({
          readIssueCount: 2,
          readIssues: [
            {
              filePath: 'construction/u1/code-generation/traceability.json',
              line: null,
              reason: 'invalid-json',
            },
            {
              filePath: 'construction/build-and-test/build-and-test-summary.md',
              line: 40,
              reason: 'matrix-row-shape',
            },
          ],
        }),
      ),
    );
    renderTab();
    const box = await screen.findByTestId('u9-trace-issues');
    expect(box.textContent).toContain('읽기 문제 2');
    fireEvent.click(within(box).getByText('자세히'));
    const items = within(await screen.findByTestId('u9-trace-issues-list'))
      .getAllByRole('listitem')
      .map((li) => li.textContent);
    expect(items).toEqual([
      'construction/u1/code-generation/traceability.json — JSON 형식이 아님',
      'construction/build-and-test/build-and-test-summary.md:40 — 판정 표의 칸 수가 다름',
    ]);
  });

  it('says "추적 정보 없음" without gauges and without an error notice (AC1.3.4)', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(env(view({ hasTrace: false, roots: [] })));
    renderTab();
    const none = await screen.findByTestId('u9-trace-none');
    expect(none.textContent).toBe(
      '추적 정보 없음 — 이 인텐트에는 단계별 추적 기록이 아직 없습니다',
    );
    expect(screen.queryByTestId('u9-trace-gauges')).toBeNull();
    expect(screen.queryByTestId('u9-trace-error')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows an error with [다시 시도] in the tab, and the trace after a successful retry', async () => {
    vi.mocked(fetchTrace).mockRejectedValueOnce(failure()).mockResolvedValue(env(view()));
    renderTab();
    await screen.findByTestId('u9-trace-error');
    fireEvent.click(screen.getByTestId('u9-trace-retry'));
    await tab();
    expect(screen.queryByTestId('u9-trace-error')).toBeNull();
  });

  it('asks again on a new snapshot, opens the open rows again and closes only a row that is gone', async () => {
    const roots = view().roots;
    vi.mocked(fetchTrace).mockResolvedValue(env(view()));
    vi.mocked(fetchTraceNodes).mockResolvedValue(
      env(pageOf('fr:FR1/sub-fr:FR1.1', [node('fr:FR1/sub-fr:FR1.1/story:US1.1')])),
    );
    renderTab();
    await tab();
    const rowOf = (path: string) =>
      screen.getAllByTestId('u9-trace-row').find((r) => r.dataset.path === path)!;
    fireEvent.click(rowOf('fr:FR1'));
    await waitFor(() => expect(rowOf('fr:FR1/sub-fr:FR1.1')).toBeTruthy());
    fireEvent.click(rowOf('fr:FR1/sub-fr:FR1.1'));
    await waitFor(() => expect(rowOf('fr:FR1/sub-fr:FR1.1/story:US1.1')).toBeTruthy());
    const calls = vi.mocked(fetchTrace).mock.calls.length;
    // The new chain no longer has FR1.1's children (404); FR1 stays open from C15.
    vi.mocked(fetchTraceNodes).mockRejectedValue(notFound());
    vi.mocked(fetchTrace).mockResolvedValue(env(view({ roots: [...roots] })));
    await newSnapshot(status, 'snap-2');
    await waitFor(() => expect(vi.mocked(fetchTrace).mock.calls.length).toBeGreaterThan(calls));
    await waitFor(() =>
      expect(rowOf('fr:FR1/sub-fr:FR1.1').getAttribute('aria-expanded')).toBe('false'),
    );
    expect(rowOf('fr:FR1').getAttribute('aria-expanded')).toBe('true');
    expect(
      screen.getAllByTestId('u9-trace-row').some((r) => r.dataset.path?.endsWith('US1.1')),
    ).toBe(false);
  });

  it('draws a gauge with denominator 0 as "판정 대상 없음" without a meter', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(
      env(
        view({
          gauges: { topFr: fr(0, 0), subFr: fr(0, 0, { notApplicable: 2 }), nfr: nfr(0, 0) },
        }),
      ),
    );
    renderTab();
    await tab();
    expect(screen.getAllByTestId('trace-gauge-empty').map((e) => e.textContent)).toEqual([
      '판정 대상 없음',
      '판정 대상 없음',
      '판정 대상 없음',
    ]);
    expect(screen.queryAllByRole('meter')).toHaveLength(0);
  });
});
