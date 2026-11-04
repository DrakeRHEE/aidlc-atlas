// C12 time rules (BR28.1-BR28.5, AC2.12.1, AC3.1.1, AC3.1.2, NFR6.33, NFR8.4).
import { afterEach, describe, expect, it } from 'vitest';
import {
  elapsedLabel,
  formatHours,
  intentTotal,
  laneSummaryOf,
  participationSegments,
  runTotal,
  stageTotals,
  sumHours,
} from '../../../src/shared/time-rules/index.ts';
import { approval, at, event, question, rejection, run } from '../fixtures/time-inputs.ts';

const ORIGINAL_TZ = process.env.TZ;
afterEach(() => {
  if (ORIGINAL_TZ === undefined) delete process.env.TZ;
  else process.env.TZ = ORIGINAL_TZ;
});

const NOW = Date.parse(at('12:00'));

/** AC2.12.1: question 07:40 -> answer 08:50 -> awaiting 08:50 -> approval 09:45. */
function ac21221() {
  const runs = [
    run({
      stageRunId: 'r1',
      startedAt: at('07:35'),
      completedAt: at('09:45'),
      outcome: 'approved',
      awaitingApprovalAt: at('08:50'),
      waitIntervals: [{ start: at('08:50'), end: at('09:45'), closedBy: 'A1' }],
    }),
  ];
  const events = [
    question('Q1', at('07:40')),
    event({ eventId: 'a1', occurredAt: at('08:50') }),
    approval('A1', at('09:45')),
  ];
  return { runs, events };
}

describe('time rules (C12)', () => {
  it("draws 1.2 h work and 0.9 h wait and labels the lane '경과 2.1h (대기 0.9h)' (AC2.12.1)", () => {
    const { runs, events } = ac21221();
    const segments = participationSegments(runs, events, NOW);
    expect(segments.map((s) => [s.type, s.start, s.end])).toEqual([
      ['work', at('07:40'), at('08:50')],
      ['wait', at('08:50'), at('09:45')],
    ]);
    const lane = laneSummaryOf(segments, 'p-kim');
    expect(lane.workHours).toBeCloseTo(70 / 60, 6);
    expect(lane.waitHours).toBeCloseTo(55 / 60, 6);
    expect(elapsedLabel(lane.elapsedHours, lane.waitHours)).toBe('경과 2.1h (대기 0.9h)');
  });

  it('sums only approved runs: 2.2 + 1.1 + 0.8 = 4.1 h with 1.6 h wait (AC3.1.1, BR28.4)', () => {
    const runs = [
      run({
        stageRunId: 'a',
        startedAt: at('00:00'),
        completedAt: at('02:12'),
        outcome: 'approved',
        waitIntervals: [{ start: at('01:30'), end: at('02:12'), closedBy: null }],
      }),
      run({
        stageRunId: 'b',
        startedAt: at('03:00'),
        completedAt: at('04:06'),
        outcome: 'approved',
        waitIntervals: [{ start: at('03:36'), end: at('04:06'), closedBy: null }],
      }),
      run({
        stageRunId: 'c',
        startedAt: at('05:00'),
        completedAt: at('05:48'),
        outcome: 'approved',
        waitIntervals: [{ start: at('05:24'), end: at('05:48'), closedBy: null }],
      }),
      run({ stageRunId: 'd', startedAt: at('06:00'), outcome: 'in-progress' }),
    ];
    const total = intentTotal(runs, NOW);
    expect(total.elapsedHours).toBeCloseTo(4.1, 6);
    expect(total.waitHours).toBeCloseTo(1.6, 6);
    expect(elapsedLabel(total.elapsedHours, total.waitHours)).toBe('경과 4.1h (대기 1.6h)');
  });

  it('runs an in-progress stage up to now and leaves it out of the intent sum (BR28.3, AC3.1.2)', () => {
    const open = run({
      stageRunId: 'open',
      startedAt: at('10:00'),
      outcome: 'awaiting-approval',
      waitIntervals: [{ start: at('11:00'), end: null, closedBy: null }],
    });
    expect(runTotal(open, NOW)).toMatchObject({ elapsedHours: 2, waitHours: 1, open: true });
    expect(stageTotals([open], NOW)[0]).toMatchObject({ stage: 'intent-capture', open: true });
    expect(intentTotal([open], NOW)).toEqual({ elapsedHours: 0, waitHours: 0 });
    // An open wait has no lane (BR28.2).
    expect(participationSegments([open], [], NOW).filter((s) => s.type === 'wait')).toEqual([]);
  });

  it('keeps two waits when a change request reopens the wait, each on its decider (BR28.2)', () => {
    const runs = [
      run({
        stageRunId: 'r1',
        startedAt: at('08:00'),
        completedAt: at('11:00'),
        outcome: 'approved',
        waitIntervals: [
          { start: at('08:30'), end: at('09:00'), closedBy: 'R1' },
          { start: at('10:00'), end: at('11:00'), closedBy: 'A1' },
        ],
      }),
    ];
    const events = [rejection('R1', at('09:00'), 'p-park'), approval('A1', at('11:00'))];
    const waits = participationSegments(runs, events, NOW).filter((s) => s.type === 'wait');
    expect(waits.map((w) => [w.personKey, w.start, w.end])).toEqual([
      ['p-park', at('08:30'), at('09:00')],
      ['p-kim', at('10:00'), at('11:00')],
    ]);
    expect(runTotal(runs[0]!, NOW).waitHours).toBeCloseTo(1.5, 6);
  });

  it("merges a person's overlapping work in one run and never counts a wait as work (BR28.1)", () => {
    const runs = [
      run({
        stageRunId: 'r1',
        startedAt: at('09:00'),
        completedAt: at('12:00'),
        outcome: 'approved',
        waitIntervals: [{ start: at('11:00'), end: at('12:00'), closedBy: 'A1' }],
      }),
    ];
    const events = [
      question('Q1', at('10:00')),
      event({ eventId: 'a1', occurredAt: at('10:30') }),
      event({ eventId: 'a2', occurredAt: at('10:40') }),
      approval('A1', at('12:00')),
    ];
    const work = participationSegments(runs, events, NOW).filter((s) => s.type === 'work');
    expect(work.map((s) => [s.start, s.end])).toEqual([[at('10:00'), at('11:00')]]);
  });

  it('cuts a span whose end is before its start to 0 (clock difference between clones, BR28.5)', () => {
    const skewed = run({
      stageRunId: 'r1',
      startedAt: at('10:00'),
      completedAt: at('09:00'),
      outcome: 'approved',
      waitIntervals: [{ start: at('09:30'), end: at('09:10'), closedBy: 'A1' }],
    });
    expect(runTotal(skewed, NOW)).toMatchObject({ elapsedHours: 0, waitHours: 0 });
    const segments = participationSegments(
      [skewed],
      [event({ eventId: 'a1', occurredAt: at('08:00') }), approval('A1', at('09:10'))],
      NOW,
    );
    expect(segments).toEqual([]);
  });

  it("shows '0h', '0.1h 미만' and one decimal, and sums before rounding (BR28.5)", () => {
    expect(formatHours(0)).toBe('0h');
    expect(formatHours(-1)).toBe('0h');
    expect(formatHours(0.04)).toBe('0.1h 미만');
    expect(formatHours(0.04, { lessThanTenth: '<0.1h' })).toBe('<0.1h');
    expect(formatHours(0.05)).toBe('0.1h');
    expect(formatHours(2.04)).toBe('2.0h');
    // Three stages of 0.04 h: each shows "below 0.1 h", their sum 0.12 h shows 0.1 h.
    expect(formatHours(sumHours([0.04, 0.04, 0.04]))).toBe('0.1h');
    expect(formatHours(sumHours([0.04, 0.04, 0.04]))).not.toBe(formatHours(0.1 * 3));
  });

  it('gives the same hours in Asia/Seoul and UTC while the local clock text differs (NFR8.4)', () => {
    const { runs, events } = ac21221();
    const measure = (tz: string) => {
      process.env.TZ = tz;
      const segments = participationSegments(runs, events, NOW);
      return {
        totals: stageTotals(runs, NOW),
        lane: laneSummaryOf(segments, 'p-kim'),
        local: new Date(at('09:45')).getHours(),
      };
    };
    const seoul = measure('Asia/Seoul');
    const utc = measure('UTC');
    expect(seoul.totals).toEqual(utc.totals);
    expect(seoul.lane).toEqual(utc.lane);
    expect(seoul.local).toBe(18);
    expect(utc.local).toBe(9);
  });
});
