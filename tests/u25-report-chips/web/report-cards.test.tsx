// U25 report trend cards (BR233.1-BR233.5, BR235.1; AC5.3.1; NFR3.251, NFR8.251): the
// decision-table rows as drawn (chip or words), the change in the secondary line (the value
// Box's next sibling), the cost note popover by keyboard (Enter opens, Esc closes, focus kept)
// for a chip and for "직전 자료 없음", the period label inside the chip, the neutral colour
// without goodDirection, no difference amounts, Korean and English.
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { PeriodDelta, TrendMetric } from '../../../src/shared/contracts/index.ts';
import { ChartMessages } from '../../../src/web/u8-reports-analytics/chart-messages.ts';
import { TrendLine } from '../../../src/web/u8-reports-analytics/TrendLine.tsx';
import { renderInShell } from '../../u12-dashboard-hero/web/helpers.tsx';

const FACTS = { previousHasData: true, costHasUnpriced: false };

function line(
  metric: TrendMetric,
  delta: Partial<PeriodDelta> | null,
  options: { facts?: typeof FACTS; periodLabel?: string; lang?: 'ko' | 'en' } = {},
) {
  return renderInShell(
    <ChartMessages>
      <TrendLine
        metric={metric}
        delta={
          delta === null
            ? null
            : { metric, current: 0, previous: 0, change: null, isNew: false, ...delta }
        }
        weekly={[]}
        periodLabel={options.periodLabel ?? '전주'}
        facts={options.facts ?? FACTS}
        thisWeekStart="2026-11-02"
      />
    </ChartMessages>,
    options.lang ?? 'ko',
  );
}

const change = () => screen.getByTestId('u8-trend-change');
const value = () => screen.getByTestId('u8-trend-text');

describe('U25 report trend cards (BR233)', () => {
  it('draws each decision-table row: chip up / down / new / none, words "—" and "직전 자료 없음"', () => {
    const rows: Array<[TrendMetric, Partial<PeriodDelta> | null, typeof FACTS, string, string]> = [
      [
        'completedIntents',
        { current: 12, previous: 10, change: 0.2 },
        FACTS,
        'chip',
        // U38 (BR386.3): no sign before the figure.
        '▲20%증가(전주)',
      ],
      [
        'decisionCount',
        { current: 9, previous: 12, change: -0.25 },
        FACTS,
        'chip',
        '▼25%감소(전주)',
      ],
      ['inFlightIntents', { current: 3, previous: 0, isNew: true }, FACTS, 'chip', '—신규(전주)'],
      ['elapsedHours', { current: 0, previous: 0 }, FACTS, 'chip', '—변화 없음(전주)'],
      ['waitHours', { current: null, previous: 2 }, FACTS, 'words', '—'],
      [
        'waitHours',
        { current: 2, previous: 1 },
        { ...FACTS, previousHasData: false },
        'words',
        '직전 자료 없음',
      ],
      ['completedIntents', null, FACTS, 'words', '—'],
    ];
    for (const [metric, delta, facts, kind, text] of rows) {
      const { unmount } = line(metric, delta, { facts });
      expect(change().dataset.kind, text).toBe(kind);
      expect(change().textContent, text).toBe(text);
      unmount();
    }
  });

  it('shows the current value in the value row and the change in the secondary line under it', () => {
    line('costUsd', { current: '2976.16', previous: '106.85', change: 26.853 });
    expect(value().textContent).toBe('$2976.16 (추정)');
    const number = value().closest('.atlas-number')!;
    const valueBox = number.parentElement!;
    expect(valueBox.nextElementSibling?.contains(change())).toBe(true);
    // U38 (BR386.4, AC6.2.5): 2685% rounds to 1000 or more, so the chip says "크게 늘어남"; the
    // exact "+2685%" is in its popover (tests/u38-shared-components/web/delta-chip.test.tsx).
    expect(change().textContent).toBe('▲크게 늘어남(전주)');
    // The difference amount ("▲ $2,869.31") is no longer drawn (BR233.5).
    expect(screen.getByTestId('u8-trend-line').textContent).not.toContain('2869');
  });

  it('opens the cost note of a chip with Enter, closes it with Esc and keeps the focus (BR233.4)', async () => {
    const user = userEvent.setup();
    line(
      'costUsd',
      { current: '12.00', previous: '10.00', change: 0.2, goodDirection: 'down' },
      { facts: { ...FACTS, costHasUnpriced: true } },
    );
    const trigger = screen.getByTestId('delta-chip-note-trigger');
    await user.tab();
    expect(document.activeElement).toBe(trigger);
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('delta-chip-note').textContent).toBe('(일부 금액 모름)');
    fireEvent.keyDown(trigger, { key: 'Escape', keyCode: 27 });
    expect(screen.queryByTestId('delta-chip-note')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    // The note is in the popover, not on the line. U38: no sign before the figure.
    expect(change().textContent).toBe('▲20%증가(전주)');
  });

  it('puts the cost note behind its own icon beside "직전 자료 없음", never beside "—"', async () => {
    const user = userEvent.setup();
    const { unmount } = line(
      'costUsd',
      { current: '12.00', previous: '0.00' },
      { facts: { previousHasData: false, costHasUnpriced: true } },
    );
    const trigger = screen.getByTestId('u8-trend-words-note-trigger');
    expect(trigger.getAttribute('aria-label')).toBe('비용 단서 보기');
    await user.tab();
    expect(document.activeElement).toBe(trigger);
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('u8-trend-words-note').textContent).toBe('(일부 금액 모름)');
    fireEvent.keyDown(trigger, { key: 'Escape', keyCode: 27 });
    expect(screen.queryByTestId('u8-trend-words-note')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    unmount();
    line(
      'costUsd',
      { current: null, previous: '1.00' },
      { facts: { ...FACTS, costHasUnpriced: true } },
    );
    expect(screen.queryByTestId('u8-trend-words-note-trigger')).toBeNull();
    expect(screen.queryByTestId('delta-chip-note-trigger')).toBeNull();
  });

  it('colours by the server good direction and falls back to neutral without one (C47)', () => {
    const { unmount } = line('costUsd', {
      current: '12.00',
      previous: '10.00',
      change: 0.2,
      goodDirection: 'down',
    });
    expect(screen.getByTestId('delta-chip-body').dataset.meaning).toBe('delta.bad');
    unmount();
    const good = line('completedIntents', {
      current: 12,
      previous: 10,
      change: 0.2,
      goodDirection: 'up',
    });
    expect(screen.getByTestId('delta-chip-body').dataset.meaning).toBe('delta.good');
    good.unmount();
    line('elapsedHours', { current: 12, previous: 10, change: 0.2 });
    expect(screen.getByTestId('delta-chip-body').dataset.meaning).toBe('delta.neutral');
  });

  it('draws the period label inside the chip, and the words in English too (NFR8.251)', () => {
    const { unmount } = line(
      'waitHours',
      { current: 6.25, previous: 5, change: 0.25 },
      { periodLabel: 'prior 366 days', lang: 'en' },
    );
    expect(value().textContent).toBe('6.3 h');
    expect(within(change()).getByTestId('delta-chip-period').textContent).toBe('(prior 366 days)');
    expect(within(change()).getByTestId('delta-chip-state').textContent).toBe('Up');
    unmount();
    line(
      'waitHours',
      { current: 2, previous: 1 },
      { facts: { ...FACTS, previousHasData: false }, lang: 'en' },
    );
    expect(change().textContent).toBe('No earlier data');
  });

  it('keeps "—" in both rows while the trend is missing', () => {
    line('decisionCount', null);
    expect(value().textContent).toBe('—');
    expect(change().textContent).toBe('—');
    expect(screen.queryByTestId('delta-chip')).toBeNull();
  });
});
