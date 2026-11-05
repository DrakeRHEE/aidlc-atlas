// U10 keeps the earlier time-rule results (BR81.5, NFR7.1): every export that existed before
// U10 gives the same values for one fixed set of runs and events, derived by hand from the C12
// rules (BR28.1-BR28.5, BR68.4). U10 only added functions and exported the Interval type.
// The U4 tests keep their own vectors; this file is the U10 side of the same promise.
import { describe, expect, it } from 'vitest';
import {
  elapsedLabel,
  formatHours,
  intentTotal,
  KO_HOUR_WORDS,
  laneSummary,
  laneSummaryOf,
  mergeIntervals,
  MS_PER_HOUR,
  participationSegments,
  periodIntentTotal,
  periodRunTotal,
  runSpan,
  runTotal,
  runWaits,
  spanMs,
  stageTotals,
  sumHours,
  toHours,
  toMs,
  waitEntries,
  waitMsOf,
} from '../../../src/shared/time-rules/index.ts';
import {
  approval,
  at,
  event,
  question,
  run,
} from '../../u4-decisions-time/fixtures/time-inputs.ts';

const NOW = Date.parse(at('12:00'));
const ms = (hhmm: string) => Date.parse(at(hhmm));

/** r1 approved 07:00-10:00 with a wait 08:00-09:00 closed by A1; r2 open with an open wait. */
function world() {
  const r1 = run({
    stageRunId: 'r1',
    stage: 'intent-capture',
    startedAt: at('07:00'),
    completedAt: at('10:00'),
    outcome: 'approved',
    waitIntervals: [{ start: at('08:00'), end: at('09:00'), closedBy: 'A1' }],
  });
  const r2 = run({
    stageRunId: 'r2',
    stage: 'code-generation',
    unit: 'u1',
    startedAt: at('10:00'),
    outcome: 'in-progress',
    waitIntervals: [{ start: at('11:00'), end: null, closedBy: null }],
  });
  const r3 = run({
    stageRunId: 'r3',
    stage: 'intent-capture',
    startedAt: at('05:00'),
    completedAt: at('06:00'),
    outcome: 'skipped',
  });
  const events = [
    question('Q1', at('07:30')),
    event({ eventId: 'a0', occurredAt: at('07:30') }),
    event({ eventId: 'a1', occurredAt: at('07:50') }),
    approval('A1', at('09:00')),
    event({ eventId: 'a2', occurredAt: at('09:30') }),
    event({ eventId: 'b1', occurredAt: at('10:30'), stageRunId: 'r2', personKey: 'p-lee' }),
    event({ eventId: 'b2', occurredAt: at('10:45'), stageRunId: 'r2', personKey: 'p-lee' }),
    event({ eventId: 'loose', occurredAt: at('11:30'), stageRunId: null }),
  ];
  return { runs: [r1, r2, r3], events, r1, r2, r3 };
}

describe('earlier time-rule exports keep their results (BR81.5, NFR7.1)', () => {
  it('keeps the hour texts and arithmetic (BR28.5)', () => {
    expect([formatHours(0), formatHours(-1), formatHours(0.04), formatHours(2.14)]).toEqual([
      '0h',
      '0h',
      '0.1h 미만',
      '2.1h',
    ]);
    expect(elapsedLabel(2.1, 0.9)).toBe('경과 2.1h (대기 0.9h)');
    expect(elapsedLabel(0.04, 0, (e, w) => `${e}|${w}`, { lessThanTenth: '<0.1h' })).toBe(
      '<0.1h|0h',
    );
    expect(KO_HOUR_WORDS.lessThanTenth).toBe('0.1h 미만');
    expect(sumHours([0.04, 0.04])).toBeCloseTo(0.08, 10);
    expect([toHours(MS_PER_HOUR), spanMs(5, 3), spanMs(3, 5)]).toEqual([1, 0, 2]);
    expect(toMs('not a time')).toBeNaN();
    expect(
      mergeIntervals([
        [3, 4],
        [1, 2],
        [2, 3],
        [5, 5],
      ]),
    ).toEqual([[1, 4]]);
  });

  it('keeps run spans, waits and wait entries (BR27.1, BR28.3, BR68.4)', () => {
    const { r1, r2 } = world();
    expect(runSpan(r1, NOW)).toEqual([ms('07:00'), ms('10:00')]);
    expect(runSpan(r2, NOW)).toEqual([ms('10:00'), NOW]);
    expect(runWaits(r1, NOW).map((w) => [w[0], w[1], w.closedBy])).toEqual([
      [ms('08:00'), ms('09:00'), 'A1'],
    ]);
    expect(waitMsOf(r2, NOW)).toBe(MS_PER_HOUR);
    expect(waitEntries(r2, NOW)).toEqual([
      { start: ms('11:00'), end: NOW, open: true, closedBy: null },
    ]);
    const overlapping = run({
      stageRunId: 'o',
      startedAt: at('07:00'),
      completedAt: at('10:00'),
      outcome: 'approved',
      waitIntervals: [
        { start: at('08:00'), end: at('09:00'), closedBy: 'x' },
        { start: at('08:30'), end: at('09:30'), closedBy: 'y' },
        { start: at('08:40'), end: at('08:50'), closedBy: 'z' },
      ],
    });
    expect(waitEntries(overlapping, NOW)).toEqual([
      { start: ms('08:00'), end: ms('09:00'), open: false, closedBy: 'x' },
      { start: ms('09:00'), end: ms('09:30'), open: false, closedBy: 'y' },
    ]);
    expect(waitMsOf(overlapping, NOW)).toBe(1.5 * MS_PER_HOUR);
  });

  it('keeps the work and wait segments of the graph lanes (BR28.1, BR28.2)', () => {
    const { runs, events } = world();
    const segments = participationSegments(runs, events, NOW);
    expect(segments.map((s) => [s.personKey, s.type, s.stageRunId, s.start, s.end])).toEqual([
      // a1 and a2 answer Q1; the approval wait 08:00-09:00 is cut out of the work.
      ['p-kim', 'work', 'r1', at('07:30'), at('08:00')],
      ['p-kim', 'work', 'r1', at('09:00'), at('09:30')],
      ['p-kim', 'wait', 'r1', at('08:00'), at('09:00')],
      // No question in r2: from the run start, then from p-lee's previous answer.
      ['p-lee', 'work', 'r2', at('10:00'), at('10:45')],
    ]);
  });

  it('keeps the lane summaries (BR28.3)', () => {
    const { runs, events } = world();
    const segments = participationSegments(runs, events, NOW);
    expect(laneSummary(segments)).toEqual([
      { personKey: 'p-kim', workHours: 1, waitHours: 1, elapsedHours: 2 },
      { personKey: 'p-lee', workHours: 0.75, waitHours: 0, elapsedHours: 0.75 },
    ]);
    expect(laneSummaryOf(segments, 'nobody')).toEqual({
      personKey: 'nobody',
      workHours: 0,
      waitHours: 0,
      elapsedHours: 0,
    });
  });

  it('keeps run, stage, intent and period totals (BR28.3, BR28.4, BR68.4)', () => {
    const { runs, r1, r2, r3 } = world();
    expect(runTotal(r1, NOW)).toEqual({
      stageRunId: 'r1',
      elapsedHours: 3,
      waitHours: 1,
      open: false,
    });
    expect(runTotal(r2, NOW)).toEqual({
      stageRunId: 'r2',
      elapsedHours: 2,
      waitHours: 1,
      open: true,
    });
    expect(runTotal(r3, NOW)).toEqual({
      stageRunId: 'r3',
      elapsedHours: 0,
      waitHours: 0,
      open: false,
    });
    expect(stageTotals(runs, NOW)).toEqual([
      { stage: 'intent-capture', elapsedHours: 3, waitHours: 1, open: false, runs: 2, units: [] },
      {
        stage: 'code-generation',
        elapsedHours: 2,
        waitHours: 1,
        open: true,
        runs: 1,
        units: [{ unit: 'u1', elapsedHours: 2, waitHours: 1, open: true }],
      },
    ]);
    expect(intentTotal(runs, NOW)).toEqual({ elapsedHours: 3, waitHours: 1 });
    expect(periodRunTotal(r1, NOW, ms('08:30'), ms('09:30'))).toEqual({
      elapsedHours: 1,
      waitHours: 0.5,
      open: false,
    });
    expect(periodRunTotal(r3, NOW, -Infinity, Infinity)).toEqual({
      elapsedHours: 0,
      waitHours: 0,
      open: false,
    });
    expect(periodIntentTotal(runs, NOW, -Infinity, Infinity)).toEqual({
      elapsedHours: 5,
      waitHours: 2,
    });
  });
});
