// U36 generation count window (functional-design rules.md BR366.1-BR366.3; nfr-design
// performance-design.md PD-6, security-design.md SD-2, reliability-design.md RD-3;
// logical-components.md LC-2; NFR Q1 A). Pure: the caller passes `now` (UTC milliseconds); no
// clock, no file system. The ledger holds the instants of the calls that went out; the window is
// (now - period, now]. An instant after now (the clock was turned back) stays counted while it is
// within now + 24 hours - the count never drops by turning the clock - and one farther away is
// pulled back to now when read, so a clock turned far ahead and back blocks no longer than one
// period.
import type { BriefingFailureCode, BriefingUsage } from '../../../shared/contracts/index.ts';

/** NFR Q1 A (NFR10.361): the default limit, the period and the largest limit a person may set. */
export const DEFAULT_PERIOD_LIMIT = 20;
export const PERIOD_DAYS = 1;
export const MAX_PERIOD_LIMIT = 200;
/** SCD-2: the ledger never holds more instants than the largest limit. */
export const LEDGER_MAX = MAX_PERIOD_LIMIT;
/** BR366.1: how far after now an instant still counts as it is. */
export const FUTURE_SLACK_MS = 24 * 3_600_000;

const DAY_MS = 24 * 3_600_000;

/** SD-2: the error name of the credentials wrapper (gateway-errors.ts BriefingCredentialsError). */
export const CREDENTIALS_ERROR_NAME = 'BriefingCredentialsError';
/** SD-2: the error name of a client module that did not load (real-port.ts CLIENT_LOAD_ERROR). */
export const CLIENT_LOAD_ERROR_NAME = 'BriefingClientLoadError';

const periodMs = (days: number): number => days * DAY_MS;
const iso = (ms: number): string => new Date(ms).toISOString();

/**
 * RD-3: the instants as kept - one farther than now + 24 hours becomes now - and how many were
 * pulled (the `briefing-usage-clock` line). The order is kept.
 */
export function normalize(
  sentAt: readonly string[],
  now: number,
): { readonly sentAt: string[]; readonly pulled: number } {
  let pulled = 0;
  const out = sentAt.map((at) => {
    if (Date.parse(at) <= now + FUTURE_SLACK_MS) return at;
    pulled += 1;
    return iso(now);
  });
  return { sentAt: out, pulled };
}

/** BR366.1: whether one instant counts in the window ending at now. */
const inWindow = (at: string, now: number, days: number): boolean => {
  const ms = Date.parse(at);
  return ms > now - periodMs(days) && ms <= now + FUTURE_SLACK_MS;
};

/** BR366.1: the calls of the window (the window's start itself is outside, now is inside). */
export function countInWindow(sentAt: readonly string[], now: number, days = PERIOD_DAYS): number {
  return sentAt.filter((at) => inWindow(at, now, days)).length;
}

/** BR366.2: when the earliest call of the window leaves it; undefined for an empty window. */
export function nextAtOf(
  sentAt: readonly string[],
  now: number,
  days = PERIOD_DAYS,
): string | undefined {
  const inside = sentAt.filter((at) => inWindow(at, now, days)).map((at) => Date.parse(at));
  if (inside.length === 0) return undefined;
  return iso(Math.min(...inside) + periodMs(days));
}

/** SCD-2: the window's instants, oldest first, at most LEDGER_MAX (the newest are kept). */
export function pruneWindow(sentAt: readonly string[], now: number, days = PERIOD_DAYS): string[] {
  const kept = sentAt
    .filter((at) => inWindow(at, now, days))
    .sort((a, b) => Date.parse(a) - Date.parse(b));
  return kept.slice(Math.max(0, kept.length - LEDGER_MAX));
}

/** C50 usage: used, the limit, the period, and nextAt only when the limit is reached. */
export function usageOf(
  sentAt: readonly string[],
  now: number,
  limit: number,
  days = PERIOD_DAYS,
): BriefingUsage {
  const used = countInWindow(sentAt, now, days);
  if (used < limit) return { used, limit, periodDays: days };
  const nextAt = nextAtOf(sentAt, now, days);
  return nextAt === undefined
    ? { used, limit, periodDays: days }
    : { used, limit, periodDays: days, nextAt };
}

/**
 * SD-2 (allow list, review Minor 6): the results of a call that never went out - the credentials
 * wrapper (provider failure, blocked bearer token), credentials without an error name (an empty
 * profile) and a client module that did not load. Every other result went out and counts, an
 * unknown error name too.
 */
export function wasNotSent(result: {
  readonly code: BriefingFailureCode;
  readonly errorName: string | null;
}): boolean {
  if (result.errorName === CREDENTIALS_ERROR_NAME) return true;
  if (result.errorName === CLIENT_LOAD_ERROR_NAME) return true;
  return result.code === 'credentials' && result.errorName === null;
}
