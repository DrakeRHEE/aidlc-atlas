// Report periods (BR61.1-BR61.3, BR65.1, NFR8.8, NFR2.41). Pure: the caller passes the time
// zone and the current instant (src/server/u8-reports-analytics/index.ts reads the clock once
// per request). A period [from 00:00, to + 1 day 00:00) is turned into UTC milliseconds
// [startMs, endMs) in the server's time zone; every instant is then compared in milliseconds.
import {
  addDays,
  dateInZone,
  mondayOf,
  monthEndOf,
  REPORT_MAX_DATE,
  REPORT_MIN_DATE,
  reportPresetRange,
  type DefaultPeriod,
  type QualityGranularity,
} from '../../../shared/contracts/index.ts';

const DATE_SHAPE = /^\d{4}-\d{2}-\d{2}$/;
const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
/** NFR8.8: day starts are searched on a 15-minute grid (every real offset lies on it). */
const CANDIDATE_STEP_MS = 15 * MINUTE_MS;
/** BR65.1: periods of at most this many days get week buckets, longer ones month buckets. */
export const WEEK_BUCKET_MAX_DAYS = 92;

/** A YYYY-MM-DD that names a real calendar day (2026-02-30 does not; U5 isRealDate rule). */
export function isRealDate(value: string): boolean {
  if (!DATE_SHAPE.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** One cached en-CA (YYYY-MM-DD) formatter per time zone. */
function formatterOf(timeZone: string): Intl.DateTimeFormat {
  let format = formatters.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    formatters.set(timeZone, format);
  }
  return format;
}

/** The local date (YYYY-MM-DD) of an instant in a time zone. */
export const localDateOf = (epochMs: number, timeZone: string): string =>
  formatterOf(timeZone).format(epochMs);

/**
 * BR61.2, NFR8.8: the first instant of `date` in `timeZone` (UTC ms). Candidates on a 15-minute
 * grid from one day before to one day after the date's UTC midnight; the earliest whose local
 * date is `date` wins. A missing midnight gives the day's first valid instant, a repeated one
 * its first occurrence. null when the zone has no such date (Pacific/Apia 2011-12-30).
 */
export function dayStartMs(date: string, timeZone: string): number | null {
  const utcMidnight = Date.parse(`${date}T00:00:00Z`);
  const format = formatterOf(timeZone);
  for (let t = utcMidnight - DAY_MS; t <= utcMidnight + DAY_MS; t += CANDIDATE_STEP_MS) {
    if (format.format(t) === date) return t;
  }
  return null;
}

export interface PeriodBounds {
  readonly from: string;
  readonly to: string;
  /** Inclusive. */
  readonly startMs: number;
  /** Exclusive: the next day's start. */
  readonly endMs: number;
}

export type BoundsResult =
  | { readonly ok: true; readonly bounds: PeriodBounds }
  | { readonly ok: false; readonly field: 'from' | 'to' };

/** [from 00:00, to + 1 00:00) in UTC ms (dates already checked); 400 field when a day is missing. */
export function periodBounds(from: string, to: string, timeZone: string): BoundsResult {
  const startMs = dayStartMs(from, timeZone);
  if (startMs === null) return { ok: false, field: 'from' };
  const endMs = dayStartMs(addDays(to, 1), timeZone);
  if (endMs === null || dayStartMs(to, timeZone) === null) return { ok: false, field: 'to' };
  return { ok: true, bounds: { from, to, startMs, endMs } };
}

export interface PeriodQuery {
  readonly from?: string | undefined;
  readonly to?: string | undefined;
  readonly timeZone?: string | undefined;
}

export type PeriodCheck =
  | { readonly ok: true; readonly from: string | null; readonly to: string | null }
  | { readonly ok: false; readonly field: 'from' | 'to' | 'timeZone' };

const inRange = (date: string): boolean => date >= REPORT_MIN_DATE && date <= REPORT_MAX_DATE;

/**
 * BR61.3, NFR2.41: both dates or none, real dates within 2000-01-01 ~ 2100-12-31, from <= to,
 * and a given timeZone equal to the server's. `takesPeriod` false (org-comparison,
 * rule-spread): any date is an error on field from.
 */
export function checkPeriodQuery(
  query: PeriodQuery,
  serverTimeZone: string,
  takesPeriod: boolean,
): PeriodCheck {
  const { from, to } = query;
  if (query.timeZone !== undefined && query.timeZone !== serverTimeZone) {
    return { ok: false, field: 'timeZone' };
  }
  if (!takesPeriod) {
    return from !== undefined || to !== undefined
      ? { ok: false, field: 'from' }
      : { ok: true, from: null, to: null };
  }
  if (from === undefined && to === undefined) return { ok: true, from: null, to: null };
  if (from === undefined || !isRealDate(from) || !inRange(from))
    return { ok: false, field: 'from' };
  if (to === undefined || !isRealDate(to) || !inRange(to)) return { ok: false, field: 'to' };
  if (from > to) return { ok: false, field: 'from' };
  return { ok: true, from, to };
}

/** The sample reference period of demo-guide.json (U7 loadReportPeriod), if usable. */
export interface SamplePeriod {
  readonly from: string;
  readonly to: string;
}

/**
 * BR61.1: the first period of the report screen. Sample mode with a usable reference period:
 * that period (preset custom, basis sample); otherwise last week (Monday to Sunday) of `now`
 * in the server's time zone (basis today).
 */
export function defaultPeriod(
  dataMode: 'demo' | 'real',
  sample: SamplePeriod | null,
  now: number,
  timeZone: string,
): DefaultPeriod {
  if (dataMode === 'demo' && sample !== null && isRealDate(sample.from) && isRealDate(sample.to)) {
    if (sample.from <= sample.to) {
      return { preset: 'custom', from: sample.from, to: sample.to, basis: 'sample' };
    }
  }
  const range = reportPresetRange('last-week', dateInZone(now, timeZone));
  return { preset: 'last-week', from: range.from, to: range.to, basis: 'today' };
}

export interface Bucket {
  /** The bucket's own first and last day (a whole week or month). */
  readonly first: string;
  readonly last: string;
  /** The days actually counted (clipped to the period, BR65.1). */
  readonly bucketStart: string;
  readonly bucketEnd: string;
}

/** Days from `from` to `to`, both included. */
export const dayCount = (from: string, to: string): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;

/** BR65.1: week buckets for periods up to 92 days, month buckets beyond (or without a period). */
export const granularityOf = (from: string | null, to: string | null): QualityGranularity =>
  from !== null && to !== null && dayCount(from, to) <= WEEK_BUCKET_MAX_DAYS ? 'week' : 'month';

const firstOfMonth = (date: string): string => `${date.slice(0, 7)}-01`;

/** BR65.1: the buckets from the one holding `from` to the one holding `to`, clipped to them. */
export function buckets(from: string, to: string, granularity: QualityGranularity): Bucket[] {
  const out: Bucket[] = [];
  let first = granularity === 'week' ? mondayOf(from) : firstOfMonth(from);
  while (first <= to) {
    const last = granularity === 'week' ? addDays(first, 6) : monthEndOf(first);
    out.push({
      first,
      last,
      bucketStart: first < from ? from : first,
      bucketEnd: last > to ? to : last,
    });
    first = addDays(last, 1);
  }
  return out;
}

/** Index of the bucket holding a local date (binary search; -1 when outside). */
export function bucketIndexOf(list: readonly Bucket[], date: string): number {
  let low = 0;
  let high = list.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const bucket = list[mid]!;
    if (date < bucket.bucketStart) high = mid - 1;
    else if (date > bucket.bucketEnd) low = mid + 1;
    else return mid;
  }
  return -1;
}
