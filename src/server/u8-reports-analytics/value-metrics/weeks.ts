// U12 hero weeks (BR88.1, C24): the eight server-time-zone weeks that end at the request's
// `now`. Pure: `now` and the time zone are passed in (ESLint forbids the clock here).
import { dateInZone, HERO_WEEK_COUNT } from '../../../shared/contracts/index.ts';
import { weekStartsOf, type WeekWindow } from '../../../shared/time-rules/index.ts';

/** One hero week with its end (the next week's start; the last week ends at `now`). */
export interface HeroWeekWindow extends WeekWindow {
  readonly endMs: number;
}

export interface HeroWeeks {
  /** Eight weeks, oldest first; empty when `now` is not a number. */
  readonly weeks: readonly HeroWeekWindow[];
  /** `now`'s date in the time zone (YYYY-MM-DD): the last day a cost may fall on (BR88.5). */
  readonly lastDay: string;
}

/**
 * BR88.1: weekStartsOf(now, timeZone, 8) with each week's end. partial is weekStartsOf's own
 * value: at Monday 00:00 exactly the last week is the one just ended and none is partial.
 */
export function heroWeeks(now: number, timeZone: string): HeroWeeks {
  const starts = weekStartsOf(now, timeZone, HERO_WEEK_COUNT);
  if (starts.length === 0) return { weeks: [], lastDay: '' };
  const weeks = starts.map((w, i) => ({
    ...w,
    endMs: i + 1 < starts.length ? (starts[i + 1] as WeekWindow).startMs : now,
  }));
  return { weeks, lastDay: dateInZone(now, timeZone) };
}

/** The week holding instant `t` ([startMs, endMs)), or -1 (outside the eight weeks or NaN). */
export function weekIndexOf(weeks: readonly HeroWeekWindow[], t: number): number {
  if (!Number.isFinite(t)) return -1;
  for (let i = weeks.length - 1; i >= 0; i -= 1) {
    const w = weeks[i] as HeroWeekWindow;
    if (t >= w.startMs) return t < w.endMs ? i : -1;
  }
  return -1;
}
