// U41 cost view (BR414.1, BR415.1, NFR9.411): the cents moved from donut-slices.ts (and still
// re-exported there as centsOf), the entry's state of the cost screen from the summary alone,
// and the ranking's share of the period total.
import { describe, expect, it } from 'vitest';
import type { CostSummary } from '../../../src/shared/contracts/index.ts';
import { EMPTY_CELL } from '../../../src/web/app-shell/visual/table-cells.ts';
import { centsOf } from '../../../src/web/u5-cost/charts/donut-slices.ts';
import { costShell, rankingShare, toCents } from '../../../src/web/u5-cost/cost-view.ts';

type ShellInput = Pick<CostSummary, 'hasCostEver' | 'totalUsd' | 'hasUnpriced'>;
const summary = (over: Partial<ShellInput> = {}): ShellInput => ({
  hasCostEver: true,
  totalUsd: '12.34',
  hasUnpriced: false,
  ...over,
});

describe('toCents', () => {
  it('reads the U5 money text as integer cents, null for none or a broken text', () => {
    expect([toCents('12.34'), toCents('12.3'), toCents('12'), toCents('0.00')]).toEqual([
      1234, 1230, 1200, 0,
    ]);
    expect([toCents('-0.05'), toCents('-12.34')]).toEqual([-5, -1234]);
    expect([toCents(null), toCents('x.y')]).toEqual([null, null]);
    // A third decimal is cut, never rounded (the server sends two).
    expect(toCents('1.239')).toBe(123);
  });

  it('is still the donut slices centsOf (the chunk imports the entry)', () => {
    expect(centsOf).toBe(toCents);
  });
});

describe('costShell', () => {
  it('is no-record when the scope never had a stage cost', () => {
    expect(costShell(summary({ hasCostEver: false }))).toBe('no-record');
    expect(costShell(summary({ hasCostEver: false, totalUsd: '0.00' }))).toBe('no-record');
  });

  it('is zero when the period has no cost and no unpriced stage', () => {
    expect(costShell(summary({ totalUsd: '0.00' }))).toBe('zero');
    expect(costShell(summary({ totalUsd: 'broken' }))).toBe('zero');
  });

  it('draws the containers for a priced total and for unpriced stages only', () => {
    expect(costShell(summary())).toBe('containers');
    expect(costShell(summary({ totalUsd: '0.00', hasUnpriced: true }))).toBe('containers');
    expect(costShell(summary({ totalUsd: '0.01' }))).toBe('containers');
  });
});

describe('rankingShare', () => {
  it('is the intent cents over the total cents with one decimal', () => {
    expect(rankingShare('41.20', '100.00')).toEqual({ fill: 41.2, text: '41.2%' });
    expect(rankingShare('1.00', '3.00')).toEqual({ fill: 100 / 3, text: '33.3%' });
    expect(rankingShare('100.00', '100.00')).toEqual({ fill: 100, text: '100.0%' });
  });

  it('says <0.1% for a share above 0 and under 0.05%, and 0% for nothing', () => {
    expect(rankingShare('0.04', '100.00')).toEqual({ fill: 0.04, text: '<0.1%' });
    expect(rankingShare('0.05', '100.00')).toEqual({ fill: 0.05, text: '0.1%' });
    expect(rankingShare('0.00', '100.00')).toEqual({ fill: 0, text: '0%' });
  });

  it('draws no bar and the empty mark without a usable total or amount', () => {
    const none = { fill: null, text: EMPTY_CELL };
    expect(rankingShare('1.00', null)).toEqual(none);
    expect(rankingShare('1.00', '0.00')).toEqual(none);
    expect(rankingShare('1.00', '-1.00')).toEqual(none);
    expect(rankingShare(null, '10.00')).toEqual(none);
    expect(rankingShare('-0.01', '10.00')).toEqual(none);
    expect(rankingShare('x', '10.00')).toEqual(none);
  });

  it('keeps the bar fill within 0-100 when a part exceeds the total', () => {
    expect(rankingShare('150.00', '100.00')).toEqual({ fill: 100, text: '150.0%' });
  });
});
