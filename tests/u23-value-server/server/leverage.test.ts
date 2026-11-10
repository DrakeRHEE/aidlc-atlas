// U23 leverage (BR211.1, BR211.2, BR216.1-BR216.3): the multiplier, the hold flag and the four
// delta states. Pure function, called directly; every number is made up (NFR4.231).
import { describe, expect, it } from 'vitest';
import {
  leverageDelta,
  leverageOf,
  multiplierOf,
} from '../../../src/server/u10-value-insights/leverage.ts';

const window = (humanHours: number, totalHours: number) => ({ humanHours, totalHours });

describe('U23 leverage multiplier (BR211.1)', () => {
  it('divides elapsed by the human turn without rounding', () => {
    expect(multiplierOf(window(155, 561))).toBeCloseTo(3.6193548, 6);
    expect(multiplierOf(window(2, 5))).toBe(2.5);
  });

  it('gives no multiplier when the denominator is 0 or negative (AC1.1.2)', () => {
    expect(multiplierOf(window(0, 561))).toBeNull();
    expect(multiplierOf(window(-1, 561))).toBeNull();
  });

  it('gives no multiplier for a value that is not a finite number', () => {
    expect(multiplierOf(window(Number.NaN, 561))).toBeNull();
    expect(multiplierOf(window(155, Number.POSITIVE_INFINITY))).toBeNull();
  });
});

describe('U23 leverage delta (BR216.2, BR216.3)', () => {
  it('reports a rise with the percentage change and up as the good direction', () => {
    const delta = leverageDelta(4.4, 4);
    expect(delta.state).toBe('up');
    expect(delta.pct).toBeCloseTo(10, 10);
    expect(delta.goodDirection).toBe('up');
  });

  it('reports a fall with a negative percentage', () => {
    const delta = leverageDelta(2, 4);
    expect(delta.state).toBe('down');
    expect(delta.pct).toBe(-50);
    expect(delta.goodDirection).toBe('up');
  });

  it('reports no change when the two windows are equal', () => {
    expect(leverageDelta(3.6, 3.6)).toEqual({ state: 'none', goodDirection: 'up' });
  });

  it('reports new, without a percentage, when the previous window does not hold (AC5.1.3)', () => {
    expect(leverageDelta(3.6, null)).toEqual({ state: 'new', goodDirection: 'up' });
    expect(leverageDelta(3.6, 0)).toEqual({ state: 'new', goodDirection: 'up' });
  });
});

describe('U23 leverage facts (C40 leverage)', () => {
  it('carries the hours, the multiplier and the delta of the previous 8 weeks', () => {
    const facts = leverageOf({ current: window(155, 561), previous: window(100, 300) });
    expect(facts.available).toBe(true);
    expect(facts.humanHours).toBe(155);
    expect(facts.totalHours).toBe(561);
    expect(facts.multiplier).toBeCloseTo(3.6193548, 6);
    expect(facts.delta?.state).toBe('up');
    expect(facts.delta?.goodDirection).toBe('up');
    expect(facts.delta?.pct).toBeCloseTo(20.6451613, 6);
  });

  it('leaves the delta out for an intent scope (BR216.3)', () => {
    const facts = leverageOf({ current: window(10, 40), previous: null });
    expect(facts).toEqual({ available: true, humanHours: 10, totalHours: 40, multiplier: 4 });
    expect('delta' in facts).toBe(false);
  });

  it('answers available false with no other field when the human turn is 0 (NFR6.231)', () => {
    expect(leverageOf({ current: window(0, 561), previous: window(100, 300) })).toEqual({
      available: false,
    });
  });

  it('answers new when the previous window has no human time', () => {
    const facts = leverageOf({ current: window(10, 40), previous: window(0, 300) });
    expect(facts.delta).toEqual({ state: 'new', goodDirection: 'up' });
  });
});
