// U13 the three cost chart states (BR95.4, AC6.1.2): no record, unpriced only (by the summary
// or by the daily line), a true zero, and ok.
import { describe, expect, it } from 'vitest';
import type { CostDaily, DailyCostPoint } from '../../../src/shared/contracts/index.ts';
import { costChartState } from '../../../src/web/u5-cost/charts/cost-chart-state.ts';

const point = (usd: string, unknownCount = 0): DailyCostPoint => ({
  date: '2026-10-01',
  usd,
  knownCount: usd === '0.00' ? 0 : 1,
  unknownCount,
});
const daily = (
  points: DailyCostPoint[],
  hasCostEver = true,
): Pick<CostDaily, 'hasCostEver' | 'points'> => ({
  hasCostEver,
  points,
});

describe('U13 costChartState (BR95.4)', () => {
  it('says no-record when the scope never had a cost (summary or daily line)', () => {
    const none = { hasCostEver: false, totalUsd: '0.00', hasUnpriced: false };
    expect(costChartState(none, null).state).toBe('no-record');
    const some = { hasCostEver: true, totalUsd: '0.00', hasUnpriced: false };
    expect(costChartState(some, daily([], false)).state).toBe('no-record');
  });

  it('says unpriced-only from the summary flag or from the daily unknown counts', () => {
    const flagged = { hasCostEver: true, totalUsd: '0.00', hasUnpriced: true };
    expect(costChartState(flagged, null)).toEqual({ state: 'unpriced-only', unknownCount: 0 });
    const plain = { hasCostEver: true, totalUsd: '0.00', hasUnpriced: false };
    expect(costChartState(plain, daily([point('0.00', 2), point('0.00', 1)]))).toEqual({
      state: 'unpriced-only',
      unknownCount: 3,
    });
  });

  it('says zero for a period without any cost', () => {
    const plain = { hasCostEver: true, totalUsd: '0.00', hasUnpriced: false };
    expect(costChartState(plain, daily([point('0.00'), point('0.00')])).state).toBe('zero');
    expect(costChartState(plain, null).state).toBe('zero');
  });

  it('says ok when the period has a known amount (with or without unknown ones)', () => {
    const priced = { hasCostEver: true, totalUsd: '1.25', hasUnpriced: true };
    expect(costChartState(priced, daily([point('1.25', 1)]))).toEqual({
      state: 'ok',
      unknownCount: 1,
    });
  });
});
