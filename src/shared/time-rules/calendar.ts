// U10 C24 calendar rules (BR81.2-BR81.4, NFR8.1): weeks that start on Monday 00:00 of the
// server time zone, splitting time spans across those weeks, and the weekday/hour cell of an
// instant. Time zone math uses only Intl.DateTimeFormat parts (no dependency). Pure: the
// caller passes every instant; nothing here reads the clock. An unknown time zone name makes
// Intl throw its RangeError, which is passed on (the server picks one validated zone).
import type { Interval } from './segments.ts';

const DAY_MS = 86_400_000;
/** Far enough on both sides of a wall-clock midnight for every UTC offset (-12h ... +14h). */
const SEARCH_BEFORE_MS = 30 * 3_600_000;
const SEARCH_AFTER_MS = 14 * 3_600_000;

/** One week of weekStartsOf (C24). */
export interface WeekWindow {
  /** YYYY-MM-DD, the Monday in the time zone. */
  readonly weekStart: string;
  /** UTC ms of that Monday's first instant (00:00, or the first valid time after a gap). */
  readonly startMs: number;
  /** Only the last week, when endInstant is before the next Monday 00:00. */
  readonly partial: boolean;
}

/** The weekday/hour cell of an instant (C24). */
export interface WallClockCell {
  /** 0 = Monday ... 6 = Sunday. */
  readonly weekday: number;
  /** 0 ... 23. */
  readonly hour: number;
}

interface WallParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterOf(timeZone: string): Intl.DateTimeFormat {
  let found = formatters.get(timeZone);
  if (!found) {
    found = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
    });
    formatters.set(timeZone, found);
  }
  return found;
}

/** The wall-clock date and hour of an instant in the time zone. */
function wallParts(instant: number, timeZone: string): WallParts {
  const values: Record<string, number> = {};
  for (const part of formatterOf(timeZone).formatToParts(instant)) {
    if (part.type !== 'literal') values[part.type] = Number(part.value);
  }
  return {
    year: values.year ?? Number.NaN,
    month: values.month ?? Number.NaN,
    day: values.day ?? Number.NaN,
    // Some engines write midnight as 24 even with h23.
    hour: (values.hour ?? Number.NaN) % 24,
  };
}

/** Calendar date as a plain number (UTC midnight of that date), free of any time zone. */
const civilDay = (p: Pick<WallParts, 'year' | 'month' | 'day'>): number =>
  Date.UTC(p.year, p.month - 1, p.day);

/** 0 = Monday ... 6 = Sunday of a civil day. */
const mondayIndex = (day: number): number => (new Date(day).getUTCDay() + 6) % 7;

const isoDate = (day: number): string => new Date(day).toISOString().slice(0, 10);

/**
 * UTC ms of the first instant whose wall-clock date in the time zone is `day` (or later): that
 * date's 00:00, or its first valid time when a daylight-saving gap skips midnight. A binary
 * search over the instants around the date, so no offset table is needed.
 */
function startOfCivilDay(day: number, timeZone: string): number {
  let lo = day - SEARCH_BEFORE_MS;
  let hi = day + SEARCH_AFTER_MS;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (civilDay(wallParts(mid, timeZone)) >= day) hi = mid;
    else lo = mid;
  }
  return hi;
}

/**
 * C24 weekStartsOf(endInstant, timeZone, count) (BR81.2): `count` weeks, oldest first. The
 * last week holds the instant just before endInstant (endInstant itself is not included);
 * it is partial when endInstant is before the next Monday 00:00.
 */
export function weekStartsOf(endInstant: number, timeZone: string, count: number): WeekWindow[] {
  if (!Number.isFinite(endInstant) || !(count >= 1)) return [];
  const lastDay = civilDay(wallParts(endInstant - 1, timeZone));
  const lastMonday = lastDay - mondayIndex(lastDay) * DAY_MS;
  const weeks: WeekWindow[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const monday = lastMonday - i * 7 * DAY_MS;
    weeks.push({
      weekStart: isoDate(monday),
      startMs: startOfCivilDay(monday, timeZone),
      partial: false,
    });
  }
  const nextMonday = startOfCivilDay(lastMonday + 7 * DAY_MS, timeZone);
  if (endInstant < nextMonday) {
    const last = weeks[weeks.length - 1] as WeekWindow;
    weeks[weeks.length - 1] = { ...last, partial: true };
  }
  return weeks;
}

/**
 * C24 splitByWeeks(intervals, weeks, endMs) (BR81.3): for each week [startMs, next week's
 * startMs or endMs), the milliseconds of the intervals that fall inside it. Spans with
 * end <= start (or not numbers) add nothing.
 */
export function splitByWeeks(
  intervals: readonly Interval[],
  weeks: readonly { readonly startMs: number }[],
  endMs: number,
): number[] {
  const totals = weeks.map(() => 0);
  for (const [a, b] of intervals) {
    if (!(b > a)) continue;
    for (let i = 0; i < weeks.length; i += 1) {
      const from = (weeks[i] as { startMs: number }).startMs;
      const to = i + 1 < weeks.length ? (weeks[i + 1] as { startMs: number }).startMs : endMs;
      const overlap = Math.min(b, to) - Math.max(a, from);
      if (overlap > 0) totals[i] = (totals[i] as number) + overlap;
    }
  }
  return totals;
}

/**
 * C24 wallClockCell(instant, timeZone) (BR81.4): the weekday (Monday 0) and hour on the time
 * zone's wall clock. A time that happens twice (daylight saving ends) lands in the same cell;
 * a skipped time never comes out, because only real instants go in.
 */
export function wallClockCell(instant: number, timeZone: string): WallClockCell {
  const parts = wallParts(instant, timeZone);
  return { weekday: mondayIndex(civilDay(parts)), hour: parts.hour };
}
