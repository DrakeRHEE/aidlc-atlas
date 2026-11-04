// C12 period functions added by U8 (BR68.4, BR62.3, NFR6.65): clipping a run and its waits to
// [startMs, endMs), open runs and open waits up to now, skipped runs, the all-time equality with
// intentTotal, and waitEntries keeping the recorded open state and closer. Kept with the U4
// tests because U4 owns the time-rules module and its 95% path target (moved in Build and Test).
import { describe, expect, it } from 'vitest';
import {
  intentTotal,
  periodIntentTotal,
  periodRunTotal,
  runTotal,
  runWaits,
  waitEntries,
} from '../../../src/shared/time-rules/index.ts';
import { at, run } from '../fixtures/time-inputs.ts';

const ms = (iso: string): number => Date.parse(iso);

const ALL = [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY] as const;

/** 07:00-11:00 approved, one wait 09:00-10:00 closed by e-A. */
const finished = run({
  stageRunId: 'r1',
  startedAt: at('07:00'),
  completedAt: at('11:00'),
  outcome: 'approved',
  waitIntervals: [{ start: at('09:00'), end: at('10:00'), closedBy: 'e-A' }],
});

describe('C12 period functions', () => {
  it('clips the run span and its waits to the period', () => {
    const inside = periodRunTotal(finished, ms(at('12:00')), ms(at('08:00')), ms(at('09:30')));
    expect(inside).toEqual({ elapsedHours: 1.5, waitHours: 0.5, open: false });
    const before = periodRunTotal(finished, ms(at('12:00')), ms(at('00:00')), ms(at('07:00')));
    expect(before).toEqual({ elapsedHours: 0, waitHours: 0, open: false });
  });

  it('runs an open run and an open wait up to now', () => {
    const open = run({
      stageRunId: 'r2',
      startedAt: at('07:00'),
      completedAt: null,
      outcome: 'awaiting-approval',
      waitIntervals: [{ start: at('08:00'), end: null, closedBy: null }],
    });
    const now = ms(at('10:00'));
    expect(periodRunTotal(open, now, ...ALL)).toEqual({
      elapsedHours: 3,
      waitHours: 2,
      open: true,
    });
    // Clipped at the period end even though now is later.
    expect(periodRunTotal(open, now, ms(at('07:00')), ms(at('09:00')))).toEqual({
      elapsedHours: 2,
      waitHours: 1,
      open: true,
    });
  });

  it('gives 0 for skipped runs and leaves them out of the intent total', () => {
    const skipped = run({ stageRunId: 'r3', outcome: 'skipped', completedAt: at('08:00') });
    expect(periodRunTotal(skipped, ms(at('12:00')), ...ALL)).toEqual({
      elapsedHours: 0,
      waitHours: 0,
      open: false,
    });
    expect(periodIntentTotal([skipped], ms(at('12:00')), ...ALL)).toEqual({
      elapsedHours: 0,
      waitHours: 0,
    });
  });

  it('equals intentTotal over all time when no run is unfinished (NFR6.65)', () => {
    const second = run({
      stageRunId: 'r4',
      startedAt: at('12:00'),
      completedAt: at('15:30'),
      outcome: 'approved',
      waitIntervals: [
        { start: at('13:00'), end: at('14:00'), closedBy: 'e-B' },
        // Overlaps the first wait: merged as C12 merges waits.
        { start: at('13:30'), end: at('14:30'), closedBy: 'e-C' },
      ],
    });
    const revised = run({
      stageRunId: 'r5',
      startedAt: at('16:00'),
      completedAt: at('17:00'),
      outcome: 'revising',
    });
    const runs = [finished, second, revised];
    const now = ms(at('23:00'));
    expect(periodIntentTotal(runs, now, ...ALL)).toEqual(intentTotal(runs, now));
    expect(periodRunTotal(second, now, ...ALL)).toEqual({
      elapsedHours: runTotal(second, now).elapsedHours,
      waitHours: runTotal(second, now).waitHours,
      open: false,
    });
  });

  it('adds unfinished runs to the period total, unlike intentTotal (BR62.3)', () => {
    const open = run({ stageRunId: 'r6', startedAt: at('12:00'), completedAt: null });
    const now = ms(at('14:00'));
    expect(intentTotal([finished, open], now)).toEqual({ elapsedHours: 4, waitHours: 1 });
    expect(periodIntentTotal([finished, open], now, ...ALL)).toEqual({
      elapsedHours: 6,
      waitHours: 1,
    });
  });

  it('keeps the recorded open state and closer in waitEntries (null when none)', () => {
    const r = run({
      stageRunId: 'r7',
      startedAt: at('07:00'),
      completedAt: null,
      waitIntervals: [
        { start: at('07:30'), end: at('08:00'), closedBy: null },
        { start: at('08:30'), end: at('09:00'), closedBy: 'e-A' },
        { start: at('09:30'), end: null, closedBy: null },
      ],
    });
    const now = ms(at('10:00'));
    expect(waitEntries(r, now)).toEqual([
      { start: ms(at('07:30')), end: ms(at('08:00')), open: false, closedBy: null },
      { start: ms(at('08:30')), end: ms(at('09:00')), open: false, closedBy: 'e-A' },
      { start: ms(at('09:30')), end: now, open: true, closedBy: null },
    ]);
    // runWaits (now exported) turns the open end into now and the missing closer into ''.
    expect(runWaits(r, now).map((w) => [w[0], w[1], w.closedBy])).toEqual([
      [ms(at('07:30')), ms(at('08:00')), ''],
      [ms(at('08:30')), ms(at('09:00')), 'e-A'],
      [ms(at('09:30')), now, ''],
    ]);
  });

  it('merges overlapping waits in waitEntries and drops waits outside the run', () => {
    const r = run({
      stageRunId: 'r8',
      startedAt: at('07:00'),
      completedAt: at('10:00'),
      outcome: 'approved',
      waitIntervals: [
        { start: at('08:00'), end: at('09:00'), closedBy: 'e-1' },
        { start: at('08:30'), end: at('09:30'), closedBy: 'e-2' },
        { start: at('11:00'), end: at('12:00'), closedBy: 'e-3' },
      ],
    });
    expect(waitEntries(r, ms(at('13:00')))).toEqual([
      { start: ms(at('08:00')), end: ms(at('09:00')), open: false, closedBy: 'e-1' },
      { start: ms(at('09:00')), end: ms(at('09:30')), open: false, closedBy: 'e-2' },
    ]);
  });
});
