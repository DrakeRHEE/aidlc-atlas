// Hour arithmetic and the hour texts of BR28.5. Pure: no clock, no locale.
export const MS_PER_HOUR = 3_600_000;

/** Milliseconds of an ISO 8601 instant (UTC, NFR8.4); NaN when it cannot be read. */
export const toMs = (iso: string): number => Date.parse(iso);

export const toHours = (ms: number): number => ms / MS_PER_HOUR;

/** Length of [start, end] in milliseconds; an end before the start counts as 0 (BR28.5). */
export const spanMs = (start: number, end: number): number => Math.max(0, end - start);

export interface HourWords {
  /** Shown for values above 0 and below 0.05 h. */
  readonly lessThanTenth: string;
}

export const KO_HOUR_WORDS: HourWords = { lessThanTenth: '0.1h 미만' };

/** BR28.5: '0h', '0.1h 미만' (0 < h < 0.05) or the value rounded to one decimal, e.g. '2.1h'. */
export function formatHours(hours: number, words: HourWords = KO_HOUR_WORDS): string {
  if (!(hours > 0)) return '0h';
  if (hours < 0.05) return words.lessThanTenth;
  return `${(Math.round(hours * 10) / 10).toFixed(1)}h`;
}

export type ElapsedTemplate = (elapsed: string, wait: string) => string;

const KO_TEMPLATE: ElapsedTemplate = (elapsed, wait) => `경과 ${elapsed} (대기 ${wait})`;

/** BR28.3 label: '경과 2.1h (대기 0.9h)'. Both values are rounded only here. */
export function elapsedLabel(
  elapsedHours: number,
  waitHours: number,
  template: ElapsedTemplate = KO_TEMPLATE,
  words: HourWords = KO_HOUR_WORDS,
): string {
  return template(formatHours(elapsedHours, words), formatHours(waitHours, words));
}

/** Adds hour values before any rounding (BR28.5: sums use the unrounded values). */
export const sumHours = (values: readonly number[]): number =>
  values.reduce((total, value) => total + value, 0);
