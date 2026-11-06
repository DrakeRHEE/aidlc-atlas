// U11 graph viewport (BR86.2, BR86.4; AC4.1.1, AC4.1.2, AC5.3.1, NFR6.11): zoom, pan, reset,
// the smallest range, the button rules, the cluster range, the minimap handles and the
// first-A range of demo scene 3. Pure functions, no DOM.
import { describe, expect, it } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import { layoutFull, type Range } from '../../../src/web/u4-decisions-time/graph/layout.ts';
import {
  brushRange,
  clusterRange,
  controlsOf,
  firstAFocus,
  firstAPoint,
  isWhole,
  lengthOf,
  MIN_RANGE_MS,
  minRangeOf,
  moveHandle,
  pan,
  zoomIn,
  zoomOut,
} from '../../../src/web/u4-decisions-time/graph/viewport.ts';
import { approval, at, event } from '../../u4-decisions-time/fixtures/time-inputs.ts';

const MIN = 60_000;
const HOUR = 3_600_000;
const T0 = Date.parse(at('08:00'));
const WHOLE: Range = [T0, T0 + 10 * HOUR];
const isoAt = (ms: number) => new Date(ms).toISOString();

const full = (events: DecisionEvent[]) =>
  layoutFull({
    events,
    allEvents: events,
    segments: [],
    runs: [],
    width: 1000,
    now: T0 + 12 * HOUR,
  });
const answer = (id: string, ms: number, personKey = 'p-kim') =>
  event({ eventId: id, occurredAt: isoAt(ms), personKey, personId: personKey });

describe('graph viewport (BR86.2)', () => {
  it('zooms in to half and out to double around the middle', () => {
    const half = zoomIn(WHOLE, WHOLE);
    expect(half).toEqual([T0 + 2.5 * HOUR, T0 + 7.5 * HOUR]);
    expect(zoomOut(half, WHOLE)).toEqual(WHOLE);
    expect(zoomIn(half, WHOLE)).toEqual([T0 + 3.75 * HOUR, T0 + 6.25 * HOUR]);
  });

  it('stops zooming in at one minute and zooming out at the whole range', () => {
    let range: Range = WHOLE;
    for (let i = 0; i < 30; i += 1) range = zoomIn(range, WHOLE);
    expect(lengthOf(range)).toBe(MIN_RANGE_MS);
    expect(zoomOut(WHOLE, WHOLE)).toEqual(WHOLE);
    // Zooming out near an end keeps the doubled range inside the whole range.
    expect(zoomOut([T0, T0 + HOUR], WHOLE)).toEqual([T0, T0 + 2 * HOUR]);
  });

  it('pans a quarter of the length and stops at the ends', () => {
    const range: Range = [T0 + 4 * HOUR, T0 + 6 * HOUR];
    expect(pan(range, WHOLE, 1)).toEqual([T0 + 4.5 * HOUR, T0 + 6.5 * HOUR]);
    expect(pan(range, WHOLE, -1)).toEqual([T0 + 3.5 * HOUR, T0 + 5.5 * HOUR]);
    expect(pan([T0 + 9 * HOUR, T0 + 10 * HOUR], WHOLE, 1)).toEqual([T0 + 9 * HOUR, T0 + 10 * HOUR]);
    expect(pan([T0 + 0.1 * HOUR, T0 + 1.1 * HOUR], WHOLE, -1)).toEqual([T0, T0 + HOUR]);
  });

  it('tells whole from zoomed and enables only the buttons that do something', () => {
    expect(isWhole(WHOLE, WHOLE)).toBe(true);
    expect(controlsOf(WHOLE, WHOLE)).toEqual({
      canZoomIn: true,
      canZoomOut: false,
      canLeft: false,
      canRight: false,
      canReset: false,
    });
    const zoomed = zoomIn(WHOLE, WHOLE);
    expect(isWhole(zoomed, WHOLE)).toBe(false);
    expect(controlsOf(zoomed, WHOLE)).toEqual({
      canZoomIn: true,
      canZoomOut: true,
      canLeft: true,
      canRight: true,
      canReset: true,
    });
  });

  it('uses min(1 minute, whole length) as the smallest range', () => {
    expect(minRangeOf(WHOLE)).toBe(MIN);
    const short: Range = [T0, T0 + 30_000];
    expect(minRangeOf(short)).toBe(30_000);
    expect(zoomIn(short, short)).toEqual(short);
  });

  it('disables zoom in and the pans for a whole range of the smallest length or one decision', () => {
    const short: Range = [T0, T0 + 30_000];
    const off = { canZoomIn: false, canZoomOut: false, canLeft: false, canRight: false };
    expect(controlsOf(short, short)).toEqual({ ...off, canReset: false });
    // One decision: layoutFull gives it an hour-long whole range; nothing to zoom into.
    const single = full([approval('A1', at('10:00'))]);
    expect(lengthOf(single.range)).toBe(HOUR);
    expect(controlsOf(single.range, single.range, 1)).toEqual({ ...off, canReset: false });
  });

  it('opens a pressed cluster with 10% room on both sides, at least the smallest range', () => {
    expect(clusterRange(T0 + HOUR, T0 + 2 * HOUR, WHOLE)).toEqual([
      T0 + 0.9 * HOUR,
      T0 + 2.1 * HOUR,
    ]);
    // Points 10 s apart get one minute around them.
    const tight = clusterRange(T0 + HOUR, T0 + HOUR + 10_000, WHOLE);
    expect(lengthOf(tight)).toBe(MIN);
    expect(tight[0]).toBe(T0 + HOUR + 5_000 - MIN / 2);
    // At the start of the whole range the room is moved inside.
    expect(clusterRange(T0, T0 + HOUR, WHOLE)).toEqual([T0, T0 + 1.2 * HOUR]);
  });

  it('keeps the minimap handles apart by the smallest range and inside the whole range', () => {
    const range: Range = [T0 + HOUR, T0 + 2 * HOUR];
    expect(moveHandle(range, WHOLE, 'start', T0 + 3 * HOUR)).toEqual([
      T0 + 2 * HOUR - MIN,
      range[1],
    ]);
    expect(moveHandle(range, WHOLE, 'end', T0)).toEqual([range[0], T0 + HOUR + MIN]);
    expect(moveHandle(range, WHOLE, 'start', T0 - HOUR)).toEqual([T0, range[1]]);
    expect(moveHandle(range, WHOLE, 'end', T0 + 20 * HOUR)).toEqual([range[0], WHOLE[1]]);
    expect(brushRange(T0 + 3 * HOUR, T0 + HOUR, WHOLE)).toEqual([T0 + HOUR, T0 + 3 * HOUR]);
    expect(lengthOf(brushRange(T0 + HOUR, T0 + HOUR, WHOLE))).toBe(MIN);
  });
});

describe('first-A range (BR86.4)', () => {
  it('halves from the whole range until the first A is drawn on its own', () => {
    const a = T0 + 5 * HOUR;
    const events = [
      answer('first', T0),
      approval('A1', isoAt(a)),
      answer('close', a + 30_000),
      answer('last', T0 + 10 * HOUR),
    ];
    const layout = full(events);
    const range = firstAFocus(layout);
    // 30 s must reach 24 drawing units: 10 h / 64 = 562.5 s is the first such half.
    expect(lengthOf(range)).toBe((10 * HOUR) / 64);
    expect((range[0] + range[1]) / 2).toBe(a);
    expect(firstAPoint(layout)).toEqual({ eventId: 'A1', t: a });
  });

  it('moves a range past an end inside, stays at the smallest range, and opens the whole without an A', () => {
    const atStart = full([
      approval('A1', isoAt(T0)),
      answer('close', T0 + 30_000),
      answer('last', T0 + 10 * HOUR),
    ]);
    const shifted = firstAFocus(atStart);
    expect(shifted[0]).toBe(T0);
    expect(lengthOf(shifted)).toBe((10 * HOUR) / 64);
    const same = full([
      approval('A1', isoAt(T0 + HOUR)),
      answer('twin', T0 + HOUR),
      answer('z', T0),
    ]);
    expect(lengthOf(firstAFocus(same))).toBe(MIN);
    const none = full([answer('x', T0), answer('y', T0 + HOUR)]);
    expect(firstAFocus(none)).toEqual(none.range);
  });
});
