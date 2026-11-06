// U12 hero cost (BR88.5, AC2.1.6): the weekly known cents as dollar texts, "no cost ever"
// against $0.00, and unpriced stages left out (the U5 door double answers in cents).
import { describe, expect, it } from 'vitest';
import { heroSetup, WEEK_STARTS } from '../fixtures/hero-doors.ts';
import { heroOf, metricOf } from '../fixtures/hero-inputs.ts';

const costOf = (cents: number[], hasCostEver = true) =>
  metricOf(heroOf([], [], { cost: { hasCostEver, cents } }), 'cost');

describe('U12 hero cost (BR88.5)', () => {
  it('AC2.1.6: the value is the sum of the points and is an estimate', () => {
    const m = costOf([0, 0, 0, 325, 0, 310, 12_345, 50]);
    expect(m.points).toEqual(['0.00', '0.00', '0.00', '3.25', '0.00', '3.10', '123.45', '0.50']);
    expect(m.value).toBe('130.30');
    expect(m.isEstimate).toBe(true);
    expect([m.numerator, m.denominator, m.emptyReason]).toEqual([null, null, null]);
  });

  it('gives no value and no points when the snapshot never had a cost record', () => {
    const m = costOf([0, 0, 0, 0, 0, 0, 0, 0], false);
    expect(m.value).toBeNull();
    expect(m.points).toEqual([null, null, null, null, null, null, null, null]);
    expect(m.emptyReason).toBe('no-cost-ever');
  });

  it('gives "0.00" when costs exist but none in the eight weeks', () => {
    const m = costOf([0, 0, 0, 0, 0, 0, 0, 0], true);
    expect(m.value).toBe('0.00');
    expect(m.points).toEqual(Array(8).fill('0.00'));
    expect(m.emptyReason).toBeNull();
  });

  it('turns cents into two-decimal dollar texts', () => {
    const m = costOf([14_174, 5, 100, 1, 99, 0, 10_000_00, 7]);
    expect(m.points).toEqual([
      '141.74',
      '0.05',
      '1.00',
      '0.01',
      '0.99',
      '0.00',
      '10000.00',
      '0.07',
    ]);
    expect(m.value).toBe('10143.86');
  });

  it('takes the known cents of each week from the U5 door and ignores the unpriced count', async () => {
    const { metrics, doors } = heroSetup({
      hasCostEver: true,
      cents: { '2026-10-19': 310, '2026-11-02': 50 },
      unknown: { '2026-10-19': 3 },
    });
    const answer = await metrics.hero();
    const m = metricOf(answer.data, 'cost');
    expect(m.points).toEqual(['0.00', '0.00', '0.00', '0.00', '0.00', '3.10', '0.00', '0.50']);
    expect(m.value).toBe('3.60');
    // The door was asked for the eight weeks with lastDay = now's Seoul date.
    expect(doors.calls.weekly[0]).toEqual([...WEEK_STARTS]);
  });
});
