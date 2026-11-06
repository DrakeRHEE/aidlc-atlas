// U12 hero weeks (BR88.1, AC2.1.7, C24; reliability-design.md section 3): server time zone
// week boundaries, Monday 00:00, daylight saving, the eight-week window and lastDay.
import { describe, expect, it } from 'vitest';
import {
  heroWeeks,
  weekIndexOf,
} from '../../../src/server/u8-reports-analytics/value-metrics/weeks.ts';
import { HOUR, NOW, run, TZ, WEEK_STARTS } from '../fixtures/hero-doors.ts';
import { gate, heroOf, metricOf } from '../fixtures/hero-inputs.ts';

describe('U12 hero weeks (BR88.1)', () => {
  it('AC2.1.7: Sunday 22:00 to Monday 02:00 gives 2 h to each week; the approval goes to its own week', () => {
    // Seoul Sunday 2026-10-25 22:00 = 13:00Z, Monday 02:00 = 17:00Z; the approval at Monday 01:00.
    const r = run({
      stageRunId: 'r1',
      startedAt: '2026-10-25T13:00:00.000Z',
      completedAt: '2026-10-25T17:00:00.000Z',
      outcome: 'approved',
      waitIntervals: [
        { start: '2026-10-25T14:00:00.000Z', end: '2026-10-25T16:00:00.000Z', closedBy: 'g' },
      ],
    });
    const data = heroOf([r], [gate('g', '2026-10-25T16:00:00.000Z')]);
    const share = metricOf(data, 'human-share');
    // 1 h of the wait on each side of the boundary: 1/2 in each week.
    expect(share.points.slice(5, 7)).toEqual([0.5, 0.5]);
    expect(share.denominator).toBe(4);
    expect(metricOf(data, 'trace-rate').points.slice(5, 7)).toEqual([null, 1]);
    expect(share.numerator).toBe(2);
  });

  it('at Monday 00:00 exactly ends with the week just finished, none partial', () => {
    const monday = Date.parse('2026-11-01T15:00:00Z'); // 2026-11-02 00:00 in Seoul
    const { weeks, lastDay } = heroWeeks(monday, TZ);
    expect(weeks.map((w) => w.weekStart)).toEqual(['2026-09-07', ...WEEK_STARTS.slice(0, 7)]);
    expect(weeks.every((w) => !w.partial)).toBe(true);
    expect(weeks[7]!.endMs).toBe(monday);
    expect(lastDay).toBe('2026-11-02');
    expect(heroWeeks(NOW, TZ).weeks[7]!.partial).toBe(true);
  });

  it('keeps the 167 h and 169 h weeks of a daylight-saving change (America/New_York)', () => {
    const march = heroWeeks(Date.parse('2026-03-20T12:00:00Z'), 'America/New_York').weeks;
    const spring = march.find((w) => w.weekStart === '2026-03-02')!;
    expect((spring.endMs - spring.startMs) / HOUR).toBe(167);
    const november = heroWeeks(Date.parse('2026-11-20T12:00:00Z'), 'America/New_York').weeks;
    const fall = november.find((w) => w.weekStart === '2026-10-26')!;
    expect((fall.endMs - fall.startMs) / HOUR).toBe(169);
    // A run over the whole changed week counts its real length.
    const whole = run({
      stageRunId: 'w',
      startedAt: new Date(fall.startMs).toISOString(),
      completedAt: new Date(fall.endMs).toISOString(),
      outcome: 'approved',
    });
    const data = heroOf([whole], [], {
      now: Date.parse('2026-11-20T12:00:00Z'),
      timeZone: 'America/New_York',
    });
    expect(metricOf(data, 'human-share').denominator).toBe(169);
  });

  it('drops time and decisions before the eight weeks and after now', () => {
    const first = heroWeeks(NOW, TZ).weeks[0]!.startMs;
    const before = new Date(first - 2 * HOUR).toISOString();
    const inside = new Date(first + 3 * HOUR).toISOString();
    const r = run({ stageRunId: 'x', startedAt: before, completedAt: inside, outcome: 'approved' });
    const events = [
      gate('old', before),
      gate('ok', inside),
      gate('future', new Date(NOW + HOUR).toISOString()),
    ];
    const data = heroOf([r], events);
    expect(metricOf(data, 'human-share').denominator).toBe(3);
    expect(metricOf(data, 'trace-rate').denominator).toBe(1);
    expect(metricOf(data, 'trace-rate').points[0]).toBe(1);
  });

  it('ends the last week at now', () => {
    const { weeks } = heroWeeks(NOW, TZ);
    expect(weeks[7]!.endMs).toBe(NOW);
    expect(weeks[6]!.endMs).toBe(weeks[7]!.startMs);
    expect(weekIndexOf(weeks, NOW - 1)).toBe(7);
    expect(weekIndexOf(weeks, NOW)).toBe(-1);
    expect(weekIndexOf(weeks, weeks[7]!.startMs - 1)).toBe(6);
    expect(weekIndexOf(weeks, weeks[0]!.startMs - 1)).toBe(-1);
  });

  it("gives now's server-zone date as lastDay and no week for an unreadable instant", () => {
    // 2026-11-04 16:00Z is already 2026-11-05 in Seoul.
    expect(heroWeeks(Date.parse('2026-11-04T16:00:00Z'), TZ).lastDay).toBe('2026-11-05');
    expect(heroWeeks(NOW, TZ).lastDay).toBe('2026-11-04');
    expect(heroWeeks(NOW, TZ).weeks.map((w) => w.weekStart)).toEqual([...WEEK_STARTS]);
    expect(weekIndexOf(heroWeeks(NOW, TZ).weeks, Number.NaN)).toBe(-1);
    expect(heroWeeks(Number.NaN, TZ)).toEqual({ weeks: [], lastDay: '' });
  });
});
