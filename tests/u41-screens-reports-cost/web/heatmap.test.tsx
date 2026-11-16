// U41 activity heatmap (BR413.1-BR413.5; NFR3.413, NFR3.415, NFR3.416, NFR6.411; AC9.7.4): the
// step and fill variable of each cell, the count shown on steps 3-5 only, the tooltip on the
// aria-hidden fill (never the cell), the focus line, the five-swatch legend with its ranges,
// the h2 head with [사람 활동만] and the TableViewToggle, the table in the grid's place (never
// both), and no toggle while loading, failed or empty. Made-up answers (the U8 test fakes).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActivityHeatmap } from '../../../src/shared/contracts/index.ts';
import { apiGet } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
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

let fake: FakeU8;
beforeEach(() => {
  fake = makeU8Fake();
  vi.mocked(apiGet).mockImplementation(u8Handlers(fake).apiGet as typeof apiGet);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

const URL_SAMPLE = `/reports?preset=custom&from=${SAMPLE.from}&to=${SAMPLE.to}`;
const WAIT = { timeout: 5000 };
const cells = () => screen.getAllByTestId('u8-heat-cell');
const cellAt = (day: number, hour: number) => cells()[day * 24 + hour]!;
const heatmap = () => screen.getByTestId('u8-heatmap');
const toggleButton = () => within(heatmap()).queryByTestId('table-view-toggle-button');

/** Monday 0-10 hold 0, 1, 2, ..., 10 (max 10): every step appears. */
function ladder(period: { from: string; to: string }, humanOnly: boolean): ActivityHeatmap {
  const grid = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  for (let h = 0; h <= 10; h += 1) grid[0]![h] = h;
  const total = grid.flat().reduce((n, c) => n + c, 0);
  return { period, humanOnly, cells: grid, max: 10, total };
}

async function drawn() {
  renderApp(URL_SAMPLE);
  await waitFor(() => expect(cells()).toHaveLength(168), WAIT);
}

describe('U41 heatmap cells', () => {
  beforeEach(() => {
    fake.activity = ladder;
  });

  it('gives each cell its step and the step colour, no fill for 0', async () => {
    await drawn();
    // max 10: 1-2 -> 1, 3-4 -> 2, 5-6 -> 3, 7-8 -> 4, 9-10 -> 5.
    expect([0, 1, 2, 3, 5, 6, 7, 9, 10].map((h) => cellAt(0, h).getAttribute('data-step'))).toEqual(
      ['0', '1', '1', '2', '3', '3', '4', '5', '5'],
    );
    const fill = (h: number) => within(cellAt(0, h)).getByTestId('u8-heat-fill');
    expect(fill(5).style.backgroundColor).toBe('var(--atlas-g-heat-3)');
    expect(fill(10).style.backgroundColor).toBe('var(--atlas-g-heat-5)');
    expect(fill(0).style.backgroundColor).toBe('');
    // Opaque steps: no opacity left on the fill.
    expect(fill(10).style.opacity).toBe('');
  });

  it('shows the count on steps 3-5 only; every cell keeps its whole name', async () => {
    await drawn();
    const visible = (h: number) =>
      Array.from(cellAt(0, h).querySelectorAll('span')).some(
        (s) => s.textContent === String(h) && s.style.position === 'relative',
      );
    expect([1, 3, 4, 5, 7, 10].map(visible)).toEqual([false, false, false, true, true, true]);
    expect(cellAt(0, 5).textContent).toBe('월요일 5시 5건');
    expect(cellAt(0, 1).textContent).toBe('월요일 1시 1건');
    const count = Array.from(cellAt(0, 5).querySelectorAll('span')).find(
      (s) => s.textContent === '5',
    )!;
    expect(count.style.color).toBe('var(--atlas-t-heat-strong)');
  });

  it('puts the tooltip on the aria-hidden fill, never on the cell (NFR3.415)', async () => {
    await drawn();
    const cell = cellAt(0, 3);
    expect(cell.hasAttribute('title')).toBe(false);
    const fill = within(cell).getByTestId('u8-heat-fill');
    expect(fill.getAttribute('title')).toBe('월요일 3시 3건');
    expect(fill.getAttribute('aria-hidden')).toBe('true');
  });

  it('writes the focused cell in an aria-hidden line under the grid, empty before', async () => {
    const user = userEvent.setup();
    await drawn();
    const line = screen.getByTestId('u8-heatmap-focus');
    expect(line.getAttribute('aria-hidden')).toBe('true');
    expect(line.textContent).toBe('');
    cellAt(0, 0).focus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    await waitFor(() => expect(line.textContent).toBe('월요일 2시 2건'));
  });

  it('draws five swatches between 적음 and 많음 with their count ranges', async () => {
    await drawn();
    const legend = screen.getByTestId('u8-heatmap-legend');
    const swatches = within(legend).getAllByTestId('u8-heatmap-swatch');
    expect(swatches.map((s) => s.style.backgroundColor)).toEqual(
      [1, 2, 3, 4, 5].map((n) => `var(--atlas-g-heat-${n})`),
    );
    expect(swatches.map((s) => s.textContent)).toEqual([
      '단계 1: 1~2건',
      '단계 2: 3~4건',
      '단계 3: 5~6건',
      '단계 4: 7~8건',
      '단계 5: 9~10건',
    ]);
    expect(legend.textContent!.startsWith('적음')).toBe(true);
    expect(legend.textContent!.endsWith('많음')).toBe(true);
  });

  it('says 해당 없음 for a step no count reaches (max 1)', async () => {
    fake.activity = (period, humanOnly) => {
      const grid = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
      grid[2]![4] = 1;
      return { period, humanOnly, cells: grid, max: 1, total: 1 };
    };
    await drawn();
    expect(
      within(screen.getByTestId('u8-heatmap-legend'))
        .getAllByTestId('u8-heatmap-swatch')
        .map((s) => s.textContent),
    ).toEqual([
      '단계 1: 해당 없음',
      '단계 2: 해당 없음',
      '단계 3: 해당 없음',
      '단계 4: 해당 없음',
      '단계 5: 1~1건',
    ]);
    expect(cellAt(2, 4).getAttribute('data-step')).toBe('5');
  });
});

describe('U41 heatmap container', () => {
  it('has one h2 head with [사람 활동만] and [표로 보기] in its actions (NFR3.416)', async () => {
    await drawn();
    const heads = within(heatmap()).getAllByRole('heading');
    expect(heads.map((h) => [h.tagName, h.textContent])).toEqual([['H2', '요일·시간별 활동']]);
    expect(within(heatmap()).getByRole('checkbox')).toBeTruthy();
    expect(toggleButton()?.textContent).toBe('표로 보기');
  });

  it('swaps the grid and the table in one place, the focus on the toggle, the cell kept', async () => {
    const user = userEvent.setup();
    await drawn();
    cellAt(1, 10).focus();
    const chart = screen.getByTestId('u8-heatmap-chart');
    await user.click(toggleButton()!);
    expect(chart.hidden).toBe(true);
    expect(screen.getByTestId('u8-heatmap-table')).toBeTruthy();
    expect(document.activeElement).toBe(toggleButton());
    await user.click(toggleButton()!);
    expect(chart.hidden).toBe(false);
    expect(screen.queryByTestId('u8-heatmap-table')).toBeNull();
    // The remembered cell is still the one Tab stop.
    expect(cellAt(1, 10).tabIndex).toBe(0);
  });

  it('draws no toggle while the counts load or failed, nor for an empty period (NFR6.411)', async () => {
    const user = userEvent.setup();
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => (release = resolve));
    const handlers = u8Handlers(fake);
    vi.mocked(apiGet).mockImplementation((async (path: string, options?: never) => {
      if (path.startsWith('/reports/activity')) await held;
      return handlers.apiGet(path, options);
    }) as typeof apiGet);
    renderApp(URL_SAMPLE);
    await screen.findByTestId('u8-heatmap-live', {}, WAIT);
    expect(toggleButton()).toBeNull();
    fake.chartFail.add('/reports/activity');
    release();
    await screen.findByTestId('u8-heatmap-failed', {}, WAIT);
    expect(toggleButton()).toBeNull();
    fake.chartFail.delete('/reports/activity');
    fake.activity = (period, humanOnly) => ({
      ...ladder(period, humanOnly),
      cells: Array.from({ length: 7 }, () => new Array<number>(24).fill(0)),
      max: 0,
      total: 0,
    });
    await user.click(within(heatmap()).getByRole('button', { name: '다시 시도' }));
    await screen.findByTestId('u8-heatmap-empty', {}, WAIT);
    expect(toggleButton()).toBeNull();
  });
});
