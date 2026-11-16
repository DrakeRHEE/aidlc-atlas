// U40 graph axis ticks (BR404.1, NFR3.406): the three middle ticks at a quarter, a half and three
// quarters, the date only from 48 hours on, the time only inside one day, date and time across
// a date change, the whole date and time as the title, and only the half tick when the boxes
// would touch or leave the drawing. Times are in UTC so the wall clock is fixed.
import { describe, expect, it } from 'vitest';
import { formatDateTime } from '../../../src/web/app-shell/visual/format.ts';
import { axisTicks, DATE_ONLY_MS } from '../../../src/web/u4-decisions-time/graph/axis-ticks.ts';

const ZONE = 'UTC';
const H = 3_600_000;
const at = (iso: string) => Date.parse(iso);
/** The graph's scale: 220 (name column) .. 976 (1000 minus the right pad) for [a, b]. */
const scaleOf =
  (a: number, b: number, left = 220, right = 976) =>
  (t: number) =>
    left + ((t - a) / (b - a)) * (right - left);

describe('axisTicks (BR404.1)', () => {
  it('draws three ticks at a quarter, a half and three quarters - never the ends', () => {
    const a = at('2026-11-03T00:00:00Z');
    const b = a + 8 * H;
    const ticks = axisTicks(a, b, scaleOf(a, b), 'ko', ZONE);
    expect(ticks.map((t) => t.x)).toEqual([409, 598, 787]);
    expect(ticks.some((t) => t.x === 220 || t.x === 976)).toBe(false);
  });

  it('writes the date only from 48 hours on', () => {
    const a = at('2026-11-01T00:00:00Z');
    const b = a + DATE_ONLY_MS;
    expect(axisTicks(a, b, scaleOf(a, b), 'ko', ZONE).map((t) => t.label)).toEqual([
      '11-01',
      '11-02',
      '11-02',
    ]);
    const c = a + 10 * 24 * H;
    expect(axisTicks(a, c, scaleOf(a, c), 'en', ZONE).map((t) => t.label)).toEqual([
      '11-03',
      '11-06',
      '11-08',
    ]);
  });

  it('writes the time only for a shorter range inside one day', () => {
    const a = at('2026-11-07T08:00:00Z');
    const b = at('2026-11-07T16:00:00Z');
    expect(axisTicks(a, b, scaleOf(a, b), 'ko', ZONE).map((t) => t.label)).toEqual([
      '10:00',
      '12:00',
      '14:00',
    ]);
  });

  it('writes date and time for a shorter range across a date change', () => {
    const a = at('2026-11-06T20:00:00Z');
    const b = at('2026-11-07T04:00:00Z');
    expect(axisTicks(a, b, scaleOf(a, b), 'ko', ZONE).map((t) => t.label)).toEqual([
      '11-06 22:00',
      '11-07 00:00',
      '11-07 02:00',
    ]);
  });

  it('gives each tick the whole date and time in the app language as its title', () => {
    const a = at('2026-11-07T08:00:00Z');
    const b = at('2026-11-07T16:00:00Z');
    const [first] = axisTicks(a, b, scaleOf(a, b), 'en', ZONE);
    expect(first!.title).toBe(formatDateTime(at('2026-11-07T10:00:00Z'), 'en', ZONE));
    const [firstKo] = axisTicks(a, b, scaleOf(a, b), 'ko', ZONE);
    expect(firstKo!.title).toBe(formatDateTime(at('2026-11-07T10:00:00Z'), 'ko', ZONE));
  });

  it('keeps only the half tick when the boxes would touch each other', () => {
    const a = at('2026-11-06T20:00:00Z');
    const b = at('2026-11-07T04:00:00Z');
    // A narrow drawing: about 50 units between ticks, each "11-06 22:00" box is about 79.
    const ticks = axisTicks(a, b, scaleOf(a, b, 220, 420), 'ko', ZONE);
    expect(ticks).toHaveLength(1);
    expect(ticks[0]!.label).toBe('11-07 00:00');
  });

  it('keeps only the half tick when a box would cross the start or the end of the drawing', () => {
    const a = at('2026-11-07T08:00:00Z');
    const b = at('2026-11-07T16:00:00Z');
    // 40 units wide: the first box ("10:00", about 36 wide) around x = 10 starts before x(a).
    const ticks = axisTicks(a, b, scaleOf(a, b, 0, 40), 'ko', ZONE);
    expect(ticks.map((t) => t.label)).toEqual(['12:00']);
  });

  it('follows the wall clock of the zone it is given', () => {
    // 00:00-08:00 UTC is 09:00-17:00 in Seoul: one day there, so the time only.
    const a = at('2026-11-07T00:00:00Z');
    const b = at('2026-11-07T08:00:00Z');
    expect(axisTicks(a, b, scaleOf(a, b), 'ko', 'Asia/Seoul').map((t) => t.label)).toEqual([
      '11:00',
      '13:00',
      '15:00',
    ]);
  });
});
