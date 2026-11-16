// U13 donut slices of the cost screen (BR95.2, entities.md ShareSlice). Pure: from the C6
// byModel / byAgent rows of /cost/summary (already sorted by amount, unpriced rows last) and
// the period total, the slices the donut draws - the priced rows in order, the first nine with
// the U10 model/agent colours 1-9, the tenth and later as one "other" slice (neutral) whose
// amount is their cent sum and whose share is that sum over the priced sum (not a sum of
// rounded shares) - plus what the donut cannot show: unpriced rows and the cents between the
// slices and the total (the rounding differences and partly unpriced stages).
// U41 (BR414.2, SG-30): six named slices on both sides (models were 9, agents 8), then "other".
import type { ShareRow } from '../../../shared/contracts/index.ts';
// U28 (BR262.1, BR262.2): the side picks the palette and the named count - the model colours
// for models, the agent colours for agents - the same rule and count as the share bars.
import { semanticColor } from '../../app-shell/visual/index.ts';
import { toCents } from '../cost-view.ts';
import {
  NAMED_COLORS_BY_SIDE,
  NAMED_SHARE_COLORS,
  sideColor,
  type ShareSide,
} from '../share-colors.ts';

/**
 * The slices of the first named rows (six since U41); the rest becomes one other slice. U14
 * (BR105.1): the same count as the share bars' colour rule (share-colors.ts), so a row has one
 * colour in the donut and in the bars.
 */
export const NAMED_SLICE_COUNT = NAMED_SHARE_COLORS;

export interface DonutSlice {
  /** The record name (shareName() turns 'main' into screen words); '' for the other slice. */
  readonly name: string;
  readonly cents: number;
  /** One decimal: the U5 percent of the row, or the other slice's own share. */
  readonly percent: number;
  /** A var() reference (BR80.6). */
  readonly color: string;
  readonly isOther: boolean;
}

export interface DonutModel {
  readonly slices: readonly DonutSlice[];
  readonly totalCents: number;
  /** Rows without a known amount (they stay in the table only). */
  readonly unknownRows: number;
  /** totalCents minus the slices' cents (shown under the donut when not 0). */
  readonly diffCents: number;
}

/**
 * '12.34' / '-0.01' (the U5 money text) as integer cents; null stays null. U41: the entry's
 * cost-view.ts toCents under its earlier name (the entry's cost state needs it too).
 */
export { toCents as centsOf } from '../cost-view.ts';

/** Integer cents as the U5 money text: 1234 -> '12.34', -1 -> '-0.01'. */
export function usdOfCents(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/** BR95.2: the donut of one share table (default: the model side, as before U28). */
export function donutSlices(
  rows: readonly ShareRow[],
  totalUsd: string,
  side: ShareSide = 'model',
): DonutModel {
  const named = NAMED_COLORS_BY_SIDE[side];
  const totalCents = toCents(totalUsd) ?? 0;
  const priced: Array<{ row: ShareRow; cents: number }> = [];
  let unknownRows = 0;
  for (const row of rows) {
    const cents = toCents(row.usd);
    if (cents === null) unknownRows += 1;
    else priced.push({ row, cents });
  }
  const pricedSum = priced.reduce((n, p) => n + p.cents, 0);
  const slices: DonutSlice[] = priced.slice(0, named).map((p, i) => ({
    name: p.row.name,
    cents: p.cents,
    percent: p.row.percent ?? 0,
    color: sideColor(side, i),
    isOther: false,
  }));
  const rest = priced.slice(named);
  if (rest.length > 0) {
    const cents = rest.reduce((n, p) => n + p.cents, 0);
    slices.push({
      name: '',
      cents,
      percent: pricedSum > 0 ? Math.round((cents * 1000) / pricedSum) / 10 : 0,
      color: semanticColor('neutral').graphic,
      isOther: true,
    });
  }
  const sliceSum = slices.reduce((n, s) => n + s.cents, 0);
  return { slices, totalCents, unknownRows, diffCents: totalCents - sliceSum };
}
