// Report periods (BR61.1-BR61.3, NFR8.8, NFR2.41): the first period, day boundaries in the
// server's time zone (fixed numbers per zone and date), week and month buckets, input errors.
// The time zone is passed to the functions; the process TZ is never changed.
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { reportPresetRange } from '../../../src/shared/contracts/index.ts';
import { loadReportPeriod } from '../../../src/server/u7-demo/index.ts';
import { parseReportPeriod } from '../../../src/server/u7-demo/featured.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  bucketIndexOf,
  buckets,
  checkPeriodQuery,
  dayStartMs,
  defaultPeriod,
  granularityOf,
  periodBounds,
} from '../../../src/server/u8-reports-analytics/calc/period.ts';
import { HOUR, ms, NOW, SAMPLE_PERIOD } from '../fixtures/u8-setup.ts';

/** startMs and endMs of one day in a zone, as ISO texts. */
function day(date: string, timeZone: string): [string, string, number] {
  const result = periodBounds(date, date, timeZone);
  if (!result.ok) throw new Error(`no bounds for ${date} in ${timeZone}`);
  const { startMs, endMs } = result.bounds;
  return [new Date(startMs).toISOString(), new Date(endMs).toISOString(), (endMs - startMs) / HOUR];
}

describe('report periods', () => {
  it('starts with the sample reference period in sample mode and last week otherwise (BR61.1)', async () => {
    // U7 reads the reference period loosely from demo/demo-guide.json (loadDemoGuide unchanged).
    const log = memoryLogger('debug');
    expect(await loadReportPeriod(APP_ROOT, log.logger)).toEqual(SAMPLE_PERIOD);
    expect(await loadReportPeriod(join(APP_ROOT, 'no-such-folder'), log.logger)).toBeNull();
    for (const text of [
      '{"reportPeriod":{"from":"2026-10-31","to":"2026-10-01"}}',
      '{"reportPeriod":{"from":"2026-02-30","to":"2026-03-01"}}',
      '{"reportPeriod":{"from":"1999-12-31","to":"2026-01-01"}}',
      '{"reportPeriod":"2026-10"}',
      '{"schemaVersion":1}',
      'not json',
    ]) {
      expect(parseReportPeriod(text), text).toBeNull();
    }
    expect(log.lines()).toEqual([]);
    expect(defaultPeriod('demo', SAMPLE_PERIOD, NOW, 'UTC')).toEqual({
      preset: 'custom',
      from: '2026-10-01',
      to: '2026-10-31',
      basis: 'sample',
    });
    // 2026-11-04 is a Wednesday: last week is Monday 10-26 to Sunday 11-01.
    const lastWeek = { preset: 'last-week', from: '2026-10-26', to: '2026-11-01', basis: 'today' };
    expect(defaultPeriod('real', SAMPLE_PERIOD, NOW, 'UTC')).toEqual(lastWeek);
    expect(defaultPeriod('demo', null, NOW, 'UTC')).toEqual(lastWeek);
    // A broken reference period (from after to) falls back to last week.
    expect(defaultPeriod('demo', { from: '2026-10-31', to: '2026-10-01' }, NOW, 'UTC')).toEqual(
      lastWeek,
    );
  });

  it('makes the presets with Monday weeks and calendar months, across years (BR61.1, Q3 A)', () => {
    expect(reportPresetRange('this-week', '2026-11-04')).toEqual({
      from: '2026-11-02',
      to: '2026-11-04',
    });
    expect(reportPresetRange('this-month', '2026-11-04')).toEqual({
      from: '2026-11-01',
      to: '2026-11-04',
    });
    expect(reportPresetRange('last-month', '2026-03-15')).toEqual({
      from: '2026-02-01',
      to: '2026-02-28',
    });
    expect(reportPresetRange('last-month', '2027-01-02')).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    });
    // The Monday week of 2027-01-03 starts in December (crosses the month and the year).
    expect(reportPresetRange('this-week', '2027-01-03')).toEqual({
      from: '2026-12-28',
      to: '2027-01-03',
    });
    expect(reportPresetRange('last-week', '2027-01-04')).toEqual({
      from: '2026-12-28',
      to: '2027-01-03',
    });
  });

  it('uses the first valid instant when a zone has no midnight (Sao_Paulo 2018-11-04, Beirut 2026-03-29)', () => {
    expect(day('2018-11-04', 'America/Sao_Paulo')).toEqual([
      '2018-11-04T03:00:00.000Z',
      '2018-11-05T02:00:00.000Z',
      23,
    ]);
    expect(day('2026-03-29', 'Asia/Beirut')).toEqual([
      '2026-03-28T22:00:00.000Z',
      '2026-03-29T21:00:00.000Z',
      23,
    ]);
  });

  it('uses the first of two midnights and keeps 25-hour days whole (Havana 2026-11-01, Beirut 2026-10-24)', () => {
    expect(day('2026-11-01', 'America/Havana')).toEqual([
      '2026-11-01T04:00:00.000Z',
      '2026-11-02T05:00:00.000Z',
      25,
    ]);
    // The day before ends where 11-01 starts (its first 00:00).
    expect(day('2026-10-31', 'America/Havana')[1]).toBe('2026-11-01T04:00:00.000Z');
    expect(day('2026-10-24', 'Asia/Beirut')).toEqual([
      '2026-10-23T21:00:00.000Z',
      '2026-10-24T22:00:00.000Z',
      25,
    ]);
  });

  it('follows 02:00 switches and a fixed zone (Berlin 2026-03-29 / 10-25, Seoul)', () => {
    expect(day('2026-03-29', 'Europe/Berlin')).toEqual([
      '2026-03-28T23:00:00.000Z',
      '2026-03-29T22:00:00.000Z',
      23,
    ]);
    expect(day('2026-10-25', 'Europe/Berlin')).toEqual([
      '2026-10-24T22:00:00.000Z',
      '2026-10-25T23:00:00.000Z',
      25,
    ]);
    const october = periodBounds('2026-10-01', '2026-10-31', 'Asia/Seoul');
    expect(october.ok && [october.bounds.startMs, october.bounds.endMs]).toEqual([
      ms('2026-09-30T15:00:00Z'),
      ms('2026-10-31T15:00:00Z'),
    ]);
  });

  it('answers 400 on the field for a date the zone does not have (Pacific/Apia 2011-12-30)', () => {
    expect(dayStartMs('2011-12-30', 'Pacific/Apia')).toBeNull();
    expect(periodBounds('2011-12-30', '2011-12-31', 'Pacific/Apia')).toEqual({
      ok: false,
      field: 'from',
    });
    expect(periodBounds('2011-12-29', '2011-12-30', 'Pacific/Apia')).toEqual({
      ok: false,
      field: 'to',
    });
  });

  it('checks the query: both dates or none, real dates in range, from <= to, the server zone (BR61.3)', () => {
    const check = (q: object, takes = true) => checkPeriodQuery(q, 'Asia/Seoul', takes);
    expect(check({})).toEqual({ ok: true, from: null, to: null });
    expect(check({ from: '2026-10-01', to: '2026-10-31' })).toEqual({
      ok: true,
      from: '2026-10-01',
      to: '2026-10-31',
    });
    expect(check({ from: '2026-10-01' })).toEqual({ ok: false, field: 'to' });
    expect(check({ to: '2026-10-01' })).toEqual({ ok: false, field: 'from' });
    expect(check({ from: '2026-02-30', to: '2026-03-01' })).toEqual({ ok: false, field: 'from' });
    expect(check({ from: '1999-12-31', to: '2026-01-01' })).toEqual({ ok: false, field: 'from' });
    expect(check({ from: '2026-01-01', to: '2101-01-01' })).toEqual({ ok: false, field: 'to' });
    expect(check({ from: '2026-10-31', to: '2026-10-01' })).toEqual({ ok: false, field: 'from' });
    expect(check({ timeZone: 'UTC' })).toEqual({ ok: false, field: 'timeZone' });
    expect(check({ timeZone: 'Asia/Seoul' })).toEqual({ ok: true, from: null, to: null });
    // Analytics without a period refuse dates on field from.
    expect(check({ to: '2026-10-01' }, false)).toEqual({ ok: false, field: 'from' });
    expect(check({}, false)).toEqual({ ok: true, from: null, to: null });
  });

  it('makes week buckets up to 92 days and month buckets beyond, clipped to the period (BR65.1)', () => {
    expect(granularityOf('2026-10-01', '2026-12-31')).toBe('week');
    expect(granularityOf('2026-10-01', '2027-01-01')).toBe('month');
    expect(granularityOf(null, null)).toBe('month');
    const weeks = buckets('2026-10-01', '2026-10-31', 'week');
    expect(weeks.map((b) => [b.bucketStart, b.bucketEnd])).toEqual([
      ['2026-10-01', '2026-10-04'],
      ['2026-10-05', '2026-10-11'],
      ['2026-10-12', '2026-10-18'],
      ['2026-10-19', '2026-10-25'],
      ['2026-10-26', '2026-10-31'],
    ]);
    expect(weeks[0]?.first).toBe('2026-09-28');
    const yearEnd = buckets('2026-12-28', '2027-01-03', 'week');
    expect(yearEnd.map((b) => [b.bucketStart, b.bucketEnd])).toEqual([
      ['2026-12-28', '2027-01-03'],
    ]);
    const months = buckets('2026-08-15', '2026-10-02', 'month');
    expect(months.map((b) => [b.bucketStart, b.bucketEnd])).toEqual([
      ['2026-08-15', '2026-08-31'],
      ['2026-09-01', '2026-09-30'],
      ['2026-10-01', '2026-10-02'],
    ]);
    expect(bucketIndexOf(weeks, '2026-10-12')).toBe(2);
    expect(bucketIndexOf(weeks, '2026-10-31')).toBe(4);
    expect(bucketIndexOf(weeks, '2026-09-30')).toBe(-1);
    expect(bucketIndexOf(weeks, '2026-11-01')).toBe(-1);
  });
});
