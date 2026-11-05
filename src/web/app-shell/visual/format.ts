// U10 C25 date and time text in the app language (BR82.1, NFR8.2): absolute times with
// Intl.DateTimeFormat in the server time zone, relative times with Intl.RelativeTimeFormat
// ("3시간 전" / "3 hours ago"), and under 60 seconds "방금" / "just now". Built-in Intl only.

export type VisualLang = 'ko' | 'en';

const LOCALES: Readonly<Record<VisualLang, string>> = { ko: 'ko-KR', en: 'en-US' };
const JUST_NOW: Readonly<Record<VisualLang, string>> = { ko: '방금', en: 'just now' };

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Largest unit first; a difference uses the first unit it reaches. */
const UNITS: ReadonlyArray<readonly [Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 365 * DAY],
  ['month', 30 * DAY],
  ['week', 7 * DAY],
  ['day', DAY],
  ['hour', HOUR],
  ['minute', MINUTE],
];

const toMs = (instant: number | string): number =>
  typeof instant === 'number' ? instant : Date.parse(instant);

/**
 * C25 formatDateTime(instant, language, timeZone): date and time on the server time zone's
 * wall clock, e.g. "2026. 11. 5. 오후 3:04" / "Nov 5, 2026, 3:04 PM". An instant that is not a
 * time gives ''. An unknown time zone name throws Intl's RangeError (a programming error).
 */
export function formatDateTime(
  instant: number | string,
  language: VisualLang,
  timeZone: string,
): string {
  const ms = toMs(instant);
  const format = new Intl.DateTimeFormat(LOCALES[language], {
    timeZone,
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return Number.isFinite(ms) ? format.format(ms) : '';
}

/**
 * C25 formatRelative(instant, now, language): "3시간 전" / "3 hours ago" (or "… 후" / "in …"
 * for a later instant); under 60 seconds either way "방금" / "just now". '' when not a time.
 */
export function formatRelative(
  instant: number | string,
  now: number,
  language: VisualLang,
): string {
  const diff = toMs(instant) - now;
  if (!Number.isFinite(diff)) return '';
  if (Math.abs(diff) < MINUTE) return JUST_NOW[language];
  const format = new Intl.RelativeTimeFormat(LOCALES[language], { numeric: 'always' });
  const [unit, size] = UNITS.find(([, s]) => Math.abs(diff) >= s) ?? ['minute', MINUTE];
  return format.format(Math.trunc(diff / size), unit);
}
