// Cost periods (BR38.1, BR38.2, NFR8.5): local dates in an injected time zone, checked
// from/to, and the presets at an injected instant.
import { describe, expect, it } from 'vitest';
import {
  checkPeriod,
  createPeriod,
  isRealDate,
} from '../../../src/server/u5-cost/ledger/period.ts';

const NOW = Date.parse('2026-11-04T05:00:00Z');

describe('U5 periods', () => {
  it('answers 400 reasons for a bad shape, a day that does not exist and from after to (BR38.2)', () => {
    expect(checkPeriod('2026-1-01')).toEqual({ ok: false, field: 'from', reason: 'format' });
    expect(checkPeriod(undefined, '2026-02-30')).toEqual({
      ok: false,
      field: 'to',
      reason: 'format',
    });
    expect(checkPeriod('2026-10-02', '2026-10-01')).toEqual({
      ok: false,
      field: 'from',
      reason: 'after-to',
    });
    expect(checkPeriod('2026-10-01', '2026-10-01')).toEqual({
      ok: true,
      from: '2026-10-01',
      to: '2026-10-01',
    });
    expect(isRealDate('2028-02-29')).toBe(true);
    expect(isRealDate('2027-02-29')).toBe(false);
  });

  it('puts a 23:59 UTC month-end completion in another month in Seoul than in UTC (NFR8.5)', () => {
    const at = '2026-10-31T23:59:00Z';
    const october = ['2026-10-01', '2026-10-31'] as const;
    const seoul = createPeriod({ timeZone: 'Asia/Seoul', now: NOW }).range(...october);
    const utc = createPeriod({ timeZone: 'UTC', now: NOW }).range(...october);
    expect(seoul.localDate(at)).toBe('2026-11-01');
    expect(seoul.contains(at)).toBe(false);
    expect(utc.localDate(at)).toBe('2026-10-31');
    expect(utc.contains(at)).toBe(true);
  });

  it('follows daylight saving in America/New_York', () => {
    const ny = createPeriod({ timeZone: 'America/New_York', now: NOW }).range(
      '2026-11-01',
      '2026-11-01',
    );
    // EDT (UTC-4) until 2026-11-01 06:00Z, EST (UTC-5) after.
    expect(ny.localDate('2026-11-01T03:59:00Z')).toBe('2026-10-31');
    expect(ny.localDate('2026-11-01T04:00:00Z')).toBe('2026-11-01');
    expect(ny.localDate('2026-11-02T04:59:00Z')).toBe('2026-11-01');
    expect(ny.contains('2026-11-02T04:59:00Z')).toBe(true);
    expect(ny.contains('2026-11-02T05:00:00Z')).toBe(false);
  });

  it('computes this month, last month and this year at the injected instant', () => {
    const seoul = createPeriod({ timeZone: 'Asia/Seoul', now: NOW });
    expect(seoul.preset('thisMonth')).toEqual({ from: '2026-11-01', to: '2026-11-04' });
    expect(seoul.preset('lastMonth')).toEqual({ from: '2026-10-01', to: '2026-10-31' });
    expect(seoul.preset('thisYear')).toEqual({ from: '2026-01-01', to: '2026-11-04' });
    expect(seoul.preset('all')).toEqual({ from: null, to: null });
    // 2026-03-01 00:30 in Seoul is still February in UTC.
    const march = createPeriod({ timeZone: 'Asia/Seoul', now: Date.parse('2026-02-28T15:30:00Z') });
    expect(march.preset('lastMonth')).toEqual({ from: '2026-02-01', to: '2026-02-28' });
    const january = createPeriod({ timeZone: 'UTC', now: Date.parse('2027-01-15T00:00:00Z') });
    expect(january.preset('lastMonth')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  it('takes from only and to only as open ranges', () => {
    const ctx = createPeriod({ timeZone: 'UTC', now: NOW });
    const after = ctx.range('2026-10-10', null);
    expect(after.contains('2026-10-09T23:59:59Z')).toBe(false);
    expect(after.contains('2027-01-01T00:00:00Z')).toBe(true);
    expect(after.hasRange).toBe(true);
    const until = ctx.range(null, '2026-10-10');
    expect(until.contains('2020-01-01T00:00:00Z')).toBe(true);
    expect(until.contains('2026-10-11T00:00:00Z')).toBe(false);
  });

  it('contains everything without dates and reuses the converted dates', () => {
    const all = createPeriod({ timeZone: 'UTC', now: NOW }).range(null, null);
    expect(all.hasRange).toBe(false);
    expect(all.contains('1999-01-01T00:00:00Z')).toBe(true);
    expect(all.containsDate('2026-10-10')).toBe(true);
    expect(all.localDate('2026-10-10T10:00:00Z')).toBe(all.localDate('2026-10-10T10:00:00Z'));
    expect(checkPeriod()).toEqual({ ok: true, from: null, to: null });
  });
});
