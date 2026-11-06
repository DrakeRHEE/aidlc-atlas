// U13 daily cost points (C20 CostLedger.daily, C21 /cost/daily; BR95.1, performance-design.md
// section 1). A pure function over one consistent cost view: the inclusion rule is
// summarize()'s for the same scope (scope.ts), a stage cost belongs to the local date (server
// time zone) of its completion, and an unpriced stage (Cost USD 'null') adds nothing and is
// counted in unknownCount. Open ends are filled in: from = the scope's first completion date,
// to = today (passed in by index.ts; this folder never reads the clock). A filled-in range of
// more than 366 days keeps its last 366 days (clipped); two given dates that span more are an
// input error. One pass over the stage costs into a date map, then the dense day list.
import { addDays, DAILY_MAX_DAYS } from '../../../shared/contracts/index.ts';
import { CentsSum } from './money.ts';
import type { Period } from './period.ts';
import { forEachStageCostInScope, type ScopeView } from './scope.ts';
import type { CostScope } from './summary.ts';

const DAY_MS = 86_400_000;

/** One day of the answer in cents. */
export interface DailyCentsPoint {
  readonly date: string;
  readonly cents: number;
  readonly knownCount: number;
  readonly unknownCount: number;
}

export interface DailyCents {
  /** The resolved first and last day; null when there are no points. */
  readonly from: string | null;
  readonly to: string | null;
  readonly clipped: boolean;
  readonly hasCostEver: boolean;
  readonly points: readonly DailyCentsPoint[];
}

export type DailyResult =
  | { readonly ok: true; readonly value: DailyCents }
  | { readonly ok: false; readonly field: 'to'; readonly reason: 'range' };

/** The request's dates: given ends (checked real dates, from <= to), today and the converter. */
export interface DailyRequest {
  readonly from: string | null;
  readonly to: string | null;
  /** Today in the server time zone (YYYY-MM-DD). */
  readonly today: string;
  readonly dates: Pick<Period, 'localDate'>;
}

/** Days from `from` to `to`, both included (calendar days, no time zone). */
export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;

interface DayCell {
  readonly sum: CentsSum;
  known: number;
  unknown: number;
}

const EMPTY: DailyCents = { from: null, to: null, clipped: false, hasCostEver: false, points: [] };

/** BR95.1: the dense daily cents of a scope over the request's (filled-in) range. */
export function dailyCents(view: ScopeView, scope: CostScope, request: DailyRequest): DailyResult {
  const { from, to, today, dates } = request;
  if (from !== null && to !== null && daysBetween(from, to) > DAILY_MAX_DAYS) {
    return { ok: false, field: 'to', reason: 'range' };
  }
  const byDate = new Map<string, DayCell>();
  let earliest: string | null = null;
  const hasCostEver = forEachStageCostInScope(view, scope, (cost) => {
    const date = dates.localDate(cost.completedAt);
    if (earliest === null || date < earliest) earliest = date;
    let cell = byDate.get(date);
    if (!cell) {
      cell = { sum: new CentsSum(), known: 0, unknown: 0 };
      byDate.set(date, cell);
    }
    if (cost.costCents === null) cell.unknown += 1;
    else {
      cell.sum.add(cost.costCents);
      cell.known += 1;
    }
  });
  if (!hasCostEver) return { ok: true, value: EMPTY };
  const hi = to ?? today;
  let lo = from ?? (earliest as string | null) ?? hi;
  if (lo > hi) return { ok: true, value: { ...EMPTY, hasCostEver } };
  let clipped = false;
  if (daysBetween(lo, hi) > DAILY_MAX_DAYS) {
    lo = addDays(hi, -(DAILY_MAX_DAYS - 1));
    clipped = true;
  }
  const points: DailyCentsPoint[] = [];
  for (let date = lo; date <= hi; date = addDays(date, 1)) {
    const cell = byDate.get(date);
    points.push({
      date,
      cents: cell?.sum.total ?? 0,
      knownCount: cell?.known ?? 0,
      unknownCount: cell?.unknown ?? 0,
    });
  }
  return { ok: true, value: { from: lo, to: hi, clipped, hasCostEver, points } };
}
