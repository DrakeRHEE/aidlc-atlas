// Integer cents (BR36.3, BR39.1, NFR6.42, NFR6.47).
import { describe, expect, it } from 'vitest';
import {
  addCents,
  CentsSum,
  formatUsd,
  MAX_STAGE_CENTS,
  parseCents,
} from '../../../src/server/u5-cost/ledger/money.ts';

const cents = (raw: string): number | null => {
  const parsed = parseCents(raw);
  return parsed.ok ? parsed.cents : null;
};

describe('U5 money', () => {
  it('turns recorded amounts into cents without floating point (BR36.3)', () => {
    expect(cents('4.76')).toBe(476);
    expect(cents('0.4')).toBe(40);
    expect(cents('007.50')).toBe(750);
    expect(cents('5')).toBe(500);
    expect(cents(' 0.07 ')).toBe(7);
    // 0.1 + 0.2 style values stay exact.
    expect(cents('0.10')! + cents('0.20')!).toBe(30);
  });

  it('rejects shapes the record writer never prints', () => {
    for (const raw of ['5.', '.5', '4.761', '-1', '1e3', '', 'abc', '1,000.00', '+1.00', '１.00']) {
      expect(parseCents(raw), raw).toEqual({ ok: false });
    }
  });

  it('rejects a 30-digit amount', () => {
    expect(parseCents('123456789012345678901234567890')).toEqual({ ok: false });
    expect(parseCents('000000000000000000000000000001.00')).toEqual({ ok: true, cents: 100 });
  });

  it('accepts 10^10 cents and rejects one cent more (NFR6.47)', () => {
    expect(MAX_STAGE_CENTS).toBe(10_000_000_000);
    expect(parseCents('100000000')).toEqual({ ok: true, cents: 10_000_000_000 });
    expect(parseCents('100000000.00')).toEqual({ ok: true, cents: 10_000_000_000 });
    expect(parseCents('100000000.01')).toEqual({ ok: false });
    expect(parseCents('999999999.99')).toEqual({ ok: false });
  });

  it('writes cents as two-decimal text, negative differences included (BR39.1)', () => {
    expect(formatUsd(476)).toBe('4.76');
    expect(formatUsd(0)).toBe('0.00');
    expect(formatUsd(5)).toBe('0.05');
    expect(formatUsd(11811)).toBe('118.11');
    expect(formatUsd(-1)).toBe('-0.01');
    expect(formatUsd(-12345)).toBe('-123.45');
  });

  it('keeps sums safe integers and refuses an addition that would break that', () => {
    expect(addCents(100, 476)).toEqual({ ok: true, value: 576 });
    expect(addCents(Number.MAX_SAFE_INTEGER, 1)).toEqual({
      ok: false,
      value: Number.MAX_SAFE_INTEGER,
    });
    expect(addCents(10, 0.5)).toEqual({ ok: false, value: 10 });
    expect(addCents(900, 200, 1000)).toEqual({ ok: false, value: 900 });
  });

  it('drops the amount that overflows and adds the rest again (injected limit, NFR6.47)', () => {
    const sum = new CentsSum(1000);
    expect([sum.add(400), sum.add(700), sum.add(500), sum.add(200)]).toEqual([
      true,
      false,
      true,
      false,
    ]);
    expect(sum.total).toBe(900);
    expect(sum.dropped).toBe(2);
    const unlimited = new CentsSum();
    unlimited.add(MAX_STAGE_CENTS);
    unlimited.add(MAX_STAGE_CENTS);
    expect(unlimited.total).toBe(2 * MAX_STAGE_CENTS);
    expect(unlimited.dropped).toBe(0);
  });
});
