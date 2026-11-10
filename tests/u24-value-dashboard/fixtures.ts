// U24 test data (NFR4.241): a made-up C40 answer typed by the contract, so a change of the real
// shape breaks these fixtures at compile time. Every number is invented - no real records.
// Each builder starts from one valid answer and changes only what a test names.
import type {
  AssuranceItem,
  BaselineData,
  LeadFragment,
  SavingsEstimate,
  ValueInsightsData,
} from '../../src/shared/contracts/index.ts';
import { formatMessage, type Translate } from '../../src/web/app-shell/messages.ts';
import type { Lang } from '../../src/web/app-shell/registry.ts';
import { U10_MESSAGES } from '../../src/web/u10-value-insights/messages.ts';
import { PART_MESSAGES } from '../../src/web/u10-value-insights/part-messages.ts';

/**
 * The translate function of the u10 bundles alone - the registered entry messages and the lazy
 * part messages, as usePartT combines them (the pure files need nothing else).
 */
export const tOf =
  (lang: Lang): Translate =>
  (key, params) =>
    formatMessage(PART_MESSAGES[lang][key] ?? U10_MESSAGES[lang][key] ?? key, params);

export const fragment = (
  key: LeadFragment['key'],
  raw: number,
  note?: LeadFragment['note'],
): LeadFragment =>
  note === undefined ? { key, available: true, raw } : { key, available: true, raw, note };

export const off = (key: LeadFragment['key']): LeadFragment => ({ key, available: false });

export const assuranceItem = (
  key: AssuranceItem['key'],
  pct: number,
  overrides: Partial<AssuranceItem> = {},
): AssuranceItem => ({ key, available: true, pct, numerator: 1, denominator: 1, ...overrides });

/** BR213.7: the server's basis items of an estimated saving (made-up values). */
export const ESTIMATED: SavingsEstimate = {
  state: 'estimated',
  amountCents: 297_616,
  currency: 'USD',
  basis: [
    { labelKey: 'savings.basis.topFrMet', raw: 15, unit: 'count' },
    { labelKey: 'savings.basis.hoursPerTopFr', raw: 16, unit: 'hours' },
    { labelKey: 'savings.basis.humanHours', raw: 155.25, unit: 'hours' },
    { labelKey: 'savings.basis.hourlyRate', raw: 12_000, unit: 'cents' },
    { labelKey: 'savings.basis.savedHours', raw: 84.75, unit: 'hours' },
    { labelKey: 'savings.scope.cumulative', raw: 0, unit: 'count' },
  ],
};

export function insights(overrides: Partial<ValueInsightsData> = {}): ValueInsightsData {
  return {
    leverage: { available: true, humanHours: 155.4, totalHours: 561.2, multiplier: 3.61 },
    scale: {
      completedIntents: 6,
      completedUnits: 21,
      topFr: { met: 15, total: 16 },
      subFr: { met: 66, total: 67 },
      nfrMet: 272,
    },
    lead: {
      fragments: [
        fragment('people', 1),
        fragment('completed', 6),
        fragment('involvement', 27.66),
        fragment('cost', 297_616),
        fragment('decisions', 907, 'full-trace'),
      ],
    },
    assurance: {
      items: [
        assuranceItem('decision-trace', 100),
        assuranceItem('named-approver', 96.5),
        assuranceItem('finding-disposition', 100),
        assuranceItem('chain-link', 95.6),
      ],
    },
    savings: { state: 'unset' },
    ...overrides,
  };
}

/** C41: a saved baseline (made-up values). */
export const SAVED_BASELINE: BaselineData = {
  set: true,
  hourlyRate: 120,
  currency: 'USD',
  hoursPerTopFr: 16,
  updatedAt: '2026-11-10T00:00:00.000Z',
};
