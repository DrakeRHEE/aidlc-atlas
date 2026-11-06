// U12 weekly cost sums (C20 CostLedger.weekly, BR88.5, performance-design.md section 2). A pure
// function over one consistent cost view (the frozen bundle and the C11 intents of the same
// snapshot). It uses the inclusion rule of summarize() for level org without a key: every
// intent of view.intents (in progress included) whose bundle entry has stage costs; a stage
// cost belongs to the local date (server time zone) of its completion; an unpriced stage
// (Cost USD 'null') adds nothing and is counted in unknownCount. So the sum of one week equals
// the summary total of a period that spans that week's dates (BR88.5, review R-02).
import type { IntentSummary } from '../../../shared/contracts/index.ts';
import { isRealDate, type Period } from './period.ts';
import { CentsSum } from './money.ts';
import type { CostBundle } from './stage-costs.ts';

const DAY_MS = 86_400_000;
/** The largest UTC offset east of Greenwich (+14:00): no local date starts earlier in UTC. */
const MAX_EAST_OFFSET_MS = 14 * 3_600_000;

/** One week's inclusive date range (YYYY-MM-DD, server time zone). */
export interface WeekRange {
  readonly weekStart: string;
  /** The week's Sunday, or lastDay when that is earlier. */
  readonly lastDate: string;
}

/** One week of CostLedger.weekly (entities.md WeeklyCost). */
export interface WeeklyCost {
  readonly weekStart: string;
  readonly usdCents: number;
  readonly knownCount: number;
  readonly unknownCount: number;
}

export interface WeeklyCents {
  /** The view holds a stage cost at all (summarize()'s hasCostEver for level org). */
  readonly hasCostEver: boolean;
  readonly weeks: readonly WeeklyCost[];
}

/** The parts of a cost view the weekly sums read. */
export interface WeeklyView {
  readonly bundle: Pick<CostBundle, 'byIntent'>;
  readonly intents: readonly Pick<IntentSummary, 'intentKey'>[];
}

const isoDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

/**
 * BR88.5: week i spans weekStarts[i] to its Sunday; no week reaches past lastDay (the last week
 * ends there). A weekStart that is not a real date gives a range nothing falls in.
 */
export function weekRanges(weekStarts: readonly string[], lastDay: string): WeekRange[] {
  return weekStarts.map((weekStart) => {
    if (!isRealDate(weekStart)) return { weekStart, lastDate: '' };
    const sunday = isoDay(Date.parse(`${weekStart}T00:00:00Z`) + 6 * DAY_MS);
    return { weekStart, lastDate: sunday < lastDay ? sunday : lastDay };
  });
}

/**
 * A UTC ISO text no completion of a local date >= weekStart can be earlier than (that date's
 * midnight at the most eastern offset). Completions are UTC ISO texts, which sort by time.
 */
function earliestIsoOf(weekStart: string): string | null {
  if (!isRealDate(weekStart)) return null;
  return new Date(Date.parse(`${weekStart}T00:00:00Z`) - MAX_EAST_OFFSET_MS).toISOString();
}

function rangeIndex(ranges: readonly WeekRange[], date: string): number {
  for (let i = 0; i < ranges.length; i += 1) {
    const r = ranges[i] as WeekRange;
    if (date >= r.weekStart && date <= r.lastDate) return i;
  }
  return -1;
}

/**
 * C20 weekly sums in cents. `period` gives the local date of a completion (one request's memo).
 * With one range (the cached hero request asks for the current week only) completions that are
 * surely before that week are skipped by a text comparison before any date conversion.
 */
export function weeklyCents(
  view: WeeklyView,
  ranges: readonly WeekRange[],
  period: Pick<Period, 'localDate'>,
): WeeklyCents {
  const sums = ranges.map(() => ({ sum: new CentsSum(), known: 0, unknown: 0 }));
  const earliest = ranges.length === 1 ? earliestIsoOf((ranges[0] as WeekRange).weekStart) : null;
  let hasCostEver = false;
  for (const intent of view.intents) {
    const base = view.bundle.byIntent.get(intent.intentKey);
    // No stage cost: a no-info intent (summarize() adds nothing for it).
    if (!base || base.stageCosts.length === 0) continue;
    hasCostEver = true;
    for (const cost of base.stageCosts) {
      if (earliest !== null && cost.completedAt < earliest) continue;
      const i = rangeIndex(ranges, period.localDate(cost.completedAt));
      if (i < 0) continue;
      const week = sums[i] as (typeof sums)[number];
      if (cost.costCents === null) week.unknown += 1;
      else {
        week.sum.add(cost.costCents);
        week.known += 1;
      }
    }
  }
  return {
    hasCostEver,
    weeks: ranges.map((r, i) => {
      const week = sums[i] as (typeof sums)[number];
      return {
        weekStart: r.weekStart,
        usdCents: week.sum.total,
        knownCount: week.known,
        unknownCount: week.unknown,
      };
    }),
  };
}
