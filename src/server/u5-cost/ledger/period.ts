// Cost periods (BR38.1, BR38.2, NFR8.5). A stage cost belongs to the local date (server time
// zone) of its completion. The time zone and the current instant are passed in by
// src/server/u5-cost/index.ts (this folder never reads the clock). One context per request
// holds one Intl formatter and a completedAt -> date memo, so thousands of conversions stay
// cheap (performance-design.md NFR1.45).
import {
  costDateFormatter,
  presetRange,
  type CostPeriod,
  type CostPreset,
} from '../../../shared/contracts/index.ts';

const DATE_SHAPE = /^\d{4}-\d{2}-\d{2}$/;

export type PeriodReason = 'format' | 'after-to';

export type PeriodCheck =
  | { readonly ok: true; readonly from: string | null; readonly to: string | null }
  | { readonly ok: false; readonly field: 'from' | 'to'; readonly reason: PeriodReason };

/** A YYYY-MM-DD that names a real calendar day (2026-02-30 does not). */
export function isRealDate(value: string): boolean {
  if (!DATE_SHAPE.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/** BR38.2: both dates real, and from <= to. */
export function checkPeriod(from?: string, to?: string): PeriodCheck {
  if (from !== undefined && !isRealDate(from))
    return { ok: false, field: 'from', reason: 'format' };
  if (to !== undefined && !isRealDate(to)) return { ok: false, field: 'to', reason: 'format' };
  if (from !== undefined && to !== undefined && from > to) {
    return { ok: false, field: 'from', reason: 'after-to' };
  }
  return { ok: true, from: from ?? null, to: to ?? null };
}

/** A checked period of one request. */
export interface Period extends CostPeriod {
  readonly timeZone: string;
  /** True when a from or a to date was chosen. */
  readonly hasRange: boolean;
  /** Local date (YYYY-MM-DD) of a UTC ISO instant. */
  localDate(iso: string): string;
  /** BR38.1: the instant's local date is within [from, to] (open ends allowed). */
  contains(iso: string): boolean;
  /** The local date itself is within [from, to]. */
  containsDate(date: string): boolean;
}

export interface PeriodContext {
  readonly timeZone: string;
  /** The current instant (epoch ms) the presets use. */
  readonly now: number;
  /** A period over already checked dates (checkPeriod). */
  range(from: string | null, to: string | null): Period;
  /** The dates of a preset (this month, last month, this year) at `now`. */
  preset(preset: CostPreset): CostPeriod;
}

export function createPeriod(options: { timeZone: string; now: number }): PeriodContext {
  const { timeZone, now } = options;
  const format = costDateFormatter(timeZone);
  const memo = new Map<string, string>();
  const localDate = (iso: string): string => {
    let date = memo.get(iso);
    if (date === undefined) {
      date = format(Date.parse(iso));
      memo.set(iso, date);
    }
    return date;
  };
  return {
    timeZone,
    now,
    range(from, to) {
      const containsDate = (date: string): boolean =>
        (from === null || date >= from) && (to === null || date <= to);
      return {
        from,
        to,
        timeZone,
        hasRange: from !== null || to !== null,
        localDate,
        containsDate,
        contains: (iso) => (from === null && to === null) || containsDate(localDate(iso)),
      };
    },
    preset: (preset) => presetRange(preset, timeZone, now),
  };
}
