// U9 TraceTree (BR93.2; NFR3.31; AC1.2.1-AC1.2.5): all folded at first, the keyboard (arrows,
// Home, End, Enter, Space), one Tab stop, [더 보기] 100 at a time until it goes away, a failed C16
// shown under that row only (and retried with Enter), record text drawn as text, the ARIA tree
// attributes and [모두 접기].
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TraceNodesData, TraceNodeView } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { TraceTree } from '../../../src/web/u9-traceability/TraceTree.tsx';
import { failure, kidsOf, MARKUP, node, pageOf, renderInShell, shellHandlers } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

beforeEach(() => {
  const handlers = shellHandlers({ snapshotId: 'snap-1' });
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const roots = (): TraceNodeView[] => [
  node('fr:FR1', {
    childCount: 2,
    children: [node('fr:FR1/sub-fr:FR1.1', { childCount: 1 }), node('fr:FR1/sub-fr:FR1.2')],
  }),
  node('fr:FR2', { childCount: 1, children: [node('fr:FR2/sub-fr:FR2.1')] }),
  node('nfr:NFR1'),
];

function draw(
  items: TraceNodeView[],
  load: (path: string, offset: number) => Promise<TraceNodesData>,
) {
  renderInShell(<TraceTree roots={items} loadChildren={load} />);
}

const rows = () => screen.getAllByRole('treeitem');
const rowOf = (path: string) => rows().find((r) => r.dataset.path === path)!;
const key = (k: string) => fireEvent.keyDown(screen.getByRole('tree'), { key: k });
const focused = () => (document.activeElement as HTMLElement | null)?.dataset.path;

describe('U9 TraceTree', () => {
  it('shows only the roots at first, all folded (AC1.2.1)', () => {
    draw(roots(), vi.fn());
    expect(rows().map((r) => r.dataset.path)).toEqual(['fr:FR1', 'fr:FR2', 'nfr:NFR1']);
    expect(rows().map((r) => r.getAttribute('aria-expanded'))).toEqual(['false', 'false', null]);
  });

  it('moves, opens and closes with the keyboard as a WAI-ARIA tree (AC1.2.4)', async () => {
    const load = vi
      .fn()
      .mockResolvedValue(pageOf('fr:FR1/sub-fr:FR1.1', [node('fr:FR1/sub-fr:FR1.1/story:US1.1')]));
    draw(roots(), load);
    act(() => rowOf('fr:FR1').focus());
    key('ArrowRight');
    await waitFor(() => expect(rowOf('fr:FR1').getAttribute('aria-expanded')).toBe('true'));
    key('ArrowRight');
    await waitFor(() => expect(focused()).toBe('fr:FR1/sub-fr:FR1.1'));
    key('Enter');
    await waitFor(() => expect(rowOf('fr:FR1/sub-fr:FR1.1/story:US1.1')).toBeTruthy());
    expect(load).toHaveBeenCalledWith('fr:FR1/sub-fr:FR1.1', 0);
    key('ArrowDown');
    await waitFor(() => expect(focused()).toBe('fr:FR1/sub-fr:FR1.1/story:US1.1'));
    key('ArrowLeft');
    await waitFor(() => expect(focused()).toBe('fr:FR1/sub-fr:FR1.1'));
    key(' ');
    await waitFor(() =>
      expect(rowOf('fr:FR1/sub-fr:FR1.1').getAttribute('aria-expanded')).toBe('false'),
    );
    key('End');
    await waitFor(() => expect(focused()).toBe('nfr:NFR1'));
    key('Home');
    await waitFor(() => expect(focused()).toBe('fr:FR1'));
    key('ArrowLeft');
    await waitFor(() => expect(rowOf('fr:FR1').getAttribute('aria-expanded')).toBe('false'));
  });

  it('leaves keys with Alt, Ctrl or Meta to the browser (no move, no default prevented)', () => {
    const load = vi.fn();
    draw(roots(), load);
    act(() => rowOf('fr:FR1').focus());
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey'] as const) {
      for (const k of ['ArrowDown', 'ArrowRight', 'End', 'Enter']) {
        const handled = !fireEvent.keyDown(screen.getByRole('tree'), { key: k, [modifier]: true });
        expect(handled, `${modifier}+${k}`).toBe(false);
      }
    }
    expect(focused()).toBe('fr:FR1');
    expect(rowOf('fr:FR1').getAttribute('aria-expanded')).toBe('false');
    expect(load).not.toHaveBeenCalled();
  });

  it('keeps one Tab stop: the focused row (roving tabindex)', async () => {
    draw(roots(), vi.fn());
    expect(
      rows()
        .filter((r) => r.tabIndex === 0)
        .map((r) => r.dataset.path),
    ).toEqual(['fr:FR1']);
    act(() => rowOf('fr:FR1').focus());
    key('ArrowDown');
    await waitFor(() => expect(focused()).toBe('fr:FR2'));
    expect(
      rows()
        .filter((r) => r.tabIndex === 0)
        .map((r) => r.dataset.path),
    ).toEqual(['fr:FR2']);
  });

  it('shows 100 more children per [더 보기] and drops it when all are shown (AC1.2.3, AC1.2.5)', async () => {
    const root = node('fr:FR1', {
      childCount: 250,
      nextOffset: 100,
      children: kidsOf('fr:FR1', 100),
    });
    const load = vi.fn(async (_path: string, offset: number) =>
      pageOf(
        'fr:FR1',
        kidsOf('fr:FR1', Math.min(100, 250 - offset), offset),
        250,
        offset + 100 < 250 ? offset + 100 : null,
      ),
    );
    draw([root], load);
    fireEvent.click(rowOf('fr:FR1'));
    await waitFor(() => expect(rows()).toHaveLength(102));
    expect(screen.getByTestId('u9-trace-more').textContent).toBe('더 보기 (100 / 250)');
    fireEvent.click(screen.getByTestId('u9-trace-more'));
    await waitFor(() => expect(rows()).toHaveLength(202));
    await waitFor(() => expect(focused()).toBe('fr:FR1/sub-fr:FR1.101'));
    fireEvent.click(screen.getByTestId('u9-trace-more'));
    await waitFor(() => expect(rows()).toHaveLength(251));
    expect(screen.queryByTestId('u9-trace-more')).toBeNull();
    expect(load.mock.calls.map((c) => c[1])).toEqual([100, 200]);
  });

  it('shows a failed C16 under that row only and retries it with Enter', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(failure())
      .mockResolvedValue(pageOf('fr:FR1/sub-fr:FR1.1', [node('fr:FR1/sub-fr:FR1.1/story:US1.1')]));
    draw(roots(), load);
    fireEvent.click(rowOf('fr:FR1'));
    await waitFor(() => expect(rowOf('fr:FR1/sub-fr:FR1.1')).toBeTruthy());
    fireEvent.click(rowOf('fr:FR1/sub-fr:FR1.1'));
    const error = await screen.findByTestId('u9-trace-error');
    expect(error.textContent).toBe('불러오지 못함 — Enter로 다시 시도');
    expect(screen.getAllByTestId('u9-trace-error')).toHaveLength(1);
    expect(rowOf('fr:FR2')).toBeTruthy();
    act(() => error.focus());
    key('Enter');
    await waitFor(() => expect(rowOf('fr:FR1/sub-fr:FR1.1/story:US1.1')).toBeTruthy());
    expect(screen.queryByTestId('u9-trace-error')).toBeNull();
  });

  it('draws record texts as text, never as markup (NFR2.34)', () => {
    draw(
      [
        node('fr:FR1', {
          label: MARKUP,
          upstreamId: MARKUP,
          statusDetail: MARKUP,
          status: 'unknown',
        }),
      ],
      vi.fn(),
    );
    const row = rowOf('fr:FR1');
    expect(row.textContent).toContain(MARKUP);
    expect(row.querySelector('img')).toBeNull();
  });

  it('gives every row aria-level, aria-setsize and aria-posinset in a role tree', async () => {
    draw(roots(), vi.fn());
    expect(screen.getByRole('tree').getAttribute('aria-label')).toBe('요구사항 추적 트리');
    fireEvent.click(rowOf('fr:FR1'));
    await waitFor(() => expect(rows()).toHaveLength(5));
    expect(
      rows().map((r) => [
        r.getAttribute('aria-level'),
        r.getAttribute('aria-setsize'),
        r.getAttribute('aria-posinset'),
      ]),
    ).toEqual([
      ['1', '3', '1'],
      ['2', '2', '1'],
      ['2', '2', '2'],
      ['1', '3', '2'],
      ['1', '3', '3'],
    ]);
  });

  it('folds every row with [모두 접기] and moves the focus to the button', async () => {
    draw(roots(), vi.fn());
    fireEvent.click(rowOf('fr:FR1'));
    fireEvent.click(rowOf('fr:FR2'));
    await waitFor(() => expect(rows()).toHaveLength(6));
    fireEvent.click(screen.getByTestId('u9-trace-collapse-all'));
    await waitFor(() => expect(rows()).toHaveLength(3));
    expect(document.activeElement?.tagName).toBe('BUTTON');
    expect(document.activeElement?.closest('[data-testid="u9-trace-collapse-all"]')).not.toBeNull();
  });
});
