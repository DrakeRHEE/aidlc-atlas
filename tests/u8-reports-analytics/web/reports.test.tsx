// Report screen (W34-W36; BR61.1, BR62.7, BR63.1, BR68.2, NFR1.65, NFR6.67, NFR6.71,
// NFR7.18): tabs in the address, the first period filled from the server, a period change
// aborting the request it replaces, the empty state, the error notice, the export buttons'
// busy state, a failed export (no file) and a finished one (announced). The picture renderer
// is replaced (jsdom cannot draw a canvas); the slicing is tested in pages.test.ts.
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dateInZone, reportPresetRange } from '../../../src/shared/contracts/index.ts';
import { apiGet, ApiClientError } from '../../../src/web/api/client.ts';
import { renderReport } from '../../../src/web/u8-reports-analytics/export/render.ts';
import { clearExportNotices } from '../../../src/web/u8-reports-analytics/export-notices.tsx';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { metrics, summaryOf } from './export-helpers.ts';
import { makeU8Fake, SAMPLE, u8Handlers, type FakeU8 } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});
vi.mock('../../../src/web/u8-reports-analytics/export/render.ts', () => ({
  renderReport: vi.fn(),
}));

let fake: FakeU8;
const created: Blob[] = [];
beforeEach(() => {
  fake = makeU8Fake();
  vi.mocked(apiGet).mockImplementation(u8Handlers(fake).apiGet as typeof apiGet);
  created.length = 0;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    created.push(blob);
    return 'blob:test';
  });
  URL.revokeObjectURL = vi.fn();
  vi.mocked(renderReport).mockReset();
});
afterEach(() => {
  act(() => clearExportNotices());
});

// U41 (BR411.1): the four export buttons are one ButtonDropdown "내보내기" in the page head; the
// tests open it and choose the item by its name instead of pressing a button by test id.
/** The export menu's trigger button. */
const exportTrigger = (): HTMLElement =>
  within(screen.getByTestId('u8-export')).getAllByRole('button')[0]!;
/** A Cloudscape button that cannot be pressed (disabled or loading). */
const unavailable = (button: HTMLElement): boolean =>
  button.hasAttribute('disabled') || button.getAttribute('aria-disabled') === 'true';
/** Opens the export menu and chooses a format by its item text. */
async function chooseExport(name: string): Promise<void> {
  await userEvent.click(exportTrigger());
  await userEvent.click(await screen.findByRole('menuitem', { name }));
}

const summaryPath = `/reports/summary?from=${SAMPLE.from}&to=${SAMPLE.to}`;
const reportsUrl = `/reports?preset=custom&from=${SAMPLE.from}&to=${SAMPLE.to}`;

describe('report screen', () => {
  it('keeps the tab in the address and shows each tab (BR68.2)', async () => {
    renderApp('/reports?tab=org-comparison');
    const table = await screen.findByTestId('u8-org-comparison');
    expect(within(table).getByTestId('u8-org-adoption').textContent).toBe('— (모두 확인 불가)');
    await userEvent.click(screen.getByRole('tab', { name: '규칙 확산' }));
    await waitFor(() => expect(window.location.search).toBe('?tab=rule-spread'));
    expect((await screen.findByTestId('u8-rule-spaces')).textContent).toBe('2개 스페이스');
    await userEvent.click(screen.getByRole('tab', { name: '병목' }));
    const stage = await screen.findByTestId('u8-bottleneck-stage');
    expect(
      within(stage)
        .getAllByTestId('u8-bottleneck-name')
        .map((n) => n.textContent),
    ).toEqual(['requirements-analysis', 'user-stories']);
    // The same rows by change requests.
    await userEvent.click(screen.getByText('변경 요청 순'));
    expect(
      within(stage)
        .getAllByTestId('u8-bottleneck-name')
        .map((n) => n.textContent),
    ).toEqual(['user-stories', 'requirements-analysis']);
    // Quality: a bar per bucket carries its values as text (never colour alone, NFR7.18).
    await userEvent.click(screen.getByRole('tab', { name: '품질' }));
    const bar = await screen.findByTestId('u8-quality-bar');
    expect(bar.getAttribute('role')).toBe('img');
    expect(bar.getAttribute('aria-label')).toBe(
      '2026-10-01 ~ 2026-10-04: 리뷰 3, NOT-READY 1, 지적 Critical 0, Major 1, Minor 2, 그 밖 0',
    );
    expect(screen.getByTestId('u8-quality-coverage').textContent).toBe('커버리지 정보 없음');
  });

  it('asks for the first period without one and fills the address with it (BR61.1, W34 step 1)', async () => {
    renderApp('/reports');
    await screen.findByTestId('u8-report-area');
    expect(fake.calls.map((c) => c.path).slice(0, 2)).toEqual(['/reports/summary', summaryPath]);
    expect(window.location.search).toBe(`?preset=custom&from=${SAMPLE.from}&to=${SAMPLE.to}`);
    expect(screen.getByTestId('u8-period-sample').textContent).toBe('샘플 기준 기간');
    expect(screen.getByTestId('u8-period-text').textContent).toContain(
      '2026-10-01 ~ 2026-10-31 · 시간대 UTC',
    );
    expect(screen.getByTestId('u8-card-completed-value').textContent).toBe('3');
    expect(screen.getByTestId('u8-card-cost-value').textContent).toBe('$12.34 (추정)');
    expect(screen.getAllByTestId('u8-org-name').map((n) => n.textContent)).toEqual([
      'demo-data',
      'demo-platform',
      '미분류',
    ]);
    // A preset uses today in the server's zone (meta.timeZone UTC) and goes into the address.
    await userEvent.click(screen.getByText('이번 달'));
    const range = reportPresetRange('this-month', dateInZone(Date.now(), 'UTC'));
    await waitFor(() =>
      expect(window.location.search).toBe(`?preset=this-month&from=${range.from}&to=${range.to}`),
    );
    expect(await screen.findByTestId('u8-period-text')).toBeTruthy();
    expect(screen.queryByTestId('u8-period-sample')).toBeNull();
  });

  it('aborts the request a period change replaces (NFR1.65)', async () => {
    fake.hang.add(summaryPath);
    renderApp(reportsUrl);
    await waitFor(() => expect(fake.calls.some((c) => c.path === summaryPath)).toBe(true));
    const first = fake.calls.find((c) => c.path === summaryPath)!;
    // The zone is known from the first answer only, so pick custom dates through the address.
    act(() => {
      window.history.pushState(null, '', '/reports?preset=custom&from=2026-09-01&to=2026-09-30');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await screen.findByTestId('u8-report-area');
    expect(first.signal?.aborted).toBe(true);
    expect(fake.calls.at(-1)?.path).toBe('/reports/summary?from=2026-09-01&to=2026-09-30');
  });

  it('shows the empty state with the intents in flight and no export (BR62.7, AC5.2.2)', async () => {
    fake.summary = (period) =>
      summaryOf([], {
        period: { ...(period ?? SAMPLE), timeZone: 'UTC' },
        hasActivity: false,
        totals: metrics({ inFlightIntents: 2 }),
      });
    renderApp(reportsUrl);
    expect((await screen.findByTestId('u8-empty')).textContent).toBe('이 기간에는 활동이 없습니다');
    expect(screen.getByTestId('u8-empty-in-flight').textContent).toBe(
      '이 기간 끝에 진행 중이던 인텐트 2개(이 기간 활동 없음)',
    );
    // U41: one menu, off (no four buttons any more), drawn in the page head.
    expect(unavailable(exportTrigger())).toBe(true);
    expect(screen.getByTestId('u8-header-actions').contains(exportTrigger())).toBe(true);
  });

  it('reports a failed request as a shell error and offers to try again', async () => {
    fake.fail = new ApiClientError('READ_IN_PROGRESS', 409, 'req-1');
    renderApp(reportsUrl);
    expect((await screen.findByTestId('u8-error')).textContent).toBe(
      '불러오지 못했습니다. 다시 시도해 주세요.',
    );
    expect(screen.getByText('기록을 읽는 중입니다. 잠시 뒤에 다시 시도하세요.')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(await screen.findByTestId('u8-report-area')).toBeTruthy();
  });

  it('marks the export menu busy so no other format can be chosen while it runs (NFR7.18)', async () => {
    let finish: (blob: Blob) => void = () => undefined;
    vi.mocked(renderReport).mockImplementation(
      () => new Promise<Blob>((resolve) => (finish = resolve)),
    );
    renderApp(reportsUrl);
    await screen.findByTestId('u8-report-area');
    await chooseExport('PDF');
    // Cloudscape's loading state: the menu is busy (aria-disabled) and its items are closed.
    await waitFor(() => expect(unavailable(exportTrigger())).toBe(true));
    expect(screen.queryByRole('menuitem', { name: 'CSV' })).toBeNull();
    expect(vi.mocked(renderReport).mock.calls[0]?.[0]).toBe(screen.getByTestId('u8-report-area'));
    await act(async () => finish(new Blob(['%PDF-1.3'], { type: 'application/pdf' })));
    await waitFor(() => expect(unavailable(exportTrigger())).toBe(false));
    expect(exportTrigger().textContent).toContain('내보내기');
    expect(created).toHaveLength(1);
  });

  it('starts no download and shows an error notice when drawing fails (NFR6.67, NFR6.71)', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(renderReport).mockRejectedValue(new TypeError('canvas exploded with secret text'));
    renderApp(reportsUrl);
    await screen.findByTestId('u8-report-area');
    await chooseExport('PNG');
    expect((await screen.findByTestId('u8-export-error')).textContent).toBe(
      '내보내지 못했습니다. 다시 시도해 주세요',
    );
    expect(created).toHaveLength(0);
    expect(errors).toHaveBeenCalledWith('u8-export-failed', 'png', 'TypeError');
    await waitFor(() => expect(unavailable(exportTrigger())).toBe(false));
    errors.mockRestore();
  });

  it('downloads the CSV and Markdown from the same summary and announces the file (W35 step 4)', async () => {
    renderApp(reportsUrl);
    await screen.findByTestId('u8-report-area');
    const before = fake.calls.length;
    await chooseExport('CSV');
    await waitFor(() =>
      expect(screen.getByTestId('u8-export-live').textContent).toContain(
        '내려받았습니다: atlas-summary-2026-10-01_2026-10-31.csv',
      ),
    );
    const bytes = new Uint8Array(await created[0]!.arrayBuffer());
    // UTF-8 BOM, then the header (Blob.text() would drop the BOM).
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder('utf-8').decode(bytes.slice(3))).toMatch(/^row_type,org,/);
    await chooseExport('Markdown');
    await waitFor(() => expect(created).toHaveLength(2));
    expect(await created[1]!.text()).toContain('# 기간 요약');
    // Text exports never ask the server again (BR63.2).
    expect(fake.calls.length).toBe(before);
    expect(renderReport).not.toHaveBeenCalled();
  });
});
