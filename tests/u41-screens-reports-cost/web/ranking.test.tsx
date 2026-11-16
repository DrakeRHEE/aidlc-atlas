// U41 intent cost ranking (BR415.1, NFR3.417; requester FD Q4 A): rank · intent (the context as
// its secondary line) · share · cost, the two sticky columns and the pages kept, the share bar
// decorative and its text the value (one decimal, <0.1%, the empty mark without a total), the
// share column at BAR_COLUMN_WIDTH (70%, requester code generation Q2 A) so it measures at least
// 60% of the table, and long names breaking anywhere. Made-up rows.
import { screen, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { RankRow } from '../../../src/shared/contracts/index.ts';
import { Ranking } from '../../../src/web/u5-cost/Ranking.tsx';
import { BAR_COLUMN_WIDTH } from '../../../src/web/u5-cost/ShareBars.tsx';
import { renderInShell } from '../../u14-polish-fixes/web/helpers.tsx';

/** Captures the props Cloudscape Table gets (the U38 table rule test way). */
const seen: Array<Record<string, unknown>> = [];
vi.mock('@cloudscape-design/components/table', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@cloudscape-design/components/table')>();
  const Real = actual.default as unknown as (props: Record<string, unknown>) => ReactElement;
  return {
    ...actual,
    default: (props: Record<string, unknown>) => {
      seen.push(props);
      return <Real {...props} />;
    },
  };
});

const row = (rank: number, label: string, usd: string, context = 'shop · default'): RankRow => ({
  rank,
  intentKey: `github.com/demo/shop/default/${label}`,
  label,
  context,
  usd,
  inProgress: false,
  hasUnpriced: false,
});

const ROWS = [row(1, 'payments-v2', '41.20'), row(2, 'search', '0.04'), row(3, 'idle', '0.00')];

function draw(rows: readonly RankRow[] = ROWS, totalUsd = '100.00') {
  seen.length = 0;
  return renderInShell(
    <Ranking
      rows={rows}
      page={{ page: 1, pageSize: 20, total: rows.length }}
      totalUsd={totalUsd}
      onPage={() => undefined}
    />,
  );
}

const columns = () =>
  (seen.at(-1)!.columnDefinitions as Array<{ id: string; width?: string }>).map((c) => c.id);

describe('U41 ranking columns', () => {
  it('has rank, intent, share and cost, two sticky columns and the pages', () => {
    draw();
    expect(columns()).toEqual(['rank', 'intent', 'share', 'cost']);
    expect(seen.at(-1)!.stickyColumns).toEqual({ first: 2 });
    expect(seen.at(-1)!.pagination).toBeTruthy();
    expect(
      within(screen.getByTestId('u5-ranking'))
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['순위', '인텐트', '비중', '비용']);
  });

  it('puts the context under the intent link as a small secondary line', () => {
    draw();
    const link = screen.getAllByTestId('u5-ranking-link')[0]!;
    const context = screen.getAllByTestId('u5-ranking-context')[0]!;
    expect(link.textContent).toBe('payments-v2');
    expect(context.textContent).toBe('shop · default');
    expect(link.closest('.u5-wrap')).toBe(context.closest('.u5-wrap'));
  });

  it('writes the share as text, one decimal, <0.1% and 0%', () => {
    draw();
    expect(screen.getAllByTestId('u5-ranking-share').map((s) => s.textContent)).toEqual([
      '41.2%',
      '<0.1%',
      '0%',
    ]);
  });

  it('draws a decorative bar of the share on the whole cell', () => {
    draw();
    const bars = screen.getAllByTestId('u5-ranking-bar');
    expect(bars.map((b) => b.style.inlineSize)).toEqual(['41.2%', '0.04%', '0%']);
    expect(bars.every((b) => b.parentElement!.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(bars[0]!.parentElement!.classList.contains('u5-bar-track')).toBe(true);
    expect(bars[0]!.style.backgroundColor).toBe('var(--atlas-g-data-neutral)');
  });

  it('draws no bar and the empty mark without a period total', () => {
    draw(ROWS, '0.00');
    expect(screen.queryAllByTestId('u5-ranking-bar')).toHaveLength(0);
    expect(screen.getAllByTestId('u5-ranking-share')[0]!.textContent).toContain('—');
  });

  it('gives the share column 60% of the table and lets long names break anywhere', () => {
    draw([row(1, 'intent-very-long-name-'.repeat(3), '1.00', 'project-alpha · '.repeat(3))]);
    const share = (seen.at(-1)!.columnDefinitions as Array<{ id: string; width?: string }>).find(
      (c) => c.id === 'share',
    )!;
    expect(share.width).toBe(BAR_COLUMN_WIDTH);
    expect(screen.getByTestId('u5-ranking-link').closest('.u5-wrap')).not.toBeNull();
    expect(seen.at(-1)!.wrapLines).toBe(true);
  });
});
