// U20 /trace master-detail (BR124.1-BR124.3; AC7.1.1, AC7.2.1; NFR1.202, NFR5.201, NFR6.202):
// the row toggle (first cell, native button, aria-expanded + aria-controls), row click = toggle
// (no navigation), one row expanded at a time, the labelled region below the table with the
// three gauges + broken count + full-detail link + the chain tree, exactly ONE C15 request per
// expansion and one again on re-expansion (no client cache), request failures inside the region
// with retry while the list stays, and zero storage writes (expansion is screen state only).
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import {
  fetchTrace,
  fetchTraceList,
  fetchTraceNodes,
} from '../../../src/web/u9-traceability/api.ts';
import {
  env,
  failure,
  listRow,
  node,
  pageOf,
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

const A = 'org/p/s/261101-a';
const B = 'org/p/s/261102-b';
let setItem: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  const handlers = shellHandlers({ snapshotId: 'snap-1' });
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
  vi.mocked(fetchTraceList).mockReset();
  vi.mocked(fetchTrace).mockReset();
  vi.mocked(fetchTraceNodes).mockReset();
  vi.mocked(fetchTraceList).mockResolvedValue(
    env([
      listRow({ intentKey: A, label: 'alpha', traceState: 'traced' }),
      listRow({ intentKey: B, label: 'beta', traceState: 'traced' }),
    ]),
  );
  vi.mocked(fetchTrace).mockImplementation((key: string) =>
    Promise.resolve(env(view({ intentKey: key, traceState: 'traced' }))),
  );
  setItem = vi.spyOn(Storage.prototype, 'setItem');
});
afterEach(() => {
  setItem.mockRestore();
});

async function openList() {
  window.history.pushState(null, '', '/trace');
  render(<App registrations={loadRegistrations()} />);
  await screen.findByTestId('u9-list-table');
  await waitFor(() => expect(bodyRows()).toHaveLength(2));
}
const bodyRows = () => within(screen.getByTestId('u9-list-table')).getAllByRole('row').slice(1);
const toggles = () => screen.getAllByTestId('u20-row-toggle');

describe('U20 /trace master-detail (BR124.1)', () => {
  it('expands a row from the toggle: native button with aria-expanded/aria-controls and a labelled region (AC7.1.1)', async () => {
    await openList();
    const toggle = toggles()[0]!;
    expect(toggle.tagName).toBe('BUTTON'); // Enter/Space come with the native button semantics
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    const region = await screen.findByTestId('u20-trace-detail');
    expect(toggles()[0]!.getAttribute('aria-expanded')).toBe('true');
    expect(toggles()[0]!.getAttribute('aria-controls')).toBe(region.id);
    expect(region.getAttribute('aria-label')).toContain('추적 사슬 상세');
    // The content: three gauges, the broken count, the full-detail link, the chain tree.
    await waitFor(() => expect(within(region).getAllByTestId('trace-gauge')).toHaveLength(3));
    expect(within(region).getByTestId('u20-detail-broken').textContent).toBe('끊김 2');
    expect(within(region).getByTestId('u20-detail-link').getAttribute('href')).toBe(
      `/intents/${encodeURIComponent(A)}?tab=trace`,
    );
    expect(within(region).getByRole('tree')).toBeTruthy();
    expect(within(region).getAllByTestId('u9-trace-row').length).toBeGreaterThan(0);
  });

  it('toggles from a row click without navigating; re-selecting collapses (BR124.1)', async () => {
    await openList();
    fireEvent.click(within(bodyRows()[0]!).getAllByRole('cell')[2]!);
    await screen.findByTestId('u20-trace-detail');
    expect(window.location.pathname).toBe('/trace'); // no navigation from the row click
    fireEvent.click(within(bodyRows()[0]!).getAllByRole('cell')[2]!);
    await waitFor(() => expect(screen.queryByTestId('u20-trace-detail')).toBeNull());
    expect(window.location.pathname).toBe('/trace');
  });

  it('keeps one row expanded at a time: another row swaps the region (BR124.1)', async () => {
    await openList();
    fireEvent.click(toggles()[0]!);
    await screen.findByTestId('u20-trace-detail');
    fireEvent.click(toggles()[1]!);
    await waitFor(() =>
      expect(screen.getByTestId('u20-trace-detail').getAttribute('aria-label')).toContain('beta'),
    );
    expect(toggles()[0]!.getAttribute('aria-expanded')).toBe('false');
    expect(toggles()[1]!.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getAllByTestId('u20-trace-detail')).toHaveLength(1);
  });

  it('asks C15 exactly once per expansion and once again on re-expansion - no client cache (NFR1.202)', async () => {
    await openList();
    fireEvent.click(toggles()[0]!);
    await screen.findByTestId('u20-detail-link');
    expect(vi.mocked(fetchTrace).mock.calls.filter(([k]) => k === A)).toHaveLength(1);
    fireEvent.click(toggles()[0]!); // collapse
    await waitFor(() => expect(screen.queryByTestId('u20-trace-detail')).toBeNull());
    expect(vi.mocked(fetchTrace).mock.calls.filter(([k]) => k === A)).toHaveLength(1);
    fireEvent.click(toggles()[0]!); // re-expand: asked again
    await screen.findByTestId('u20-detail-link');
    expect(vi.mocked(fetchTrace).mock.calls.filter(([k]) => k === A)).toHaveLength(2);
  });

  it('loads lazy tree children through C16 inside the expansion (BR124.1)', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(
      env(
        view({
          intentKey: A,
          traceState: 'traced',
          roots: [
            node('fr:FR1', {
              childCount: 1,
              children: [node('fr:FR1/sub-fr:FR1.1', { childCount: 1 })],
            }),
          ],
        }),
      ),
    );
    vi.mocked(fetchTraceNodes).mockResolvedValue(
      env(pageOf('fr:FR1/sub-fr:FR1.1', [node('fr:FR1/sub-fr:FR1.1/story:US1.1')])),
    );
    await openList();
    fireEvent.click(toggles()[0]!);
    const region = await screen.findByTestId('u20-trace-detail');
    const rowOf = (path: string) =>
      within(region)
        .getAllByTestId('u9-trace-row')
        .find((r) => r.dataset.path === path)!;
    fireEvent.click(rowOf('fr:FR1'));
    await waitFor(() => expect(rowOf('fr:FR1/sub-fr:FR1.1')).toBeTruthy());
    fireEvent.click(rowOf('fr:FR1/sub-fr:FR1.1'));
    await waitFor(() => expect(rowOf('fr:FR1/sub-fr:FR1.1/story:US1.1')).toBeTruthy());
    expect(vi.mocked(fetchTraceNodes)).toHaveBeenCalledWith(A, 'fr:FR1/sub-fr:FR1.1', 0);
  });

  it('shows a C15 failure inside the region with retry while the list stays (NFR6.202)', async () => {
    vi.mocked(fetchTrace)
      .mockRejectedValueOnce(failure())
      .mockImplementation((key: string) =>
        Promise.resolve(env(view({ intentKey: key, traceState: 'traced' }))),
      );
    await openList();
    fireEvent.click(toggles()[0]!);
    await screen.findByTestId('u20-detail-error');
    expect(bodyRows()).toHaveLength(2); // the list above is untouched
    expect(screen.queryByTestId('u9-list-error')).toBeNull();
    fireEvent.click(screen.getByTestId('u20-detail-retry'));
    await screen.findByTestId('u20-detail-link');
    expect(screen.queryByTestId('u20-detail-error')).toBeNull();
  });

  it('writes nothing to storage: expansion is screen state only (NFR5.201)', async () => {
    await openList();
    fireEvent.click(toggles()[0]!);
    await screen.findByTestId('u20-trace-detail');
    fireEvent.click(toggles()[1]!);
    await waitFor(() =>
      expect(screen.getByTestId('u20-trace-detail').getAttribute('aria-label')).toContain('beta'),
    );
    fireEvent.click(toggles()[1]!);
    await waitFor(() => expect(screen.queryByTestId('u20-trace-detail')).toBeNull());
    expect(setItem).not.toHaveBeenCalled();
  });
});
