// U23 saving estimate (FR2; BR213.1-BR213.3, BR213.7-BR213.9). Pure and total.
//   state = unset (no baseline) -> currency-mismatch (the baseline is not in the cost records'
//   currency, and nothing is converted) -> estimated / non-positive.
//   savedHours  = topFrMet x baseline.hoursPerTopFr - humanHours
//   amountCents = round(savedHours x hourlyRate x 100), half-up
// The two inputs are read over the SAME cumulative scope (BR213.1): the trace door gives no
// 8-week FR count, so the saving is the cumulative figure and the answer says so in its basis
// scope item (BR213.8), because the lead sentence and the hero are 8-week figures.
// The x100 conversion is reached only for USD (two decimals), since any other currency ends at
// currency-mismatch first (BR213.9).
import {
  COST_CURRENCY,
  type SavingsBasisItem,
  type SavingsEstimate,
} from '../../shared/contracts/index.ts';
import type { StoredBaseline } from './baseline-store.ts';

/** Which cumulative scope the saving was computed over (BR213.8). */
export type SavingsScope = 'cumulative' | 'intent';

export interface SavingsInput {
  /** The current mode's baseline, or null while it is unset (BR213.2). */
  readonly baseline: StoredBaseline | null;
  /** Top FRs met over the cumulative scope (U9's existing gauge numerator). */
  readonly topFrMet: number;
  /** Human-turn hours of the SAME cumulative scope (BR213.1). */
  readonly humanHours: number;
  readonly scope: SavingsScope;
}

/** Half-up rounding of a signed value (-0.5 -> -1, 0.5 -> 1): Math.round rounds -0.5 to 0. */
export function roundHalfUp(value: number): number {
  return value < 0 ? -Math.round(-value) : Math.round(value);
}

const basisOf = (
  input: SavingsInput,
  baseline: StoredBaseline,
  savedHours: number,
): readonly SavingsBasisItem[] => [
  { labelKey: 'savings.basis.topFrMet', raw: input.topFrMet, unit: 'count' },
  { labelKey: 'savings.basis.hoursPerTopFr', raw: baseline.hoursPerTopFr, unit: 'hours' },
  { labelKey: 'savings.basis.humanHours', raw: input.humanHours, unit: 'hours' },
  // The baseline rate is kept in the currency's main unit; the basis carries it in the same
  // unit as the amount, so the items explain the arithmetic (BR213.7).
  { labelKey: 'savings.basis.hourlyRate', raw: baseline.hourlyRate * 100, unit: 'cents' },
  { labelKey: 'savings.basis.savedHours', raw: savedHours, unit: 'hours' },
  // BR213.8 (review R-07): the scope item names the scope through its labelKey alone; it has
  // no quantity, so its raw is always 0 and the screen never draws it as a number.
  { labelKey: `savings.scope.${input.scope}`, raw: 0, unit: 'count' },
];

export function savingsOf(input: SavingsInput): SavingsEstimate {
  const { baseline } = input;
  if (baseline === null) return { state: 'unset' };
  if (baseline.currency !== COST_CURRENCY) {
    return { state: 'currency-mismatch', currency: baseline.currency };
  }
  const savedHours = input.topFrMet * baseline.hoursPerTopFr - input.humanHours;
  const amountCents = roundHalfUp(savedHours * baseline.hourlyRate * 100);
  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    return { state: 'non-positive', currency: baseline.currency };
  }
  return {
    state: 'estimated',
    amountCents,
    currency: baseline.currency,
    basis: basisOf(input, baseline, savedHours),
  };
}
