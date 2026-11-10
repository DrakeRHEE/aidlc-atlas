// U25 hero deltas (BR231.1-BR231.4, BR231.6; performance-design.md section 1;
// logical-components.md HeroDeltaJudge). Pure: hero() passes `now` and both windows' values.
//   comparisonInstant  the same wall-clock time 56 days (8 weeks) back in the server time zone -
//                      a daylight-saving gap takes the nearest earlier instant, a repeated time
//                      the earlier one, and the result never passes the end of the comparison
//                      window's last week (the current window's first week start - 1 ms), so the
//                      two windows never overlap even between weeks of 167 h and 169 h
//   beforeInstant      the last-week inputs of the comparison window cut to what started or
//                      happened before that instant (lastWeekInputs keeps everything up to now)
//   withHeroDeltas     the delta of each metric: rates in percentage points (unit 'pp'), cost as
//                      a relative percentage; new when the comparison value does not hold, none
//                      when equal, and no delta at all when the current value is missing
// Nothing here throws on odd input: a value that is not a number gives no delta (NFR6.251).
import type {
  Delta,
  DecisionEvent,
  HeroMetric,
  HeroMetricsData,
} from '../../../shared/contracts/index.ts';
import { heroGoodDirection } from './good-direction.ts';
import type { LastWeekInputs } from './metrics.ts';

const DAY_MS = 86_400_000;
/** BR231.1: the comparison window is the current one moved this many days back (8 weeks). */
export const COMPARE_DAYS = 56;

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
      minute: 'numeric',
      second: 'numeric',
    });
    formatters.set(timeZone, found);
  }
  return found;
}

/** The wall-clock date and time of an instant as a plain number (UTC ms of that local time). */
function wallMs(instant: number, timeZone: string): number {
  const values: Record<string, number> = {};
  for (const part of formatterOf(timeZone).formatToParts(instant)) {
    if (part.type !== 'literal') values[part.type] = Number(part.value);
  }
  const ms = ((instant % 1000) + 1000) % 1000;
  return (
    Date.UTC(
      values.year as number,
      (values.month as number) - 1,
      values.day as number,
      // Some engines write midnight as 24 even with h23.
      (values.hour as number) % 24,
      values.minute as number,
      values.second as number,
    ) + ms
  );
}

/** The time zone's offset at an instant (wall clock minus UTC). */
const offsetAt = (instant: number, timeZone: string): number => wallMs(instant, timeZone) - instant;

/**
 * The last instant before the offset changes from the earlier one to `after`, searched between
 * two instants (a daylight-saving gap: the skipped wall-clock time has no instant of its own).
 */
function lastBeforeChange(a: number, b: number, after: number, timeZone: string): number {
  let lo = Math.min(a, b);
  let hi = Math.max(a, b);
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (offsetAt(mid, timeZone) === after) hi = mid;
    else lo = mid;
  }
  return lo;
}

/**
 * performance-design.md section 1: the comparison instant of `now` - its wall-clock time in
 * the time zone on the date 56 days earlier (the same weekday). A time skipped by a
 * daylight-saving gap takes the nearest earlier instant, a time that happens twice the earlier
 * of the two; then it is held at or before `firstWeekStartMs - 1` (the end of the comparison
 * window's last week minus 1 ms). NaN when `now` is not a number.
 */
export function comparisonInstant(now: number, timeZone: string, firstWeekStartMs: number): number {
  if (!Number.isFinite(now)) return Number.NaN;
  const target = wallMs(now, timeZone) - COMPARE_DAYS * DAY_MS;
  // The offsets a day either side of the target; at most one change lies between them.
  const before = offsetAt(target - DAY_MS, timeZone);
  const after = offsetAt(target + DAY_MS, timeZone);
  const candidates = [target - before, target - after];
  const exact = candidates.filter((t) => wallMs(t, timeZone) === target);
  const found =
    exact.length > 0
      ? Math.min(...exact)
      : lastBeforeChange(candidates[0] as number, candidates[1] as number, after, timeZone);
  return Math.min(found, firstWeekStartMs - 1);
}

/**
 * performance-design.md section 1: the comparison window's last-week inputs, keeping only the
 * runs that started and the events that happened before `instant` (the rest add nothing to a
 * window that ends there, so the result equals the full computation with less work).
 */
export function beforeInstant(inputs: LastWeekInputs, instant: number): LastWeekInputs {
  const runs = inputs.runs.filter((run) => Date.parse(run.startedAt) < instant);
  const runEvents = new Map<string, readonly DecisionEvent[]>();
  for (const run of runs) {
    const own = inputs.runEvents.get(run.stageRunId);
    if (own) runEvents.set(run.stageRunId, own);
  }
  const events = inputs.events.filter((e) => Date.parse(e.occurredAt) < instant);
  return { runs, runEvents, events };
}

const finite = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

/** "12.34" -> 1234 (the hero cost text); anything else -> null. */
function centsOf(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = /^(-?)(\d+)\.(\d{2})$/.exec(value);
  if (!match) return null;
  const cents = Number(match[2]) * 100 + Number(match[3]);
  return match[1] === '-' ? -cents : cents;
}

/** BR231.2: a rate change in percentage points (0-1 rates; no rounding - the screen rounds). */
function rateDelta(current: number, previous: number | null): Omit<Delta, 'goodDirection'> {
  if (previous === null) return { state: 'new' };
  if (current === previous) return { state: 'none' };
  return { state: current > previous ? 'up' : 'down', pct: (current - previous) * 100, unit: 'pp' };
}

/** BR231.2: a cost change as a relative percentage, compared in whole cents. */
function costDelta(current: number, previous: number | null): Omit<Delta, 'goodDirection'> {
  if (previous === null) return { state: 'new' };
  if (previous === 0) return { state: current === 0 ? 'none' : 'new' };
  if (current === previous) return { state: 'none' };
  return {
    state: current > previous ? 'up' : 'down',
    pct: ((current - previous) / previous) * 100,
  };
}

/**
 * BR231.2-BR231.4: the delta of one metric against the same kind in the comparison window, or
 * undefined when the current value is missing (BR231.3) or the kind is not a hero kind.
 */
export function heroMetricDelta(
  current: HeroMetric,
  previous: HeroMetric | undefined,
): Delta | undefined {
  const goodDirection = heroGoodDirection(current.kind);
  if (goodDirection === undefined) return undefined;
  const base =
    current.kind === 'cost'
      ? deltaOf(centsOf(current.value), centsOf(previous?.value), costDelta)
      : deltaOf(finite(current.value), finite(previous?.value), rateDelta);
  return base === undefined ? undefined : { ...base, goodDirection };
}

function deltaOf(
  current: number | null,
  previous: number | null,
  judge: (current: number, previous: number | null) => Omit<Delta, 'goodDirection'>,
): Omit<Delta, 'goodDirection'> | undefined {
  return current === null ? undefined : judge(current, previous);
}

/**
 * BR231.1, BR231.5: the current answer with `delta` on each metric that has one. Every other
 * field keeps its value; a metric without a delta is passed on as it was.
 */
export function withHeroDeltas(
  current: HeroMetricsData,
  previous: HeroMetricsData,
): HeroMetricsData {
  const byKind = new Map(previous.metrics.map((m) => [m.kind, m]));
  const metrics = current.metrics.map((metric): HeroMetric => {
    const delta = heroMetricDelta(metric, byKind.get(metric.kind));
    return delta === undefined ? metric : { ...metric, delta };
  });
  return { ...current, metrics };
}
