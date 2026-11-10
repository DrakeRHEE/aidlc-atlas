// U22 value formats (BR203.1, BR203.2; AC10.2.1, AC10.3.1; NFR6.221): every row of the
// moneyWhole and hoursWithDays input-to-display tables of
// nfr-requirements/security-requirements.md, in Korean and English where the text differs.
import { describe, expect, it } from 'vitest';
import { hoursWithDays, moneyWhole } from '../../../src/web/app-shell/visual/value-format.ts';

describe('moneyWhole (BR203.1, NFR6.221 table)', () => {
  it('drops the cents of a USD amount: 297616 -> "$2,976"', () => {
    expect(moneyWhole(297616, 'USD')).toBe('$2,976');
  });

  it('truncates toward zero, never inflating a negative: -150 -> "-$1" (floor would say -$2)', () => {
    expect(moneyWhole(-150, 'USD')).toBe('-$1');
  });

  it('keeps KRW undivided (zero minor digits): 2976 -> "₩2,976"', () => {
    expect(moneyWhole(2976, 'KRW')).toBe('₩2,976');
  });

  it('shows zero as "$0"', () => {
    expect(moneyWhole(0, 'USD')).toBe('$0');
  });

  it('gives "" for NaN and Infinity instead of throwing', () => {
    expect(moneyWhole(Number.NaN, 'USD')).toBe('');
    expect(moneyWhole(Number.POSITIVE_INFINITY, 'USD')).toBe('');
  });

  it('gives "" for a malformed currency code instead of throwing', () => {
    expect(moneyWhole(100, 'not-a-code')).toBe('');
  });
});

describe('hoursWithDays (BR203.2, NFR6.221 table)', () => {
  it('adds the days aside, rounded half-up to one decimal: 561 -> "561h (23.4일)" / "(23.4 days)"', () => {
    expect(hoursWithDays(561, 'ko')).toBe('561h (23.4일)');
    expect(hoursWithDays(561, 'en')).toBe('561h (23.4 days)');
  });

  it('drops a trailing .0 and uses the singular in English: 24 -> "24h (1일)" / "(1 day)"', () => {
    expect(hoursWithDays(24, 'ko')).toBe('24h (1일)');
    expect(hoursWithDays(24, 'en')).toBe('24h (1 day)');
  });

  it('keeps fractional days: 12 -> "12h (0.5일)"', () => {
    expect(hoursWithDays(12, 'ko')).toBe('12h (0.5일)');
  });

  it('drops the aside at zero (a 0.0-day aside says nothing): 0 -> "0h"', () => {
    expect(hoursWithDays(0, 'ko')).toBe('0h');
    expect(hoursWithDays(0, 'en')).toBe('0h');
  });

  it('drops the aside for negative hours and keeps the hour text', () => {
    expect(hoursWithDays(-5, 'ko')).toBe('-5h');
  });

  it('gives "" for NaN and Infinity instead of throwing', () => {
    expect(hoursWithDays(Number.NaN, 'ko')).toBe('');
    expect(hoursWithDays(Number.POSITIVE_INFINITY, 'en')).toBe('');
  });
});
