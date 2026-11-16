// U26 unknown-value fallback (BR243.1, BR243.2; C46; NFR6.262): a traceState value the screen
// does not know (a later server's value) never throws and draws exactly like an answer without
// the field - the existing hasTrace-based display - on the list row, the expanded detail,
// TraceSummaryLine and TraceTab. The same consumers outside the list row also keep their
// existing display for before-tracing (BR243.2). Values are made up.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TraceListRow, TraceView } from '../../../src/shared/contracts/index.ts';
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
/** A value this screen does not know, as a later server could send it. */
const UNKNOWN = 'future-state' as unknown as TraceListRow['traceState'];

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
/** A view without the traceState field at all (the "field absent" display). */
const absentView = (): TraceView => {
  const { traceState: _drop, ...rest } = view();
  return rest;
};

describe('U26 unknown traceState falls back to the field-absent display (BR243.1)', () => {
  it('list row: an unknown value draws like a row without the field - no badge, no throw', async () => {
    const absent = listRow({ intentKey: 'k-absent', label: 'absent', brokenCount: 3 });
    const unknown = listRow({
      intentKey: 'k-unknown',
      label: 'unknown',
      brokenCount: 3,
      traceState: UNKNOWN,
    });
    vi.mocked(fetchTraceList).mockResolvedValue(env([absent, unknown]));
    window.history.pushState(null, '', '/trace');
    render(<App registrations={loadRegistrations()} />);
    await screen.findByTestId('u9-list-table');
    await waitFor(() => expect(bodyRows()).toHaveLength(2));
    const [absentRow, unknownRow] = bodyRows();
    expect(cellsOf(unknownRow!)).toEqual(cellsOf(absentRow!));
    expect(cellsOf(unknownRow!).slice(2, 4)).toEqual(['1/2', '3/4']);
    expect(cellsOf(unknownRow!)[5]).toBe('3');
    // U38 (BR384.5): the NFR cell is the one-line GaugeCell (a meter), as for the absent row.
    expect(within(unknownRow!).getByRole('meter')).toBeTruthy();
    expect(within(unknownRow!).queryByTestId('u26-before-badge')).toBeNull();
  });

  it('expanded detail: an unknown value keeps the gauges and the broken count', async () => {
    vi.mocked(fetchTraceList).mockResolvedValue(
      env([listRow({ intentKey: 'k-unknown', label: 'unknown', traceState: UNKNOWN })]),
    );
    vi.mocked(fetchTrace).mockResolvedValue(
      env(view({ intentKey: 'k-unknown', traceState: UNKNOWN })),
    );
    window.history.pushState(null, '', '/trace');
    render(<App registrations={loadRegistrations()} />);
    await screen.findByTestId('u9-list-table');
    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    fireEvent.click(screen.getByTestId('u20-row-toggle'));
    const region = await screen.findByTestId('u20-trace-detail');
    expect(await within(region).findByTestId('u20-detail-gauges')).toBeTruthy();
    expect(within(region).getByTestId('u20-detail-broken').textContent).toBe('끊김 2');
    expect(within(region).queryByTestId('u20-detail-not-yet')).toBeNull();
  });

  it('TraceSummaryLine: unknown, absent and before-tracing write the same existing line (BR243.2)', async () => {
    const draw = () =>
      renderInShell(
        <TraceSummaryLine slotId="intent.detail.traceSummary" context={{ intentKey: KEY }} />,
      );
    // U40 (BR402.4): the existing values as the cell number and its secondary line.
    const LINE = '하위 FR 4/7 · NFR Met 3/6 · 끊김 2';
    for (const answer of [
      view({ traceState: UNKNOWN }),
      absentView(),
      view({ traceState: 'before-tracing' }),
    ]) {
      vi.mocked(fetchTrace).mockResolvedValue(env(answer));
      const { unmount } = draw();
      expect((await screen.findByTestId('u9-summary-text')).textContent).toBe(LINE);
      expect(screen.getByTestId('u9-summary-top').textContent).toBe('2/3');
      expect(screen.getByTestId('u9-summary-link')).toBeTruthy();
      unmount();
    }
  });

  it('TraceTab: unknown, absent and before-tracing keep the gauges and the broken badge (BR243.2)', async () => {
    const badgeTexts = () =>
      within(screen.getByTestId('u9-trace-badges'))
        .getAllByTestId('status-badge-text')
        .map((b) => b.textContent);
    for (const answer of [
      view({ traceState: UNKNOWN }),
      absentView(),
      view({ traceState: 'before-tracing' }),
    ]) {
      vi.mocked(fetchTrace).mockResolvedValue(env(answer));
      const { unmount } = renderInShell(
        <TraceTab slotId="intent.detail.trace" context={{ intentKey: KEY }} />,
      );
      const tab = await screen.findByTestId('u9-trace-tab');
      expect(within(tab).getByTestId('u9-trace-gauges')).toBeTruthy();
      expect(within(tab).queryByTestId('u9-trace-not-yet')).toBeNull();
      expect(badgeTexts()).toContain('끊김 2');
      unmount();
    }
  });
});
