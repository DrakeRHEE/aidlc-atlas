// U41 report numbers (BR412.1, BR412.2; AC9.7.1, AC9.7.3; 2.2 table): the period summary cards
// are the metric step in five columns of at least 160 px (the skeleton in the same layout), the
// "직전 기간 대비" cards are the display step, and a change of 1000% or more reads "크게
// 늘어남" with its exact value in the popover. Made-up answers (the U8 test fakes).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import {
  makeU8Fake,
  SAMPLE,
  trendOf,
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
});

const URL_SAMPLE = `/reports?preset=custom&from=${SAMPLE.from}&to=${SAMPLE.to}`;
const WAIT = { timeout: 5000 };
const CARDS = ['completed', 'in-flight', 'elapsed', 'cost', 'decisions'];
/** The ColumnLayout grid around an element. */
const gridOf = (el: Element): HTMLElement => el.closest('[style*="grid-template-columns"]')!;

describe('U41 report numbers', () => {
  it('draws the five period cards at the metric step in a five-column layout', async () => {
    renderApp(URL_SAMPLE);
    await screen.findByTestId('u8-report-area');
    const roots = CARDS.map((c) => screen.getByTestId(`u8-card-${c}`));
    expect(roots.every((r) => r.classList.contains('atlas-metric--metric'))).toBe(true);
    const grid = gridOf(roots[0]!);
    expect(grid.style.gridTemplateColumns).toBe('repeat(5, minmax(0, 1fr))');
    expect(roots.every((r) => gridOf(r) === grid)).toBe(true);
  });

  it('keeps the skeleton in the same five-column layout while the summary loads', async () => {
    fake.hang.add(`/reports/summary?from=${SAMPLE.from}&to=${SAMPLE.to}`);
    renderApp(URL_SAMPLE);
    const skeleton = await screen.findByTestId('u8-summary-skeleton');
    const grid = skeleton.querySelector<HTMLElement>('[style*="grid-template-columns"]')!;
    expect(grid.style.gridTemplateColumns).toBe('repeat(5, minmax(0, 1fr))');
    expect(grid.children).toHaveLength(5);
  });

  it('draws the six "직전 기간 대비" cards at the display step', async () => {
    renderApp(URL_SAMPLE);
    await waitFor(() => expect(screen.getAllByTestId('u8-trend-line')).toHaveLength(6), WAIT);
    const frames = screen
      .getAllByTestId('u8-trend-line')
      .map((l) => l.querySelector('.atlas-metric')!);
    expect(frames.every((f) => !f.classList.contains('atlas-metric--metric'))).toBe(true);
    expect(frames.every((f) => f.querySelector('.atlas-number') !== null)).toBe(true);
  });

  it('reads +3366% as 크게 늘어남 with the exact value in its popover (BR412.2)', async () => {
    const user = userEvent.setup();
    fake.trend = (period) => {
      const base = trendOf(period);
      return {
        ...base,
        deltas: base.deltas.map((d) =>
          d.metric === 'decisionCount' ? { ...d, current: 3466, previous: 100, change: 33.66 } : d,
        ),
      };
    };
    renderApp(URL_SAMPLE);
    await waitFor(() => expect(screen.getAllByTestId('u8-trend-line')).toHaveLength(6), WAIT);
    const card = screen
      .getAllByTestId('u8-trend-line')
      .find((l) => l.getAttribute('data-metric') === 'decisionCount')!;
    expect(within(card).getByTestId('delta-chip-state').textContent).toBe('크게 늘어남');
    expect(within(card).queryByTestId('delta-chip-pct')).toBeNull();
    await user.click(within(card).getByTestId('delta-chip-note-trigger'));
    expect((await screen.findByTestId('delta-chip-exact')).textContent).toBe('정확한 값: +3366%');
  });
});
