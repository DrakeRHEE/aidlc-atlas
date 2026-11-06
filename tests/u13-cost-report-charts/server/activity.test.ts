// U13 activity heatmap (C23, BR97.1; AC6.4.1, AC6.4.2): audit entries and human decisions into
// the 7 x 24 wall-clock cells of the server time zone, daylight saving and half- and
// quarter-hour zones included, the period cut by binary search. Made-up instants.
import { describe, expect, it } from 'vitest';
import {
  auditActivity,
  humanActivity,
  lowerBound,
} from '../../../src/server/u8-reports-analytics/value-metrics/activity.ts';
import {
  alphaSnapshot,
  auditAt,
  event,
  humanApproval,
  intentRecord,
  NOW,
} from '../../u8-reports-analytics/fixtures/u8-setup.ts';
import { chartSetup } from '../fixtures/chart-doors.ts';

const ms = (iso: string): number => Date.parse(iso);
const times = (...isos: string[]): Float64Array => Float64Array.from(isos.map(ms)).sort();
const PERIOD = { from: '2026-01-01', to: '2026-12-31' };
const input = (
  timeZone: string,
  startMs = ms('2026-01-01T00:00:00Z'),
  endMs = ms('2027-01-01T00:00:00Z'),
) => ({
  period: PERIOD,
  startMs,
  endMs,
  timeZone,
});

/** The non-zero cells as "weekday:hour=count". */
const filled = (cells: readonly (readonly number[])[]): string[] =>
  cells.flatMap((row, d) => row.flatMap((n, h) => (n > 0 ? [`${d}:${h}=${n}`] : [])));

describe('U13 activity counts (BR97.1)', () => {
  it('counts each audit entry in its weekday and hour cell of the server zone (AC6.4.1)', () => {
    // Tuesday 2026-10-06 10:xx in Seoul (01:xx UTC) twice, Sunday 2026-10-11 23:10 once.
    const heat = auditActivity(
      [times('2026-10-06T01:05:00Z', '2026-10-06T01:55:00Z'), times('2026-10-11T14:10:00Z')],
      input('Asia/Seoul'),
    );
    expect(heat.cells).toHaveLength(7);
    expect(heat.cells.every((row) => row.length === 24)).toBe(true);
    expect(filled(heat.cells)).toEqual(['1:10=2', '6:23=1']);
    expect([heat.total, heat.max, heat.humanOnly]).toEqual([3, 2, false]);
  });

  it('counts human decisions only when humanOnly, never more than all activity', async () => {
    const human = humanApproval('e1', '2026-10-06T01:05:00Z');
    const automatic = event({
      eventId: 'e2',
      occurredAt: '2026-10-06T01:10:00Z',
      kind: 'approved',
      subkind: 'autonomous',
      letter: 'A',
      actorKind: 'agent',
    });
    const snapshot = alphaSnapshot([
      intentRecord({
        slug: 'one',
        dirName: '261001-one',
        auditEntries: [auditAt('2026-10-06T01:05:00Z', 1), auditAt('2026-10-06T01:10:00Z', 2)],
      }),
    ]);
    const setup = chartSetup(snapshot, NOW, { events: [human, automatic], timeZone: 'Asia/Seoul' });
    const period = { from: '2026-10-05', to: '2026-10-11' };
    const all = await setup.metrics.activity(period, false);
    const people = await setup.metrics.activity(period, true);
    expect(filled(people.data.cells)).toEqual(['1:10=1']);
    expect(people.data.humanOnly).toBe(true);
    expect(people.data.total).toBeLessThanOrEqual(all.data.total);
    expect(all.data.total).toBe(2);
    // Only the humanOnly read asks U4 (the audit times come from the shared slot).
    expect(setup.calls.decisions).toBe(1);
  });

  it('never fills the skipped hour of a spring-forward day (America/New_York, March) (AC6.4.2)', () => {
    // 2026-03-08: 01:30 EST (06:30Z), then the clock jumps from 02:00 to 03:00; 03:30 EDT (07:30Z).
    const heat = auditActivity(
      [times('2026-03-08T06:30:00Z', '2026-03-08T07:30:00Z')],
      input('America/New_York'),
    );
    expect(filled(heat.cells)).toEqual(['6:1=1', '6:3=1']);
    expect(heat.cells[6]![2]).toBe(0);
  });

  it('puts both occurrences of a repeated hour in one cell (America/New_York, November) (AC6.4.2)', () => {
    // 2026-11-01: 01:30 EDT (05:30Z) and 01:30 EST (06:30Z) are both Sunday 01:xx.
    const heat = auditActivity(
      [times('2026-11-01T05:30:00Z', '2026-11-01T06:30:00Z')],
      input('America/New_York'),
    );
    expect(filled(heat.cells)).toEqual(['6:1=2']);
  });

  it('turns the day at local midnight in half- and quarter-hour zones (Asia/Kolkata, Asia/Kathmandu)', () => {
    // Kolkata +05:30: 18:29Z is Monday 23:59, 18:30Z Tuesday 00:00.
    const kolkata = auditActivity(
      [times('2026-10-05T18:29:00Z', '2026-10-05T18:30:00Z')],
      input('Asia/Kolkata'),
    );
    expect(filled(kolkata.cells)).toEqual(['0:23=1', '1:0=1']);
    // Kathmandu +05:45: 18:14Z is Monday 23:59, 18:15Z Tuesday 00:00.
    const kathmandu = auditActivity(
      [times('2026-10-05T18:14:00Z', '2026-10-05T18:15:00Z')],
      input('Asia/Kathmandu'),
    );
    expect(filled(kathmandu.cells)).toEqual(['0:23=1', '1:0=1']);
  });

  it('cuts the period as [start, end) by binary search', () => {
    const start = ms('2026-10-05T00:00:00Z');
    const end = ms('2026-10-12T00:00:00Z');
    const list = times(
      '2026-10-04T23:59:59Z',
      '2026-10-05T00:00:00Z',
      '2026-10-11T23:59:59Z',
      '2026-10-12T00:00:00Z',
    );
    expect([lowerBound(list, start), lowerBound(list, end)]).toEqual([1, 3]);
    const heat = auditActivity([list], input('UTC', start, end));
    expect(heat.total).toBe(2);
    expect(filled(heat.cells)).toEqual(['0:0=1', '6:23=1']);
  });

  it('keeps total equal to the sum of the cells', () => {
    const many = times(
      ...Array.from({ length: 50 }, (_, i) =>
        new Date(ms('2026-10-05T00:00:00Z') + i * 3_517_000).toISOString(),
      ),
    );
    const heat = auditActivity([many, many], input('Asia/Seoul'));
    const sum = heat.cells.flat().reduce((n, c) => n + c, 0);
    expect(heat.total).toBe(sum);
    expect(heat.total).toBe(100);
    expect(heat.max).toBe(Math.max(...heat.cells.flat()));
  });

  it('gives an empty period zero cells, total 0 and max 0', () => {
    const heat = auditActivity([times('2026-10-06T01:05:00Z')], input('UTC', 0, 1));
    expect([heat.total, heat.max]).toEqual([0, 0]);
    expect(heat.cells.flat().every((n) => n === 0)).toBe(true);
    expect(humanActivity([], input('UTC')).total).toBe(0);
  });
});
