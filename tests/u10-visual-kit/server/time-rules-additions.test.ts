// U10 time-rule additions (C24, BR81.1-BR81.4, NFR6.1, NFR8.1, AC2.1.2, AC2.1.7): human wait
// intervals, Monday weeks of the server time zone, splitting spans across weeks and the
// weekday/hour cell. Instants are fixed 2026 (and one 2021) values; `now` is an argument.
import { describe, expect, it } from 'vitest';
import {
  humanWaitIntervals,
  splitByWeeks,
  wallClockCell,
  weekStartsOf,
  type Interval,
} from '../../../src/shared/time-rules/index.ts';
import {
  approval,
  at,
  event,
  question,
  run,
} from '../../u4-decisions-time/fixtures/time-inputs.ts';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ms = (iso: string) => Date.parse(iso);
const hours = (intervals: readonly Interval[]) =>
  intervals.reduce((sum, [a, b]) => sum + (b - a), 0) / HOUR;

const answer = (eventId: string, occurredAt: string, stageRunId = 'r1') =>
  event({ eventId, occurredAt, stageRunId });

/** One approved run 00:00-05:00 with the given approval waits. */
const approvedRun = (waits: Array<[string, string | null, string | null]>, stageRunId = 'r1') =>
  run({
    stageRunId,
    startedAt: at('00:00'),
    completedAt: at('05:00'),
    outcome: 'approved',
    waitIntervals: waits.map(([start, end, closedBy]) => ({ start, end, closedBy })),
  });

const NOW = ms(at('12:00'));

describe('humanWaitIntervals (BR81.1)', () => {
  it('unites a 2 h approval wait and a 1 h question wait overlapping 30 min into 2.5 h (AC2.1.2)', () => {
    const runs = [approvedRun([[at('01:30'), at('03:30'), 'A1']])];
    const events = [
      question('Q1', at('01:00')),
      answer('a1', at('02:00')),
      approval('A1', at('03:30')),
    ];
    const intervals = humanWaitIntervals(runs, events, NOW);
    expect(intervals).toEqual([[ms(at('01:00')), ms(at('03:30'))]]);
    expect(hours(intervals)).toBe(2.5);
  });

  it('makes no question wait for an answer with no question before it', () => {
    const runs = [approvedRun([[at('03:00'), at('04:00'), 'A1']])];
    const events = [answer('a1', at('01:00')), question('Q1', at('02:00'))];
    expect(humanWaitIntervals(runs, events, NOW)).toEqual([[ms(at('03:00')), ms(at('04:00'))]]);
  });

  it('lets only the first of two answers close a question', () => {
    const runs = [approvedRun([])];
    const events = [
      question('Q1', at('01:00')),
      answer('a2', at('02:30')),
      answer('a1', at('01:30')),
    ];
    expect(humanWaitIntervals(runs, events, NOW)).toEqual([[ms(at('01:00')), ms(at('01:30'))]]);
  });

  it('counts an approval wait closed by an automatic approval', () => {
    const runs = [approvedRun([[at('02:00'), at('03:00'), 'AUTO']])];
    const events = [
      event({
        eventId: 'AUTO',
        occurredAt: at('03:00'),
        kind: 'approved',
        subkind: 'autonomous',
        letter: 'A',
        actorKind: 'agent',
        personKey: 'agent',
      }),
    ];
    expect(hours(humanWaitIntervals(runs, events, NOW))).toBe(1);
  });

  it('runs an open wait of an open run up to now', () => {
    const runs = [
      run({
        stageRunId: 'r1',
        startedAt: at('09:00'),
        outcome: 'awaiting-approval',
        waitIntervals: [{ start: at('10:00'), end: null, closedBy: null }],
      }),
    ];
    expect(humanWaitIntervals(runs, [], NOW)).toEqual([[ms(at('10:00')), NOW]]);
  });

  it('counts nothing of a skipped run and keeps other runs apart', () => {
    const runs = [
      run({
        stageRunId: 'skip',
        startedAt: at('00:00'),
        completedAt: at('05:00'),
        outcome: 'skipped',
        waitIntervals: [{ start: at('01:00'), end: at('02:00'), closedBy: null }],
      }),
      approvedRun([[at('03:00'), at('04:00'), null]], 'r2'),
    ];
    const events = [question('Q1', at('00:30'), 'skip'), answer('a1', at('00:45'), 'skip')];
    expect(humanWaitIntervals(runs, events, NOW)).toEqual([[ms(at('03:00')), ms(at('04:00'))]]);
  });

  it('returns empty results for empty input and drops spans with end <= start (NFR6.1)', () => {
    expect(humanWaitIntervals([], [], NOW)).toEqual([]);
    const reversed = [approvedRun([[at('03:00'), at('02:00'), null]])];
    expect(humanWaitIntervals(reversed, [], NOW)).toEqual([]);
    const weeks = [{ startMs: 0 }, { startMs: 10 }];
    expect(
      splitByWeeks(
        [
          [5, 5],
          [7, 3],
          [Number.NaN, 8],
        ],
        weeks,
        20,
      ),
    ).toEqual([0, 0]);
    expect(splitByWeeks([[2, 4]], [], 20)).toEqual([]);
    expect(weekStartsOf(Number.NaN, 'Asia/Seoul', 8)).toEqual([]);
  });
});

describe('weekStartsOf and splitByWeeks (BR81.2, BR81.3)', () => {
  // 2026-11-02 is a Monday. Asia/Seoul is UTC+9 all year.
  const SEOUL = 'Asia/Seoul';

  it('puts a Sunday 22:00 -> Monday 02:00 run 2 h into each week (AC2.1.7)', () => {
    const end = ms('2026-11-04T00:00:00+09:00');
    const weeks = weekStartsOf(end, SEOUL, 8);
    const span: Interval = [ms('2026-11-01T22:00:00+09:00'), ms('2026-11-02T02:00:00+09:00')];
    const split = splitByWeeks([span], weeks, end);
    expect(split.slice(-2).map((v) => v / HOUR)).toEqual([2, 2]);
    expect(split.slice(0, 6)).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it('gives 8 Monday weeks in ascending order, starting at Monday 00:00 in the zone', () => {
    const weeks = weekStartsOf(ms('2026-11-05T15:00:00+09:00'), SEOUL, 8);
    expect(weeks.map((w) => w.weekStart)).toEqual([
      '2026-09-14',
      '2026-09-21',
      '2026-09-28',
      '2026-10-05',
      '2026-10-12',
      '2026-10-19',
      '2026-10-26',
      '2026-11-02',
    ]);
    expect(weeks[7]!.startMs).toBe(ms('2026-11-02T00:00:00+09:00'));
    for (let i = 1; i < weeks.length; i += 1)
      expect(weeks[i]!.startMs - weeks[i - 1]!.startMs).toBe(7 * DAY);
  });

  it('is not partial when the end is the Monday after a Sunday (report period.to)', () => {
    const weeks = weekStartsOf(ms('2026-11-09T00:00:00+09:00'), SEOUL, 8);
    expect(weeks.at(-1)).toEqual({
      weekStart: '2026-11-02',
      startMs: ms('2026-11-02T00:00:00+09:00'),
      partial: false,
    });
    expect(weeks.filter((w) => w.partial)).toEqual([]);
  });

  it('marks only the last week partial when the end is a Wednesday (hero now)', () => {
    const weeks = weekStartsOf(ms('2026-11-04T10:00:00+09:00'), SEOUL, 8);
    expect(weeks.map((w) => w.partial)).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      true,
    ]);
  });

  it('follows daylight saving in America/New_York in March and November (NFR8.1)', () => {
    const NY = 'America/New_York';
    const march = weekStartsOf(ms('2026-03-11T12:00:00-04:00'), NY, 2);
    expect(march.map((w) => [w.weekStart, w.startMs])).toEqual([
      ['2026-03-02', ms('2026-03-02T00:00:00-05:00')],
      ['2026-03-09', ms('2026-03-09T00:00:00-04:00')],
    ]);
    expect(march[1]!.startMs - march[0]!.startMs).toBe(7 * DAY - HOUR);
    const november = weekStartsOf(ms('2026-11-04T12:00:00-05:00'), NY, 2);
    expect(november.map((w) => [w.weekStart, w.startMs])).toEqual([
      ['2026-10-26', ms('2026-10-26T00:00:00-04:00')],
      ['2026-11-02', ms('2026-11-02T00:00:00-05:00')],
    ]);
    // A whole-week span holds the extra hour of the November week.
    const split = splitByWeeks([[november[0]!.startMs, november[1]!.startMs]], november, Infinity);
    expect(split[0]).toBe(7 * DAY + HOUR);
  });

  it('takes the first valid time when midnight is skipped (America/Santiago, Asia/Tehran)', () => {
    // Santiago skips Sunday 2026-09-06 00:00 -> 01:00; its Mondays keep 00:00.
    const santiago = weekStartsOf(ms('2026-09-09T12:00:00-03:00'), 'America/Santiago', 2);
    expect(santiago.map((w) => [w.weekStart, w.startMs])).toEqual([
      ['2026-08-31', ms('2026-08-31T00:00:00-04:00')],
      ['2026-09-07', ms('2026-09-07T00:00:00-03:00')],
    ]);
    expect(wallClockCell(ms('2026-09-06T04:00:00Z'), 'America/Santiago')).toEqual({
      weekday: 6,
      hour: 1,
    });
    expect(wallClockCell(ms('2026-09-06T04:00:00Z') - 1, 'America/Santiago')).toEqual({
      weekday: 5,
      hour: 23,
    });
    // Tehran skipped Monday 2021-03-22 00:00 -> 01:00 (+04:30): the week starts at 01:00.
    const tehran = weekStartsOf(ms('2021-03-24T12:00:00+04:30'), 'Asia/Tehran', 1);
    expect(tehran).toEqual([
      { weekStart: '2021-03-22', startMs: ms('2021-03-22T01:00:00+04:30'), partial: true },
    ]);
  });
});

describe('wallClockCell (BR81.4)', () => {
  it('puts both copies of a repeated hour into the same cell', () => {
    const NY = 'America/New_York';
    const first = wallClockCell(ms('2026-11-01T01:30:00-04:00'), NY);
    const second = wallClockCell(ms('2026-11-01T01:30:00-05:00'), NY);
    expect(first).toEqual({ weekday: 6, hour: 1 });
    expect(second).toEqual(first);
    expect(wallClockCell(ms('2026-11-02T00:00:00+09:00'), 'Asia/Seoul')).toEqual({
      weekday: 0,
      hour: 0,
    });
  });

  it('passes on the RangeError of an unknown time zone (security-design.md 5)', () => {
    expect(() => wallClockCell(0, 'Mars/Olympus')).toThrow(RangeError);
    expect(() => weekStartsOf(0, 'Mars/Olympus', 8)).toThrow(RangeError);
  });
});
