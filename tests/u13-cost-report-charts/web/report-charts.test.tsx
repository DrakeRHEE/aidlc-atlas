// U13 report charts on the summary tab (BR96.3, BR97.2, BR98.1; AC6.3.1, AC6.4.1, AC6.4.3):
// the lazy chart place over the test api client (made-up C22 / C23 answers; Cloudscape drawn
// for real): six change lines with their eight-week images, the 7 x 24 heatmap with its words,
// the [사람 활동만] toggle (new request, focus kept), the keyboard (one Tab stop, the arrows,
// the cell remembered), the live line, the empty state, [표로 보기], and a failed trend kept to
// its lines.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet } from '../../../src/web/api/client.ts';
import { ReportChartsSlot } from '../../../src/web/u8-reports-analytics/ReportChartsSlot.tsx';
import { renderApp, renderWithCatalog } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import {
  activityOf,
  makeU8Fake,
  SAMPLE,
  u8Handlers,
  type FakeU8,
} from '../../u8-reports-analytics/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});

let fake: FakeU8;
beforeEach(() => {
  fake = makeU8Fake();
  vi.mocked(apiGet).mockImplementation(u8Handlers(fake).apiGet as typeof apiGet);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

const URL_SAMPLE = `/reports?preset=custom&from=${SAMPLE.from}&to=${SAMPLE.to}`;
const WAIT = { timeout: 5000 };
const cells = () => screen.getAllByTestId('u8-heat-cell');
const focused = () => document.activeElement?.textContent;
/** The count a cell shows (empty for 0). */
const shown = (cell: HTMLElement) =>
  cell.querySelector('span[style*="relative"]')?.textContent ?? '';

describe('U13 report charts', () => {
  it('draws six change lines with an eight-week image each (AC6.3.1)', async () => {
    renderApp(URL_SAMPLE);
    await waitFor(() => expect(screen.getAllByTestId('u8-trend-spark')).toHaveLength(6), WAIT);
    const lines = screen.getAllByTestId('u8-trend-line');
    expect(lines.map((l) => l.getAttribute('data-metric'))).toEqual([
      'completedIntents',
      'inFlightIntents',
      'elapsedHours',
      'waitHours',
      'costUsd',
      'decisionCount',
    ]);
    // U25 (BR233.1, BR233.2; code-summary.md): the value row is the current value and the change
    // is a chip in the secondary line with the period label inside it - the rise, the new
    // number and the equal values are still checked, on the chip (the difference "2개" is gone).
    const texts = screen.getAllByTestId('u8-trend-text').map((e) => e.textContent);
    expect(texts[0]).toBe('12');
    const changes = screen.getAllByTestId('u8-trend-change').map((e) => e.textContent);
    // U38 (BR386.3): the chip figure carries no sign ("▲+20%..." -> "▲20%...").
    expect(changes[0]).toBe('▲20%증가(직전 31일)');
    expect(changes[1]).toBe('—신규(직전 31일)');
    expect(changes[3]).toBe('—변화 없음(직전 31일)');
    const label = screen.getAllByTestId('u8-trend-spark')[0]!.getAttribute('aria-label')!;
    expect(label.startsWith('완료 인텐트, 최근 8주: 9월 7일 주 0, 9월 14일 주 1')).toBe(true);
    expect(label.split(', ').length).toBeGreaterThanOrEqual(8);
    expect(fake.chartCalls).toContain(`/reports/trend?from=${SAMPLE.from}&to=${SAMPLE.to}`);
    // The summary table above is unchanged.
    expect(screen.getByTestId('u8-report-area')).toBeTruthy();
  });

  it('draws 168 cells with their counts and asks humanOnly=true from the toggle, the focus staying on it (AC6.4.1)', async () => {
    const user = userEvent.setup();
    renderApp(URL_SAMPLE);
    await waitFor(() => expect(cells()).toHaveLength(168), WAIT);
    const tuesday10 = cells()[1 * 24 + 10]!;
    // The name is the content (hidden words around the shown count).
    expect(tuesday10.textContent).toBe('화요일 10시 34건');
    expect(shown(tuesday10)).toBe('34');
    expect(shown(cells()[5]!)).toBe('');
    expect(cells()[5]!.textContent).toBe('월요일 5시 0건');
    const toggle = within(screen.getByTestId('u8-heatmap-toggle')).getByRole('checkbox');
    await user.click(toggle);
    await waitFor(() => expect(shown(cells()[34]!)).toBe('8'));
    expect(fake.chartCalls.at(-1)).toBe(
      `/reports/activity?from=${SAMPLE.from}&to=${SAMPLE.to}&humanOnly=true`,
    );
    expect(document.activeElement).toBe(toggle);
    expect(screen.getByText('사람 활동 = 사람이 한 결정')).toBeTruthy();
  });

  it('keeps one Tab stop, moves with the arrows and comes back to the remembered cell', async () => {
    const user = userEvent.setup();
    renderApp(URL_SAMPLE);
    await waitFor(() => expect(cells()).toHaveLength(168), WAIT);
    expect(cells().filter((c) => c.tabIndex === 0)).toHaveLength(1);
    cells()[0]!.focus();
    expect(focused()).toBe('월요일 0시 1건');
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}');
    expect(focused()).toBe('화요일 2시 0건');
    await user.keyboard('{End}');
    expect(focused()).toBe('화요일 23시 0건');
    await user.keyboard('{Home}{ArrowUp}{ArrowUp}');
    expect(focused()).toBe('월요일 0시 1건');
    await user.keyboard('{ArrowDown}{ArrowRight}');
    // Leave the grid and come back: the cell left last is the one Tab stop.
    await user.tab();
    await user.tab({ shift: true });
    expect(focused()).toBe('화요일 1시 0건');
    expect(cells().filter((c) => c.tabIndex === 0)).toHaveLength(1);
  });

  it('announces loading, a failure (once), the human-only and the all-activity totals on the live line', async () => {
    const user = userEvent.setup();
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const base = fake.activity;
    fake.activity = (period, humanOnly) => base(period, humanOnly);
    const handlers = u8Handlers(fake);
    vi.mocked(apiGet).mockImplementation((async (path: string, options?: never) => {
      if (path.startsWith('/reports/activity')) await held;
      return handlers.apiGet(path, options);
    }) as typeof apiGet);
    renderApp(URL_SAMPLE);
    const live = await screen.findByTestId('u8-heatmap-live', {}, WAIT);
    expect(live.textContent).toBe('불러오는 중');
    release();
    await waitFor(() => expect(cells()).toHaveLength(168));
    expect(live.textContent).toBe('');
    await user.click(within(screen.getByTestId('u8-heatmap-toggle')).getByRole('checkbox'));
    await waitFor(() => expect(live.textContent).toBe('사람 활동만 보는 중 — 합계 9건'));
    fake.chartFail.add('/reports/activity');
    await user.click(within(screen.getByTestId('u8-heatmap-toggle')).getByRole('checkbox'));
    await waitFor(() => expect(live.textContent).toBe('불러오지 못함'));
    // The failure is written once: the visible failed box is the live line's content.
    expect(within(live).getByTestId('u8-heatmap-failed')).toBeTruthy();
    expect(screen.getAllByText('불러오지 못함')).toHaveLength(1);
    // Toggled off and loaded again: the live line says the total of all activity.
    fake.chartFail.delete('/reports/activity');
    await user.click(
      within(screen.getByTestId('u8-heatmap')).getByRole('button', { name: '다시 시도' }),
    );
    await waitFor(() => expect(live.textContent).toBe('전체 활동 — 합계 35건'));
    expect(screen.queryByTestId('u8-heatmap-failed')).toBeNull();
  });

  it('says there is no activity for an empty period (AC6.4.3)', async () => {
    fake.activity = (period, humanOnly) => {
      const empty = activityOf(period, humanOnly);
      return { ...empty, cells: empty.cells.map((row) => row.map(() => 0)), max: 0, total: 0 };
    };
    renderApp(URL_SAMPLE);
    // U46 (BR461.1): the sentence is the empty-state kit's title now.
    const empty = await screen.findByTestId('u8-heatmap-empty', {}, WAIT);
    expect((await within(empty).findByTestId('empty-state-title', {}, WAIT)).textContent).toBe(
      '이 기간에는 활동이 없습니다',
    );
    expect(screen.queryByTestId('u8-heatmap-grid')).toBeNull();
  });

  // U41 (BR413.4): [표로 보기] is the U38 TableViewToggle in the container head; the table takes
  // the grid's place and the focus stays on the toggle (it was moved to the table title before).
  it('shows the weekday x hour table with [표로 보기] in the grid place, the focus on the toggle', async () => {
    const user = userEvent.setup();
    renderApp(URL_SAMPLE);
    await waitFor(() => expect(cells()).toHaveLength(168), WAIT);
    const toggle = within(screen.getByTestId('u8-heatmap')).getByTestId('table-view-toggle-button');
    await user.click(toggle);
    const table = await screen.findByTestId('u8-heatmap-table');
    expect(within(table).getAllByRole('row')).toHaveLength(8);
    expect(within(table).getAllByRole('columnheader')).toHaveLength(25);
    expect(document.activeElement).toBe(toggle);
    expect(toggle.textContent).toBe('차트로 보기');
  });

  it('keeps a failed trend to its lines ("—") with [다시 시도], the heatmap still drawn', async () => {
    const user = userEvent.setup();
    fake.chartFail.add('/reports/trend');
    renderApp(URL_SAMPLE);
    await screen.findByTestId('u8-trend-failed', {}, WAIT);
    expect(screen.getAllByTestId('u8-trend-text').map((e) => e.textContent)).toEqual(
      new Array(6).fill('—'),
    );
    await waitFor(() => expect(cells()).toHaveLength(168));
    fake.chartFail.delete('/reports/trend');
    await user.click(
      within(screen.getByTestId('u8-trend')).getByRole('button', { name: '다시 시도' }),
    );
    await waitFor(() => expect(screen.getAllByTestId('u8-trend-spark')).toHaveLength(6));
  });

  it('keeps a chunk that cannot load to its place and loads it again on [다시 시도]', async () => {
    const user = userEvent.setup();
    let fail = true;
    const load = () =>
      fail
        ? Promise.reject(new Error('chunk'))
        : Promise.resolve({ default: () => <div data-testid="report-stub">ok</div> });
    renderWithCatalog(<ReportChartsSlot period={SAMPLE} timeZone="UTC" load={load as never} />);
    expect((await screen.findByTestId('u8-charts-failed')).textContent).toBe(
      '불러오지 못했습니다. 다시 시도해 주세요.',
    );
    fail = false;
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(await screen.findByTestId('report-stub')).toBeTruthy();
  });

  it('draws the charts also when the period has no activity in the summary', async () => {
    const base = fake.summary;
    fake.summary = (period) => ({ ...base(period), hasActivity: false });
    renderApp(URL_SAMPLE);
    await screen.findByTestId('u8-empty', {}, WAIT);
    await waitFor(() => expect(screen.getAllByTestId('u8-trend-line')).toHaveLength(6), WAIT);
  });
});
