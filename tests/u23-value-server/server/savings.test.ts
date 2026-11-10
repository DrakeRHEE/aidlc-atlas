// U23 saving estimate (BR213.1-BR213.3, BR213.7-BR213.9): the four states, the cumulative
// formula, the half-up cent conversion and the basis items. Pure function, called directly;
// every baseline here is made up (NFR4.231).
import { describe, expect, it } from 'vitest';
import { roundHalfUp, savingsOf } from '../../../src/server/u10-value-insights/savings.ts';
import type { StoredBaseline } from '../../../src/server/u10-value-insights/baseline-store.ts';

const USD: StoredBaseline = {
  hourlyRate: 150,
  currency: 'USD',
  hoursPerTopFr: 40,
  updatedAt: '2026-11-10T00:00:00.000Z',
};
const KRW: StoredBaseline = { ...USD, currency: 'KRW', hourlyRate: 90_000 };

describe('U23 half-up rounding (BR213.1)', () => {
  it('rounds .5 away from zero on both sides', () => {
    expect(roundHalfUp(0.5)).toBe(1);
    expect(roundHalfUp(1.5)).toBe(2);
    expect(roundHalfUp(2.4999)).toBe(2);
    expect(roundHalfUp(-0.5)).toBe(-1);
    expect(roundHalfUp(-1.5)).toBe(-2);
    expect(roundHalfUp(0)).toBe(0);
  });
});

describe('U23 saving states (BR213.1-BR213.3)', () => {
  it('answers unset without an amount while no baseline is saved (AC2.2.2)', () => {
    const saving = savingsOf({
      baseline: null,
      topFrMet: 15,
      humanHours: 155,
      scope: 'cumulative',
    });
    expect(saving).toEqual({ state: 'unset' });
    expect('amountCents' in saving).toBe(false);
    expect('basis' in saving).toBe(false);
  });

  it('answers currency-mismatch without converting anything (AC2.1.4, BR213.9)', () => {
    const saving = savingsOf({
      baseline: KRW,
      topFrMet: 15,
      humanHours: 155,
      scope: 'cumulative',
    });
    expect(saving).toEqual({ state: 'currency-mismatch', currency: 'KRW' });
    expect('amountCents' in saving).toBe(false);
  });

  it('estimates from the cumulative formula and converts to whole cents', () => {
    // 15 x 40 - 155 = 445 h; 445 x 150 x 100 = 6,675,000 cents.
    const saving = savingsOf({
      baseline: USD,
      topFrMet: 15,
      humanHours: 155,
      scope: 'cumulative',
    });
    expect(saving.state).toBe('estimated');
    expect(saving.amountCents).toBe(6_675_000);
    expect(saving.currency).toBe('USD');
  });

  it('rounds the cents half-up (BR213.1)', () => {
    // 1 x 0.1 - 0 = 0.1 h; 0.1 x 1.005 x 100 = 10.05 -> 10 cents.
    const low = savingsOf({
      baseline: { ...USD, hourlyRate: 1.005, hoursPerTopFr: 0.1 },
      topFrMet: 1,
      humanHours: 0,
      scope: 'cumulative',
    });
    expect(low.amountCents).toBe(10);
    // 1 x 0.1 - 0 = 0.1 h; 0.1 x 1.05 x 100 = 10.5 -> 11 cents (half-up, not 10).
    const half = savingsOf({
      baseline: { ...USD, hourlyRate: 1.05, hoursPerTopFr: 0.1 },
      topFrMet: 1,
      humanHours: 0,
      scope: 'cumulative',
    });
    expect(half.amountCents).toBe(11);
  });

  it('answers non-positive, never a dressed-up number, when the human time is larger (AC2.2.4)', () => {
    const saving = savingsOf({ baseline: USD, topFrMet: 1, humanHours: 500, scope: 'cumulative' });
    expect(saving).toEqual({ state: 'non-positive', currency: 'USD' });
    expect('amountCents' in saving).toBe(false);
  });

  it('answers non-positive for an exact zero saving', () => {
    // 2 x 40 - 80 = 0 h.
    expect(
      savingsOf({ baseline: USD, topFrMet: 2, humanHours: 80, scope: 'cumulative' }).state,
    ).toBe('non-positive');
  });

  it('answers non-positive instead of a number that is not finite (NFR6.231)', () => {
    expect(
      savingsOf({
        baseline: USD,
        topFrMet: Number.POSITIVE_INFINITY,
        humanHours: Number.POSITIVE_INFINITY,
        scope: 'cumulative',
      }).state,
    ).toBe('non-positive');
  });
});

describe('U23 saving basis (BR213.7, BR213.8)', () => {
  it('carries the five arithmetic items with their units and the rate in cents', () => {
    const saving = savingsOf({
      baseline: USD,
      topFrMet: 15,
      humanHours: 155,
      scope: 'cumulative',
    });
    expect(saving.basis?.slice(0, 5)).toEqual([
      { labelKey: 'savings.basis.topFrMet', raw: 15, unit: 'count' },
      { labelKey: 'savings.basis.hoursPerTopFr', raw: 40, unit: 'hours' },
      { labelKey: 'savings.basis.humanHours', raw: 155, unit: 'hours' },
      { labelKey: 'savings.basis.hourlyRate', raw: 15_000, unit: 'cents' },
      { labelKey: 'savings.basis.savedHours', raw: 445, unit: 'hours' },
    ]);
  });

  it('states the scope the figure was computed over (BR213.8)', () => {
    const org = savingsOf({ baseline: USD, topFrMet: 15, humanHours: 155, scope: 'cumulative' });
    expect(org.basis?.at(-1)?.labelKey).toBe('savings.scope.cumulative');
    const intent = savingsOf({ baseline: USD, topFrMet: 2, humanHours: 3, scope: 'intent' });
    expect(intent.basis?.at(-1)?.labelKey).toBe('savings.scope.intent');
  });

  it('carries no quantity in the scope item: raw is always 0 (review R-07)', () => {
    const org = savingsOf({ baseline: USD, topFrMet: 15, humanHours: 155, scope: 'cumulative' });
    expect(org.basis?.at(-1)).toEqual({
      labelKey: 'savings.scope.cumulative',
      raw: 0,
      unit: 'count',
    });
    const intent = savingsOf({ baseline: USD, topFrMet: 2, humanHours: 3, scope: 'intent' });
    expect(intent.basis?.at(-1)?.raw).toBe(0);
  });
});
