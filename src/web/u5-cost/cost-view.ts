// U41 cost view (BR414.1, BR415.1; nfr-design/performance-design.md section 2, NFR9.411). Pure,
// in the first-screen bundle:
//   toCents      - the U5 money text as integer cents (moved here from charts/donut-slices.ts,
//                  which re-exports it as centsOf, so the lazy chunk may import the entry and
//                  never the other way round);
//   costShell    - from the /cost/summary answer only, whether the screen draws the three
//                  chart containers or one state box (no-record, zero); the lazy chunk refines
//                  the containers' content with the daily answer (costChartState);
//   rankingShare - an intent's share of the period total for the ranking's share bar and text.
import type { CostSummary } from '../../shared/contracts/index.ts';
import { EMPTY_CELL } from '../app-shell/visual/table-cells.ts';

/** '12.34' / '-0.01' (the U5 money text) as integer cents; null stays null. */
export function toCents(usd: string | null): number | null {
  if (usd === null) return null;
  const negative = usd.startsWith('-');
  const [whole = '0', fraction = ''] = (negative ? usd.slice(1) : usd).split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2));
  if (!Number.isFinite(cents)) return null;
  return negative ? -cents : cents;
}

/** What the cost screen draws under the total (BR414.1 state table). */
export type CostShell = 'no-record' | 'zero' | 'containers';

export function costShell(
  summary: Pick<CostSummary, 'hasCostEver' | 'totalUsd' | 'hasUnpriced'>,
): CostShell {
  if (!summary.hasCostEver) return 'no-record';
  if ((toCents(summary.totalUsd) ?? 0) === 0 && !summary.hasUnpriced) return 'zero';
  return 'containers';
}

export interface RankingShare {
  /** The bar's fill in percent, 0-100; null draws no bar. */
  readonly fill: number | null;
  /** '41.2%', '<0.1%', '0%', or the empty mark when there is no share. */
  readonly text: string;
}

const NO_SHARE: RankingShare = { fill: null, text: EMPTY_CELL };

/**
 * BR415.1: intent cents / period total cents x 100, one decimal. No total, a total of 0 or less,
 * or a missing or negative intent amount: no bar and the empty mark.
 */
export function rankingShare(intentUsd: string | null, totalUsd: string | null): RankingShare {
  const total = toCents(totalUsd);
  const part = toCents(intentUsd);
  if (total === null || total <= 0 || part === null || part < 0) return NO_SHARE;
  const percent = (part * 100) / total;
  const fill = Math.min(100, percent);
  if (part === 0) return { fill: 0, text: '0%' };
  if (percent < 0.05) return { fill, text: '<0.1%' };
  return { fill, text: `${percent.toFixed(1)}%` };
}
