// U11 BR86.1: the marks of one graph lane - points and clusters - as a pure function, in the
// fixed coordinates of the graph (viewBox width 1000; the drawing width 0-756 left of the
// 24-unit right pad and right of the 220-unit name column). Points are never moved away from
// their time position (this replaces the old POINT_GAP push).
//   step 0 (paired D, decided 2026-11-06): a D whose own approval A (D id = '<A id>:D') is in
//          the same lane input is left out of steps 1 and 2. When that A ends up a point, the
//          D gets its own point mark at the A's x (drawn below it, pressable on its own,
//          `attached`); when the A is in a cluster, the D joins that cluster. A D without its
//          A in the input is an ordinary point.
//   step 1 (chain, 8): from the left, the next point joins the group when its x is at most 8
//          from the group's last point; a group's mark sits midway between its first and last x
//   step 2 (merge, 24): marks are pushed on a stack; a new mark closer than 24 to the top one
//          is merged with it (members joined, x midway between the merged first and last x)
//          and compared again with the new top (a chain of merges)
// Result: neighbouring marks (attached D marks not counted) are at least 24 apart, so a lane
// holds at most floor(756 / 24) + 1 = 32 marks (<= 1000 / 8, AC4.2.3). O(k) for k points.

export const CHAIN_GAP = 8;
export const MERGE_GAP = 24;
export const DRAW_WIDTH = 756;
/** Most marks one lane can hold, attached D marks not counted (AC4.2.3). */
export const MAX_MARKS_PER_LANE = Math.floor(DRAW_WIDTH / MERGE_GAP) + 1;

export interface LaneItem<T> {
  /** 0-DRAW_WIDTH, in time order. */
  readonly x: number;
  readonly item: T;
  /** Identity of the item (an event id); needed only for step 0. */
  readonly id?: string;
  /** For a D: the id of its own approval A (step 0). */
  readonly partner?: string;
}

export interface LaneMark<T> {
  readonly kind: 'point' | 'cluster';
  /** Midway between the first and last member's x (the point's own x for one member). */
  readonly x: number;
  readonly firstX: number;
  readonly lastX: number;
  /** In time order. */
  readonly members: readonly T[];
  /** Step 0: the point mark of a D drawn under its A's point (same x). */
  readonly attached: boolean;
}

interface Draft<T> {
  firstX: number;
  lastX: number;
  entries: LaneItem<T>[];
}

const mid = (d: Draft<unknown>): number => (d.firstX + d.lastX) / 2;

function chains<T>(items: readonly LaneItem<T>[]): Draft<T>[] {
  const out: Draft<T>[] = [];
  let current: Draft<T> | null = null;
  for (const entry of items) {
    if (current && entry.x - current.lastX <= CHAIN_GAP) {
      current.lastX = entry.x;
      current.entries.push(entry);
    } else {
      current = { firstX: entry.x, lastX: entry.x, entries: [entry] };
      out.push(current);
    }
  }
  return out;
}

function merged<T>(items: readonly LaneItem<T>[]): Draft<T>[] {
  const stack: Draft<T>[] = [];
  for (let next of chains(items)) {
    let top = stack[stack.length - 1];
    while (top && mid(next) - mid(top) < MERGE_GAP) {
      stack.pop();
      // Merge into the older draft in place (no array copies: O(k) overall).
      top.lastX = next.lastX;
      for (const entry of next.entries) top.entries.push(entry);
      next = top;
      top = stack[stack.length - 1];
    }
    stack.push(next);
  }
  return stack;
}

const markOf = <T>(d: Draft<T>, attached = false): LaneMark<T> => ({
  kind: d.entries.length === 1 ? 'point' : 'cluster',
  x: mid(d),
  firstX: d.firstX,
  lastX: d.lastX,
  members: d.entries.map((e) => e.item),
  attached,
});

export function clusterLane<T>(items: readonly LaneItem<T>[]): LaneMark<T>[] {
  const ids = new Set<string>();
  for (const e of items) if (e.id !== undefined) ids.add(e.id);
  const paired = (e: LaneItem<T>) => e.partner !== undefined && ids.has(e.partner);
  const drafts = merged(items.filter((e) => !paired(e)));
  const draftOf = new Map<string, Draft<T>>();
  for (const d of drafts) for (const e of d.entries) if (e.id !== undefined) draftOf.set(e.id, d);
  const attachedTo = new Map<Draft<T>, LaneItem<T>[]>();
  for (const d of items.filter(paired)) {
    const owner = draftOf.get(d.partner!)!;
    if (owner.entries.length === 1) {
      attachedTo.set(owner, [...(attachedTo.get(owner) ?? []), d]);
    } else {
      // Into the A's cluster, right after its A (members stay in time order).
      owner.entries.splice(owner.entries.findIndex((e) => e.id === d.partner) + 1, 0, d);
    }
  }
  const out: LaneMark<T>[] = [];
  for (const d of drafts) {
    out.push(markOf(d));
    for (const D of attachedTo.get(d) ?? []) {
      const x = mid(d);
      out.push(markOf({ firstX: x, lastX: x, entries: [D] }, true));
    }
  }
  return out;
}
