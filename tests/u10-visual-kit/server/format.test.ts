// U10 date and time text (BR82.1, NFR8.2, AC8.2.2): absolute times in ko and en on the server
// time zone's wall clock, relative times in both languages, "방금" / "just now" under 60 s,
// and '' (no throw) for a value that is not a time.
import { describe, expect, it } from 'vitest';
import { formatDateTime, formatRelative } from '../../../src/web/app-shell/visual/format.ts';

const AT = Date.parse('2026-11-05T06:04:00Z');
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

describe('formatDateTime (BR82.1)', () => {
  it('writes the Korean form on the server time zone', () => {
    expect(formatDateTime(AT, 'ko', 'Asia/Seoul')).toBe(
      new Intl.DateTimeFormat('ko-KR', {
        timeZone: 'Asia/Seoul',
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(AT),
    );
    expect(formatDateTime(AT, 'ko', 'Asia/Seoul')).toContain('2026. 11. 5.');
    expect(formatDateTime(AT, 'ko', 'Asia/Seoul')).toContain('3:04');
  });

  it('writes the English form and follows the time zone, not the machine', () => {
    expect(formatDateTime(AT, 'en', 'Asia/Seoul')).toMatch(/^Nov 5, 2026, 3:04\sPM$/);
    expect(formatDateTime('2026-11-05T06:04:00Z', 'en', 'America/New_York')).toMatch(
      /^Nov 5, 2026, 1:04\sAM$/,
    );
    expect(formatDateTime('not a time', 'en', 'Asia/Seoul')).toBe('');
  });
});

describe('formatRelative (BR82.1)', () => {
  it('writes "3시간 전" and "3 hours ago"', () => {
    expect(formatRelative(AT - 3 * HOUR, AT, 'ko')).toBe('3시간 전');
    expect(formatRelative(AT - 3 * HOUR, AT, 'en')).toBe('3 hours ago');
  });

  it('writes "방금" / "just now" under 60 seconds either way', () => {
    expect(formatRelative(AT - 59_000, AT, 'ko')).toBe('방금');
    expect(formatRelative(AT + 30_000, AT, 'en')).toBe('just now');
    expect(formatRelative(AT - 60_000, AT, 'en')).toBe('1 minute ago');
  });

  it('picks days, weeks, months and years, and later instants read "후" / "in"', () => {
    expect(formatRelative(AT - 2 * 24 * HOUR, AT, 'ko')).toBe('2일 전');
    expect(formatRelative(AT - 14 * 24 * HOUR, AT, 'en')).toBe('2 weeks ago');
    expect(formatRelative(AT - 61 * 24 * HOUR, AT, 'en')).toBe('2 months ago');
    expect(formatRelative(AT - 400 * 24 * HOUR, AT, 'ko')).toBe('1년 전');
    expect(formatRelative(AT + 5 * MINUTE, AT, 'ko')).toBe('5분 후');
    expect(formatRelative(new Date(AT + 2 * HOUR).toISOString(), AT, 'en')).toBe('in 2 hours');
  });

  it("gives '' for an instant that is not a time and throws for an unknown zone", () => {
    expect(formatRelative('yesterday', AT, 'ko')).toBe('');
    expect(formatRelative(Number.NaN, AT, 'en')).toBe('');
    expect(() => formatDateTime(AT, 'ko', 'Mars/Olympus')).toThrow(RangeError);
  });
});
