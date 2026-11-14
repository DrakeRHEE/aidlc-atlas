// Intent list rendering (BR5.2, BR5.4, BR5.5, BR5.6, NFR2.5, NFR7.2, NFR8.1).
// Rendered without the shell provider, so the U46 empty place stays on its error-boundary line
// (today's sentence); the kit itself is checked inside the shell in tests/u46-empty-states.
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Envelope, IntentSummary } from '../../../src/shared/contracts/index.ts';
import { IntentList } from '../../../src/web/u1-walking-skeleton/IntentList.tsx';
import type { Scope } from '../../../src/web/u1-walking-skeleton/scope.ts';
import { demoData, intent } from './helpers/fake-api.ts';
import { renderWithCatalog } from './helpers/render.tsx';

const summaryOf = ({ phaseProgress: _p, ...rest }: ReturnType<typeof intent>): IntentSummary =>
  rest;

function envelope(
  items: IntentSummary[],
  total = items.length,
  page = 1,
): Envelope<IntentSummary[]> {
  return {
    data: items,
    meta: {
      dataMode: 'demo',
      snapshotId: 's',
      readAt: '2026-11-01T00:00:00.000Z',
      partial: false,
      failedSources: [],
      page: { page, pageSize: 20, total },
    },
  };
}

const allScope: Scope = { page: 1 };
const data = demoData();
const sandboxSpace = data.spaces.find(
  (s) => s.name === 'default' && s.projectKey.startsWith('path:'),
)!;

function show(
  items: IntentSummary[],
  options: { scope?: Scope; total?: number; page?: number } = {},
) {
  return renderWithCatalog(
    <IntentList
      scope={options.scope ?? allScope}
      response={envelope(items, options.total, options.page)}
      loading={false}
    />,
  );
}

const rows = () => within(screen.getByTestId('intent-list')).getAllByRole('row').slice(1);
/** Row header (name) and data cells of a table row, in column order. */
const cellsOf = (row: HTMLElement): HTMLElement[] => [
  ...row.querySelectorAll<HTMLElement>('th, td'),
];

beforeEach(() => {
  window.history.pushState(null, '', '/');
});

describe('intent list', () => {
  it('shows name, plan, status, current stage, start time and the org › project › team path', () => {
    show([
      summaryOf(intent(sandboxSpace, 'unassigned', 'prompt-playground', { scope: 'poc' })),
      summaryOf(
        intent(sandboxSpace, 'unassigned', 'bare', {
          scope: '',
          currentStage: null,
          startedAt: null,
        }),
      ),
    ]);
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent);
    expect(headers).toEqual(['이름', '플랜', '상태', '현재 단계', '시작일', '소속']);
    const [first, second] = rows().map((r) => cellsOf(r).map((c) => c.textContent));
    expect(first?.[0]).toBe('prompt-playground');
    expect(first?.[1]).toBe('poc');
    expect(first?.[3]).toBe('requirements-analysis');
    expect(first?.[5]).toBe('미분류 › sandbox › default');
    // U38 (BR384.3): an empty cell is the one mark "—" with the screen-reader text "값 없음".
    expect(second?.slice(1)).toEqual([
      '—값 없음',
      '진행 중',
      '—값 없음',
      '—값 없음',
      '미분류 › sandbox › default',
    ]);
  });

  it('shows each status group with its own icon and text, not color alone (BR5.6, NFR7.2)', () => {
    const statuses = ['in-flight', 'complete', ' Archived ', 'paused'];
    show(
      statuses.map((status, i) =>
        summaryOf(intent(sandboxSpace, 'unassigned', `s${i}`, { status })),
      ),
    );
    const cells = rows().map((r) => cellsOf(r)[2]!);
    expect(cells.map((c) => c.textContent)).toEqual(['진행 중', '완료', '보관됨', '기타 (paused)']);
    const icons = cells.map((c) => c.querySelector('svg')?.innerHTML ?? '');
    expect(icons.every((svg) => svg.length > 0)).toBe(true);
    expect(new Set(icons).size).toBe(4);
  });

  it('pages lists over 20 and states "전체 n개 중 a~b" (BR5.2)', async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 8 }, (_, i) =>
      summaryOf(intent(sandboxSpace, 'unassigned', `p${i}`)),
    );
    show(many, { total: 48, page: 3 });
    expect(screen.getByText('전체 48개 중 41~48')).toBeTruthy();
    const pagination = screen.getByTestId('intent-list-pagination');
    await user.click(within(pagination).getByRole('button', { name: '전체 페이지 중 2페이지' }));
    expect(window.location.search).toBe('?page=2');
  });

  it('tells an empty team apart from an empty list (BR5.4)', () => {
    const view = show([], { scope: { page: 1, spaceKey: sandboxSpace.spaceKey } });
    expect(screen.getByTestId('intent-list-empty').textContent).toBe(
      '이 팀에는 아직 인텐트가 없습니다',
    );
    expect(screen.queryByTestId('intent-list-pagination')).toBeNull();
    view.unmount();
    show([]);
    expect(screen.getByTestId('intent-list-empty').textContent).toBe('표시할 인텐트가 없습니다');
  });

  it('renders a name containing <script> as plain text (BR5.5, NFR2.5)', () => {
    const hostile = '<script>window.__atlasXss = 1</script><img src=x onerror=alert(1)>';
    show([summaryOf(intent(sandboxSpace, 'unassigned', hostile))]);
    expect(screen.getByText(hostile)).toBeTruthy();
    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('img')).toBeNull();
    expect((window as unknown as Record<string, unknown>).__atlasXss).toBeUndefined();
  });

  it('shows start times in local time and opens the intent with its full scope', async () => {
    const user = userEvent.setup();
    const item = summaryOf(intent(sandboxSpace, 'unassigned', 'timed'));
    show([item]);
    // U14 (BR101.2): the shared C25 date format in the app language (Korean here) and this
    // computer's time zone, instead of the fixed ko-KR numeric format.
    const expected = new Intl.DateTimeFormat('ko-KR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(item.startedAt!));
    expect(cellsOf(rows()[0]!)[4]!.textContent).toBe(expected);
    await user.click(screen.getByTestId('intent-list-name-link'));
    const params = new URLSearchParams(window.location.search);
    expect(Object.fromEntries(params)).toEqual({
      orgKey: 'unassigned',
      projectKey: sandboxSpace.projectKey,
      spaceKey: sandboxSpace.spaceKey,
      intentKey: item.intentKey,
    });
  });
});
