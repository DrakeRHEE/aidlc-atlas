// U23 leverage (FR1; BR211.1, BR211.2, BR216.1-BR216.3). Pure and total: the hours come from
// the U8 core-metric door, which computes them with the hero's own functions and the hero's
// own millisecond-to-hour constant, so the multiplier and the hero's "human turn %" can never
// drift apart (BR211.2). Nothing is rounded here - the screen decides the digits.
import type { Delta, LeverageFacts } from '../../shared/contracts/index.ts';

/** The two hours of one window (the hero's human-wait sum and elapsed sum). */
export interface WindowHours {
  readonly humanHours: number;
  readonly totalHours: number;
}

/** BR211.1: elapsed over human turn, or null when the denominator does not hold. */
export function multiplierOf(window: WindowHours): number | null {
  const { humanHours, totalHours } = window;
  if (!Number.isFinite(humanHours) || !Number.isFinite(totalHours)) return null;
  if (!(humanHours > 0)) return null;
  return totalHours / humanHours;
}

/**
 * BR216.2, BR216.3: the change of the multiplier against the 8 weeks before the current
 * window. No previous multiplier (no human time or no elapsed time back then) is `new` without
 * a percentage; an unchanged value is `none`. A rise is good for this metric (BR216.1).
 */
export function leverageDelta(current: number, previous: number | null): Delta {
  if (previous === null || !(previous > 0)) return { state: 'new', goodDirection: 'up' };
  if (current === previous) return { state: 'none', goodDirection: 'up' };
  return {
    state: current > previous ? 'up' : 'down',
    pct: ((current - previous) / previous) * 100,
    goodDirection: 'up',
  };
}

export interface LeverageInput {
  readonly current: WindowHours;
  /**
   * The window before the current one. null means there is no comparable window at all - an
   * intent scope, whose leverage spans that intent's whole life, so the delta field is left
   * out of the answer entirely (BR216.3).
   */
  readonly previous: WindowHours | null;
}

/**
 * C40 leverage. available is false when the current window's denominator does not hold, and
 * then no hours, no multiplier and no delta travel (NFR6.231, AC1.1.2).
 */
export function leverageOf(input: LeverageInput): LeverageFacts {
  const multiplier = multiplierOf(input.current);
  if (multiplier === null) return { available: false };
  const facts: LeverageFacts = {
    available: true,
    humanHours: input.current.humanHours,
    totalHours: input.current.totalHours,
    multiplier,
  };
  if (input.previous === null) return facts;
  return { ...facts, delta: leverageDelta(multiplier, multiplierOf(input.previous)) };
}
