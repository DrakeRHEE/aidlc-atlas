// Inputs of the U8 calculations (logical-components.md "요약 계산", "분석 계산"): plain values
// that src/server/u8-reports-analytics/index.ts gathers from one consistent snapshot (U3
// organizations, U4 stage runs and decision points, U5 cents, U6 judgement). The calc/ folder
// never reads the clock (`now` is passed) and never awaits.
import {
  UNASSIGNED_ORG_KEY,
  type DecisionEvent,
  type StageRun,
} from '../../../shared/contracts/index.ts';

/** One intent of the snapshot with what the calculations read. */
export interface CalcIntent {
  readonly intentKey: string;
  readonly projectKey: string;
  /** U3 orgKey of the intent's project ('unassigned' when none). */
  readonly orgKey: string;
  /** intents.json status value as written (grouped with toStatusGroup). */
  readonly status: string;
  readonly runs: readonly StageRun[];
  readonly events: readonly DecisionEvent[];
  /** UTC ms of every audit entry, ascending. */
  readonly auditTimes: Float64Array;
}

/** One organization row (U3 key and display name). */
export interface CalcOrg {
  readonly orgKey: string;
  readonly orgName: string;
}

/** Code-unit order (NFR6.64). */
export const byCodeUnit = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** BR62.6: display name in code-unit order, the unassigned group last, then the key. */
export function compareOrgs(a: CalcOrg, b: CalcOrg): number {
  const ua = a.orgKey === UNASSIGNED_ORG_KEY;
  const ub = b.orgKey === UNASSIGNED_ORG_KEY;
  if (ua !== ub) return ua ? 1 : -1;
  return byCodeUnit(a.orgName, b.orgName) || byCodeUnit(a.orgKey, b.orgKey);
}

/** UTC ms of an ISO instant (NaN when it cannot be read). */
export const msOf = (iso: string): number => Date.parse(iso);

/** [startMs, endMs) holds t. */
export const inPeriod = (t: number, startMs: number, endMs: number): boolean =>
  t >= startMs && t < endMs;

/** Some time of an ascending list lies in [startMs, endMs) (binary search). */
export function anyInPeriod(sorted: Float64Array, startMs: number, endMs: number): boolean {
  let low = 0;
  let high = sorted.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sorted[mid]! < startMs) low = mid + 1;
    else high = mid;
  }
  return low < sorted.length && sorted[low]! < endMs;
}

/** U5 percent rule: one decimal (Math.round on tenths); null when the denominator is 0. */
export const percentOf = (part: number, whole: number): number | null =>
  whole > 0 ? Math.round((part * 1000) / whole) / 10 : null;

/** '12.34' from integer cents (U5 money text). */
export function usdOf(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}
