// U41 report export menu (BR411.1, BR411.2; NFR3.412, NFR6.411; AC9.7.2): one ButtonDropdown
// "내보내기" with the four formats in their order, drawn in the page head's place by a portal
// (or above the report area without one), off while the summary loads, failed or has no
// activity, busy while a file is made, absent on the other tabs, its hidden live line beside it
// (outside the picture area), and the focus back on it after an export when it was lost.
// Made-up answers (the U8 test fakes); the picture renderer is replaced (jsdom has no canvas).
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, ApiClientError } from '../../../src/web/api/client.ts';
import { renderReport } from '../../../src/web/u8-reports-analytics/export/render.ts';
import { SummaryTab } from '../../../src/web/u8-reports-analytics/SummaryTab.tsx';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { renderInShell } from '../../u12-dashboard-hero/web/helpers.tsx';
import { metrics, orgRow, summaryOf } from '../../u8-reports-analytics/web/export-helpers.ts';
import {
  makeU8Fake,
  SAMPLE,
  u8Handlers,
  type FakeU8,
} from '../../u8-reports-analytics/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});
vi.mock('../../../src/web/u8-reports-analytics/export/render.ts', () => ({
  renderReport: vi.fn(),
}));

let fake: FakeU8;
beforeEach(() => {
  fake = makeU8Fake();
  vi.mocked(apiGet).mockImplementation(u8Handlers(fake).apiGet as typeof apiGet);
  URL.createObjectURL = vi.fn(() => 'blob:test');
  URL.revokeObjectURL = vi.fn();
  vi.mocked(renderReport).mockReset();
});

const URL_SAMPLE = `/reports?preset=custom&from=${SAMPLE.from}&to=${SAMPLE.to}`;
const SUMMARY_PATH = `/reports/summary?from=${SAMPLE.from}&to=${SAMPLE.to}`;
const trigger = (): HTMLElement =>
  within(screen.getByTestId('u8-export')).getAllByRole('button')[0]!;
const off = (button: HTMLElement): boolean =>
  button.hasAttribute('disabled') || button.getAttribute('aria-disabled') === 'true';
const place = () => screen.getByTestId('u8-header-actions');

describe('U41 export menu (BR411.1)', () => {
  it('holds PDF, PNG, Markdown and CSV in that order, in the page head place', async () => {
    const user = userEvent.setup();
    renderApp(URL_SAMPLE);
    await screen.findByTestId('u8-report-area');
    expect(place().contains(trigger())).toBe(true);
    expect(trigger().textContent).toBe('내보내기');
    await user.click(trigger());
    const items = await screen.findAllByRole('menuitem');
    expect(items.map((i) => i.textContent)).toEqual(['PDF', 'PNG', 'Markdown', 'CSV']);
    // The old button group is gone; the menu is not inside the picture area.
    expect(screen.queryByTestId('u8-export-buttons')).toBeNull();
    expect(screen.getByTestId('u8-report-area').contains(trigger())).toBe(false);
  });

  it('is off while the summary loads and when it failed', async () => {
    fake.hang.add(SUMMARY_PATH);
    const { unmount } = renderApp(URL_SAMPLE);
    await screen.findByTestId('u8-summary-skeleton');
    expect(off(trigger())).toBe(true);
    unmount();
    fake.hang.clear();
    fake.fail = new ApiClientError('READ_IN_PROGRESS', 409, 'req-1');
    renderApp(URL_SAMPLE);
    await screen.findByTestId('u8-error');
    expect(off(trigger())).toBe(true);
  });

  it('is off for a period without activity and on with activity', async () => {
    fake.summary = (period) =>
      summaryOf([], {
        period: { ...(period ?? SAMPLE), timeZone: 'UTC' },
        hasActivity: false,
        totals: metrics({ inFlightIntents: 1 }),
      });
    const { unmount } = renderApp(URL_SAMPLE);
    await screen.findByTestId('u8-empty');
    expect(off(trigger())).toBe(true);
    unmount();
    fake.summary = makeU8Fake().summary;
    renderApp(URL_SAMPLE);
    await screen.findByTestId('u8-report-area');
    expect(off(trigger())).toBe(false);
  });

  it('is busy while a picture is made and calls the export of the chosen item', async () => {
    const user = userEvent.setup();
    let finish: (blob: Blob) => void = () => undefined;
    vi.mocked(renderReport).mockImplementation(
      () => new Promise<Blob>((resolve) => (finish = resolve)),
    );
    renderApp(URL_SAMPLE);
    await screen.findByTestId('u8-report-area');
    await user.click(trigger());
    await user.click(await screen.findByRole('menuitem', { name: 'PNG' }));
    await waitFor(() => expect(off(trigger())).toBe(true));
    expect(vi.mocked(renderReport).mock.calls[0]?.[1]).toBe('png');
    await act(async () => finish(new Blob(['png'], { type: 'image/png' })));
    await waitFor(() => expect(off(trigger())).toBe(false));
  });

  it('is not drawn on the other tabs; the head place stays empty', async () => {
    renderApp('/reports?tab=org-comparison');
    await screen.findByTestId('u8-org-comparison');
    expect(screen.queryByTestId('u8-export')).toBeNull();
    expect(place().childElementCount).toBe(0);
  });

  it('keeps the hidden live line beside the menu, outside the picture area', async () => {
    const user = userEvent.setup();
    renderApp(URL_SAMPLE);
    await screen.findByTestId('u8-report-area');
    const live = screen.getByTestId('u8-export-live');
    expect(place().contains(live)).toBe(true);
    await user.click(trigger());
    await user.click(await screen.findByRole('menuitem', { name: 'CSV' }));
    await waitFor(() =>
      expect(live.textContent).toContain('내려받았습니다: atlas-summary-2026-10-01_2026-10-31.csv'),
    );
  });

  it('puts the focus back on the menu after an export when it was lost, not when it moved', async () => {
    const user = userEvent.setup();
    let finish: (blob: Blob) => void = () => undefined;
    vi.mocked(renderReport).mockImplementation(
      () => new Promise<Blob>((resolve) => (finish = resolve)),
    );
    renderApp(URL_SAMPLE);
    await screen.findByTestId('u8-report-area');
    await user.click(trigger());
    await user.click(await screen.findByRole('menuitem', { name: 'PDF' }));
    // The busy menu is off, so the focus can drop to the body.
    act(() => (document.activeElement as HTMLElement | null)?.blur());
    expect(document.activeElement).toBe(document.body);
    await act(async () => finish(new Blob(['%PDF'], { type: 'application/pdf' })));
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
    // When the person moved on, the focus stays where they went.
    vi.mocked(renderReport).mockImplementation(
      () => new Promise<Blob>((resolve) => (finish = resolve)),
    );
    await user.click(trigger());
    await user.click(await screen.findByRole('menuitem', { name: 'PNG' }));
    const tab = screen.getByRole('tab', { name: '품질' });
    act(() => tab.focus());
    await act(async () => finish(new Blob(['png'], { type: 'image/png' })));
    await waitFor(() => expect(off(trigger())).toBe(false));
    expect(document.activeElement).toBe(tab);
  });

  it('draws the menu above the report area when there is no head place (the tab alone)', async () => {
    renderInShell(<SummaryTab summary={summaryOf([orgRow('demo-data')])} selfIncluded={false} />);
    const area = await screen.findByTestId('u8-report-area');
    const menu = screen.getByTestId('u8-export');
    // Before the area in document order, outside it.
    expect(menu.compareDocumentPosition(area) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(area.contains(menu)).toBe(false);
    expect(screen.getByTestId('u8-export-live')).toBeTruthy();
  });
});
