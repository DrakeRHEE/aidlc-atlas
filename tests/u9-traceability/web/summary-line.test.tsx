// U9 TraceSummaryLine (BR93.3; AC5.1.2 trace summary): one line of text, "추적 정보 없음" without
// trace records, "불러오지 못함" in this place only when C15 fails, and the link to ?tab=trace
// that replaces the address in place like a tab change.
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { fetchTrace } from '../../../src/web/u9-traceability/api.ts';
import { TraceSummaryLine } from '../../../src/web/u9-traceability/TraceSummaryLine.tsx';
import { env, failure, renderInShell, shellHandlers, view } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});
vi.mock('../../../src/web/u9-traceability/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/u9-traceability/api.ts')>();
  return { ...actual, fetchTrace: vi.fn(), fetchTraceNodes: vi.fn(), fetchTraceList: vi.fn() };
});

const KEY = 'github.com/demo-x/shop/default/261101-sample';
beforeEach(() => {
  const handlers = shellHandlers({ snapshotId: 'snap-1' });
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
  vi.mocked(fetchTrace).mockReset();
  window.history.replaceState(null, '', `/intents/${encodeURIComponent(KEY)}`);
});

const draw = () =>
  renderInShell(
    <TraceSummaryLine slotId="intent.detail.traceSummary" context={{ intentKey: KEY }} />,
  );

describe('U9 TraceSummaryLine', () => {
  // U40 (BR402.4 change line): the same four values as a KPI cell - the top FR ratio with its
  // unit as the number, the other three as the secondary line.
  it('writes the gauges and the broken links as the cell number and its line (AC5.1.2)', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(env(view()));
    draw();
    expect((await screen.findByTestId('u9-summary-text')).textContent).toBe(
      '하위 FR 4/7 · NFR Met 3/6 · 끊김 2',
    );
    expect(screen.getByTestId('u9-summary-top').textContent).toBe('2/3');
    expect(screen.getByTestId('u9-summary-top').nextElementSibling?.textContent?.trim()).toBe(
      '상위 FR',
    );
    expect(fetchTrace).toHaveBeenCalledWith(KEY);
  });

  it('says "추적 정보 없음" for an intent without trace records', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(env(view({ hasTrace: false, roots: [] })));
    draw();
    expect((await screen.findByTestId('u9-summary-none')).textContent).toBe('추적 정보 없음');
    expect(screen.queryByTestId('u9-summary-link')).toBeNull();
  });

  it('says "불러오지 못함" in this place only when the request fails', async () => {
    vi.mocked(fetchTrace).mockRejectedValue(failure());
    draw();
    expect((await screen.findByTestId('u9-summary-failed')).textContent).toBe('불러오지 못함');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('links to the trace tab (?tab=trace) and replaces the address in place', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(env(view()));
    draw();
    const link = await screen.findByTestId('u9-summary-link');
    expect(link.getAttribute('href')).toBe(`/intents/${encodeURIComponent(KEY)}?tab=trace`);
    const entries = window.history.length;
    fireEvent.click(link);
    expect(new URLSearchParams(window.location.search).get('tab')).toBe('trace');
    expect(window.history.length).toBe(entries);
  });
});
