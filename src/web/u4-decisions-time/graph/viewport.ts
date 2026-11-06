// U11 BR86.2 and BR86.4: the visible time range of the decision graph as pure functions.
//   whole range - layoutFull's range (runs and events); the smallest range is
//                 min(1 minute, whole length)
//   zoom in/out - half / double the length around the middle, never below the smallest range
//                 and never beyond the whole range
//   left/right  - a quarter of the length, stopping at the ends of the whole range
//   reset       - the whole range
//   cluster     - the cluster's first..last time with 10% of that length on both sides (at
//                 least the smallest range)
//   handles     - one step = 1/100 of the whole length, a page = 1/10; start <= end - smallest
//   first A     - BR86.4 (demo scene 3): the first A point in document order (lane order, then
//                 time; autonomous approvals included) centred, halving from the whole range
//                 until that point is drawn on its own (not in a cluster); a range past an end
//                 is moved inside with its length kept; at the smallest range it stays there;
//                 no A point gives the whole range
import { applyRange, type FullLayout, type Range } from './layout.ts';

export const MIN_RANGE_MS = 60_000;
export const CLUSTER_PAD = 0.1;
export const HANDLE_STEP = 1 / 100;
export const HANDLE_PAGE = 1 / 10;

export const lengthOf = (range: Range): number => range[1] - range[0];

export function minRangeOf(whole: Range): number {
  return Math.min(MIN_RANGE_MS, lengthOf(whole));
}

/** A range of the same length moved inside the whole range (the whole range if longer). */
export function fit(range: Range, whole: Range): Range {
  const length = lengthOf(range);
  if (length >= lengthOf(whole)) return whole;
  if (range[0] < whole[0]) return [whole[0], whole[0] + length];
  if (range[1] > whole[1]) return [whole[1] - length, whole[1]];
  return range;
}

export function centred(t: number, length: number, whole: Range): Range {
  return fit([t - length / 2, t + length / 2], whole);
}

const middle = (range: Range): number => (range[0] + range[1]) / 2;

export function zoomIn(range: Range, whole: Range): Range {
  return centred(middle(range), Math.max(lengthOf(range) / 2, minRangeOf(whole)), whole);
}

export function zoomOut(range: Range, whole: Range): Range {
  return centred(middle(range), Math.min(lengthOf(range) * 2, lengthOf(whole)), whole);
}

export function pan(range: Range, whole: Range, direction: -1 | 1): Range {
  const shift = (lengthOf(range) / 4) * direction;
  return fit([range[0] + shift, range[1] + shift], whole);
}

export const isWhole = (range: Range, whole: Range): boolean =>
  range[0] <= whole[0] && range[1] >= whole[1];

/** BR86.2: the range a pressed cluster opens. */
export function clusterRange(start: number, end: number, whole: Range): Range {
  const pad = (end - start) * CLUSTER_PAD;
  const length = Math.max(end - start + 2 * pad, minRangeOf(whole));
  return centred((start + end) / 2, length, whole);
}

export interface ViewportControls {
  readonly canZoomIn: boolean;
  readonly canZoomOut: boolean;
  readonly canLeft: boolean;
  readonly canRight: boolean;
  readonly canReset: boolean;
}

/**
 * Which buttons do something (BR86.2): a whole range of the smallest length disables zoom in
 * and both pans, and so does a graph of at most one decision (BR86.2 "결정 1개 등" - layoutFull
 * gives one decision an hour-long whole range, where zooming shows nothing new).
 */
export function controlsOf(range: Range, whole: Range, decisions = 2): ViewportControls {
  const movable = decisions > 1;
  return {
    canZoomIn: movable && lengthOf(range) > minRangeOf(whole),
    canZoomOut: lengthOf(range) < lengthOf(whole),
    canLeft: movable && range[0] > whole[0],
    canRight: movable && range[1] < whole[1],
    canReset: !isWhole(range, whole),
  };
}

/** Moves one minimap handle to `to`, keeping start <= end - smallest range (BR86.2). */
export function moveHandle(range: Range, whole: Range, handle: 'start' | 'end', to: number): Range {
  const min = minRangeOf(whole);
  if (handle === 'start') return [Math.min(Math.max(to, whole[0]), range[1] - min), range[1]];
  return [range[0], Math.max(Math.min(to, whole[1]), range[0] + min)];
}

/** A range brushed on the minimap from one time to another (either direction). */
export function brushRange(from: number, to: number, whole: Range): Range {
  const a = Math.max(whole[0], Math.min(from, to));
  const b = Math.min(whole[1], Math.max(from, to));
  if (b - a >= minRangeOf(whole)) return [a, b];
  return centred((a + b) / 2, minRangeOf(whole), whole);
}

/** The first A point in document order: lane order, then time (BR86.4). */
export function firstAPoint(full: FullLayout): { eventId: string; t: number } | null {
  for (const indexes of full.laneIndexes) {
    for (const i of indexes) {
      const p = full.points[i]!;
      if (p.event.letter === 'A') return { eventId: p.event.eventId, t: p.t };
    }
  }
  return null;
}

/** BR86.4: the range demo scene 3 opens with (?focus=first-A). */
export function firstAFocus(full: FullLayout): Range {
  const whole = full.range;
  const target = firstAPoint(full);
  if (!target) return whole;
  const min = minRangeOf(whole);
  let length = lengthOf(whole);
  for (;;) {
    const range = centred(target.t, length, whole);
    if (applyRange(full, range).markOf.get(target.eventId)?.kind === 'point') return range;
    if (length <= min) return range;
    length = Math.max(length / 2, min);
  }
}
