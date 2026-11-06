// U13 the three cost chart states (BR95.4, reliability-design.md section 3). Pure: from the
// /cost/summary answer and, once it arrived, the /cost/daily answer of the same scope and
// period, what the charts show:
//   no-record     - the scope never had a stage cost (the earlier U5 reason sentence);
//   unpriced-only - stage costs in the period, but none with a known amount;
//   zero          - no cost in the period at all;
//   ok            - the donuts and the line.
import type { CostDaily, CostSummary } from '../../../shared/contracts/index.ts';
import { centsOf } from './donut-slices.ts';

export type CostChartState = 'no-record' | 'unpriced-only' | 'zero' | 'ok';

export interface CostChartStatus {
  readonly state: CostChartState;
  /** Stage costs of unknown amount in the period (from the daily line; 0 before it arrives). */
  readonly unknownCount: number;
}

export function costChartState(
  summary: Pick<CostSummary, 'hasCostEver' | 'totalUsd' | 'hasUnpriced'>,
  daily: Pick<CostDaily, 'hasCostEver' | 'points'> | null,
): CostChartStatus {
  const unknownCount = daily?.points.reduce((n, p) => n + p.unknownCount, 0) ?? 0;
  if (!summary.hasCostEver || (daily !== null && !daily.hasCostEver)) {
    return { state: 'no-record', unknownCount };
  }
  const total = centsOf(summary.totalUsd) ?? 0;
  const dailyKnown = daily?.points.some((p) => p.usd !== '0.00') ?? false;
  if (total === 0 && !dailyKnown && (summary.hasUnpriced || unknownCount > 0)) {
    return { state: 'unpriced-only', unknownCount };
  }
  if (total === 0) return { state: 'zero', unknownCount };
  return { state: 'ok', unknownCount };
}
