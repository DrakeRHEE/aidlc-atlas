// BR29 graph layout as pure functions (performance-design.md NFR1.36; U11 section 6 split it).
//   layoutFull(input)      - once per answer set (useMemo): the lanes, people's colours, the
//                            whole time range, point times in time order (per lane too), the
//                            change-request link targets and the sorted segments and run starts
//   applyRange(full, range) - per zoom or pan: the points of the range found by binary search,
//                            x measured in the range, each lane's marks (clusterLane, BR86.1),
//                            the event -> mark table, the links between visible marks, the
//                            segments cut to the range and the stage boundaries (BR86.3)
//   layoutGraph(input)     - applyRange(layoutFull(input), whole range), the U4 call
//   lanes  - people by decision count (then name), at most 8 then 'others N' (BR29.1); one
//            'unresolved' lane for every unresolved clone; one grey lane per AI reviewer; a
//            grey 'automatic' lane for Autonomous approvals
//   colors - by the person order of the whole intent before any filter, 0-7, so filtering,
//            collapsing or zooming never changes a person's colour; the 9th person on is grey
//   points - shape per letter (BR29.2); points stay at their time (U11: no POINT_GAP push;
//            close points form clusters instead; a D whose own A is drawn as a point gets
//            its own point under that A, BR86.1 step 0)
//   links  - from every R point to the next point of another lane in the same stage/unit
//            (BR29.3), found once for all points in one backward pass (O(N), U11); drawn
//            between the visible marks holding both ends, never inside one mark (BR86.6)
import {
  AI_PERSON_PREFIX,
  AGENT_PERSON_KEY,
  MAX_PERSON_LANES,
  UNRESOLVED_PERSON_PREFIX,
  type DecisionEvent,
  type StageRun,
} from '../../../shared/contracts/index.ts';
import { toHours, toMs, type Segment } from '../../../shared/time-rules/index.ts';
import { clusterLane, type LaneItem } from './cluster.ts';

export const LABEL_WIDTH = 220;
export const RIGHT_PAD = 24;
export const TOP = 44;
export const LANE_HEIGHT = 48;
/** BR86.1 step 0: how far below its A a paired D point is drawn. */
export const ATTACHED_DY = 20;
const D_SUFFIX = ':D';

export type LaneKind = 'human' | 'unresolved' | 'ai' | 'agent' | 'others';
export type PointShape = 'circle' | 'square' | 'small-circle' | 'diamond' | 'hexagon';
export type Range = readonly [start: number, end: number];

export interface Lane {
  readonly key: string;
  readonly kind: LaneKind;
  /** Person keys drawn on this lane (several for 'unresolved' and 'others'). */
  readonly personKeys: readonly string[];
  /** One event of the lane's person (name, evidence); null for 'others'. */
  readonly sample: DecisionEvent | null;
  readonly colorIndex: number | null;
  readonly decisionCount: number;
  readonly workHours: number;
  readonly waitHours: number;
  readonly y: number;
}

export interface Point {
  readonly event: DecisionEvent;
  readonly lane: number;
  /** UTC ms of the decision. */
  readonly t: number;
  readonly x: number;
  readonly y: number;
  readonly shape: PointShape;
}

/** A drawn mark of one lane: one point, or a cluster of points (BR86.1). */
export interface Mark {
  /** '<lane>:<eventId of the first member>'. */
  readonly id: string;
  readonly kind: 'point' | 'cluster';
  readonly lane: number;
  readonly x: number;
  readonly y: number;
  /** In time order. */
  readonly members: readonly Point[];
  /** Time of the first and the last member. */
  readonly start: number;
  readonly end: number;
  /** BR86.1 step 0: a paired D drawn under its A's point (not counted against the lane cap). */
  readonly attached: boolean;
}

export interface LayoutSegment {
  readonly lane: number;
  readonly x1: number;
  readonly x2: number;
  readonly type: 'work' | 'wait';
}

export interface Link {
  /** The change request and the point it leads to (BR29.3). */
  readonly from: Point;
  readonly to: Point;
  /** Ends at the marks holding them. */
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

/** BR86.3: a stage run start inside the range (one per instant). */
export interface Boundary {
  readonly t: number;
  readonly x: number;
  readonly stage: string;
  readonly unit: string | null;
  /** Horizontal room up to the next boundary (or the drawing's right end). */
  readonly room: number;
}

export interface GraphLayout {
  readonly range: Range;
  readonly lanes: readonly Lane[];
  /** Every point in the range, in time order (the table view lists these). */
  readonly points: readonly Point[];
  /** Lane by lane, left to right (the document order of the drawing). */
  readonly marks: readonly Mark[];
  /** eventId -> the mark holding it (points in the range only). */
  readonly markOf: ReadonlyMap<string, Mark>;
  readonly segments: readonly LayoutSegment[];
  readonly boundaries: readonly Boundary[];
  readonly links: readonly Link[];
  readonly width: number;
  readonly height: number;
}

export interface LayoutInput {
  /** Point events after the stage selection. */
  readonly events: readonly DecisionEvent[];
  /** Every event of the intent (colour order, BR29.4). */
  readonly allEvents: readonly DecisionEvent[];
  readonly segments: readonly Segment[];
  readonly runs: readonly StageRun[];
  readonly width: number;
  readonly now: number;
  readonly expandOthers?: boolean;
}

interface FullPoint {
  readonly event: DecisionEvent;
  readonly lane: number;
  readonly t: number;
  readonly shape: PointShape;
}

interface FullSegment {
  readonly lane: number;
  readonly start: number;
  readonly end: number;
  readonly type: 'work' | 'wait';
}

export interface FullLayout {
  /** The whole time range (runs and events, BR86.2); never changed by a zoom. */
  readonly range: Range;
  readonly lanes: readonly Lane[];
  readonly width: number;
  readonly height: number;
  /** Points in time order. */
  readonly points: readonly FullPoint[];
  /** Per lane: indexes into points, in time order, and their times (binary search). */
  readonly laneIndexes: readonly (readonly number[])[];
  readonly laneTimes: readonly (readonly number[])[];
  /** Per point: index of its link target (R points), or -1. */
  readonly linkTo: readonly number[];
  /** Segments by start, and the largest end up to each position. */
  readonly segments: readonly FullSegment[];
  readonly segmentStarts: readonly number[];
  readonly segmentMaxEnd: readonly number[];
  /** Run starts by time, one per instant, and their times. */
  readonly starts: ReadonlyArray<{ t: number; stage: string; unit: string | null }>;
  readonly startTimes: readonly number[];
}

const SHAPES: Readonly<Record<string, PointShape>> = {
  A: 'circle',
  R: 'square',
  a: 'small-circle',
  D: 'diamond',
  RV: 'hexagon',
};

const isUnresolved = (key: string) => key.startsWith(UNRESOLVED_PERSON_PREFIX);
const isAi = (key: string) => key.startsWith(AI_PERSON_PREFIX);
const isPersonPoint = (e: DecisionEvent) =>
  e.actorKind === 'human' && e.letter !== null && !isUnresolved(e.personKey);
const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

/** People of the whole intent: most decisions first, then name (BR29.1, BR29.4). */
export function personOrder(allEvents: readonly DecisionEvent[]): string[] {
  const counts = new Map<string, { count: number; name: string }>();
  for (const e of allEvents) {
    if (!isPersonPoint(e)) continue;
    const entry = counts.get(e.personKey) ?? { count: 0, name: e.displayName };
    if (e.letter === 'A' || e.letter === 'R' || e.letter === 'a') entry.count += 1;
    counts.set(e.personKey, entry);
  }
  return [...counts.entries()]
    .sort(
      (a, b) =>
        b[1].count - a[1].count || collator.compare(a[1].name, b[1].name) || (a[0] < b[0] ? -1 : 1),
    )
    .map(([key]) => key);
}

/** BR29.4: colour index per person key (0-7; null = grey). */
export function colorIndexes(allEvents: readonly DecisionEvent[]): Map<string, number | null> {
  return new Map(
    personOrder(allEvents).map((key, i) => [key, i < MAX_PERSON_LANES ? i : null] as const),
  );
}

interface LaneDraft {
  key: string;
  kind: LaneKind;
  personKeys: string[];
  sample: DecisionEvent | null;
}

function laneDrafts(input: LayoutInput, order: readonly string[]): LaneDraft[] {
  const present = new Set<string>();
  const samples = new Map<string, DecisionEvent>();
  for (const e of input.events) {
    present.add(e.personKey);
    if (!samples.has(e.personKey)) samples.set(e.personKey, e);
  }
  for (const s of input.segments) present.add(s.personKey);
  const people = order.filter((key) => present.has(key));
  const drafts: LaneDraft[] = [];
  const shown =
    input.expandOthers || people.length <= MAX_PERSON_LANES
      ? people
      : people.slice(0, MAX_PERSON_LANES);
  for (const key of shown)
    drafts.push({ key, kind: 'human', personKeys: [key], sample: samples.get(key) ?? null });
  if (shown.length < people.length) {
    drafts.push({
      key: 'others',
      kind: 'others',
      personKeys: people.slice(shown.length),
      sample: null,
    });
  }
  const unresolved = [...present].filter(isUnresolved);
  if (unresolved.length > 0) {
    drafts.push({
      key: 'unresolved',
      kind: 'unresolved',
      personKeys: unresolved,
      sample: samples.get(unresolved[0]!) ?? null,
    });
  }
  const reviewers = [
    ...new Set(input.events.filter((e) => isAi(e.personKey)).map((e) => e.personKey)),
  ];
  for (const key of reviewers)
    drafts.push({ key, kind: 'ai', personKeys: [key], sample: samples.get(key) ?? null });
  if (present.has(AGENT_PERSON_KEY) && input.events.some((e) => e.personKey === AGENT_PERSON_KEY)) {
    drafts.push({
      key: AGENT_PERSON_KEY,
      kind: 'agent',
      personKeys: [AGENT_PERSON_KEY],
      sample: samples.get(AGENT_PERSON_KEY) ?? null,
    });
  }
  return drafts;
}

function timeRange(input: LayoutInput): Range {
  let t0 = Number.POSITIVE_INFINITY;
  let t1 = Number.NEGATIVE_INFINITY;
  for (const r of input.runs) {
    t0 = Math.min(t0, toMs(r.startedAt));
    t1 = Math.max(t1, r.completedAt === null ? input.now : toMs(r.completedAt));
  }
  for (const e of input.events) {
    const t = toMs(e.occurredAt);
    t0 = Math.min(t0, t);
    t1 = Math.max(t1, t);
  }
  if (!Number.isFinite(t0)) return [input.now - 3_600_000, input.now];
  return t1 > t0 ? [t0, t1] : [t0, t0 + 3_600_000];
}

const yOf = (lane: number) => TOP + lane * LANE_HEIGHT + LANE_HEIGHT / 2;

/** BR29.3 in one backward pass: per stage/unit the nearest later point, and the nearest
 *  later point of another lane than that one. */
function linkTargets(points: readonly FullPoint[]): number[] {
  const linkTo = new Array<number>(points.length).fill(-1);
  const ahead = new Map<string, { first: number; other: number }>();
  for (let i = points.length - 1; i >= 0; i -= 1) {
    const p = points[i]!;
    const key = `${p.event.stage}\n${p.event.unit ?? ''}`;
    const seen = ahead.get(key);
    if (p.event.letter === 'R' && seen) {
      linkTo[i] = points[seen.first]!.lane !== p.lane ? seen.first : seen.other;
    }
    if (!seen) ahead.set(key, { first: i, other: -1 });
    else {
      const other = points[seen.first]!.lane !== p.lane ? seen.first : seen.other;
      ahead.set(key, { first: i, other });
    }
  }
  return linkTo;
}

function laneHours(
  segments: readonly Segment[],
  laneOf: ReadonlyMap<string, number>,
): { list: FullSegment[]; work: Map<number, number>; wait: Map<number, number> } {
  const list: FullSegment[] = [];
  const work = new Map<number, number>();
  const wait = new Map<number, number>();
  for (const s of segments) {
    const lane = laneOf.get(s.personKey);
    if (lane === undefined) continue;
    const start = toMs(s.start);
    const end = toMs(s.end);
    list.push({ lane, start, end, type: s.type });
    const sums = s.type === 'work' ? work : wait;
    sums.set(lane, (sums.get(lane) ?? 0) + toHours(Math.max(0, end - start)));
  }
  list.sort((a, b) => a.start - b.start);
  return { list, work, wait };
}

function runStarts(runs: readonly StageRun[]): FullLayout['starts'] {
  const sorted = runs
    .map((r) => ({ t: toMs(r.startedAt), stage: r.stage, unit: r.unit }))
    .sort((a, b) => a.t - b.t);
  return sorted.filter((s, i) => i === 0 || sorted[i - 1]!.t !== s.t);
}

export function layoutFull(input: LayoutInput): FullLayout {
  const colors = colorIndexes(input.allEvents);
  const drafts = laneDrafts(input, personOrder(input.allEvents));
  const laneOf = new Map<string, number>();
  drafts.forEach((d, i) => d.personKeys.forEach((k) => laneOf.set(k, i)));
  const points: FullPoint[] = input.events
    .filter((e) => e.letter !== null && laneOf.has(e.personKey))
    .map((event) => ({
      event,
      lane: laneOf.get(event.personKey)!,
      t: toMs(event.occurredAt),
      shape: SHAPES[event.letter ?? 'a'] ?? 'small-circle',
    }))
    .sort((a, b) => a.t - b.t);
  const laneIndexes: number[][] = drafts.map(() => []);
  const counts = new Map<number, number>();
  points.forEach((p, i) => {
    laneIndexes[p.lane]!.push(i);
    if (p.event.letter === 'A' || p.event.letter === 'R' || p.event.letter === 'a')
      counts.set(p.lane, (counts.get(p.lane) ?? 0) + 1);
  });
  const hours = laneHours(input.segments, laneOf);
  const starts = runStarts(input.runs);
  const segmentMaxEnd: number[] = [];
  for (const s of hours.list)
    segmentMaxEnd.push(Math.max(s.end, segmentMaxEnd[segmentMaxEnd.length - 1] ?? s.end));
  const lanes: Lane[] = drafts.map((d, i) => ({
    key: d.key,
    kind: d.kind,
    personKeys: d.personKeys,
    sample: d.sample,
    colorIndex: d.kind === 'human' ? (colors.get(d.key) ?? null) : null,
    decisionCount: counts.get(i) ?? 0,
    workHours: hours.work.get(i) ?? 0,
    waitHours: hours.wait.get(i) ?? 0,
    y: yOf(i),
  }));
  return {
    range: timeRange(input),
    lanes,
    width: input.width,
    height: TOP + Math.max(1, lanes.length) * LANE_HEIGHT + 8,
    points,
    laneIndexes,
    laneTimes: laneIndexes.map((list) => list.map((i) => points[i]!.t)),
    linkTo: linkTargets(points),
    segments: hours.list,
    segmentStarts: hours.list.map((s) => s.start),
    segmentMaxEnd,
    starts,
    startTimes: starts.map((s) => s.t),
  };
}

/** First index whose value is >= target (values ascending). */
export function lowerBound(values: readonly number[], target: number): number {
  let lo = 0;
  let hi = values.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (values[mid]! < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** First index whose value is > target (values ascending). */
function upperBound(values: readonly number[], target: number): number {
  let lo = 0;
  let hi = values.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (values[mid]! <= target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

interface Scale {
  readonly a: number;
  readonly b: number;
  readonly span: number;
  /** x of a time inside the drawing (clamped to the range). */
  x(t: number): number;
}

function scaleOf(width: number, range: Range): Scale {
  const [a, b] = range;
  const span = Math.max(1, width - LABEL_WIDTH - RIGHT_PAD);
  const length = Math.max(1, b - a);
  return {
    a,
    b,
    span,
    x: (t) => LABEL_WIDTH + ((Math.min(Math.max(t, a), b) - a) / length) * span,
  };
}

function laneMarks(
  full: FullLayout,
  scale: Scale,
  lane: number,
  pointAt: Map<number, Point>,
): Mark[] {
  const times = full.laneTimes[lane]!;
  const indexes = full.laneIndexes[lane]!;
  const lo = lowerBound(times, scale.a);
  const hi = upperBound(times, scale.b);
  const items: LaneItem<Point>[] = [];
  const indexOf = new Map<string, number>();
  for (let k = lo; k < hi; k += 1) {
    const index = indexes[k]!;
    const p = full.points[index]!;
    const x = scale.x(p.t);
    const point: Point = { event: p.event, lane, t: p.t, x, y: yOf(lane), shape: p.shape };
    pointAt.set(index, point);
    indexOf.set(p.event.eventId, index);
    items.push({ x: x - LABEL_WIDTH, item: point, id: p.event.eventId, ...partnerOf(p.event) });
  }
  return clusterLane(items).map((m) => {
    let members = m.members;
    let y = yOf(lane);
    if (m.attached) {
      // BR86.1 step 0: the paired D is drawn under its A, at the A's x.
      y += ATTACHED_DY;
      const d: Point = { ...m.members[0]!, x: LABEL_WIDTH + m.x, y };
      pointAt.set(indexOf.get(d.event.eventId)!, d);
      members = [d];
    }
    return {
      id: `${lane}:${members[0]!.event.eventId}`,
      kind: m.kind,
      lane,
      x: LABEL_WIDTH + m.x,
      y,
      members,
      start: members[0]!.t,
      end: members[members.length - 1]!.t,
      attached: m.attached,
    };
  });
}

/** BR86.1 step 0: a D point's own approval (its id is '<approval id>:D'). */
function partnerOf(e: DecisionEvent): { partner?: string } {
  return e.letter === 'D' && e.eventId.endsWith(D_SUFFIX)
    ? { partner: e.eventId.slice(0, -D_SUFFIX.length) }
    : {};
}

function rangeSegments(full: FullLayout, scale: Scale): LayoutSegment[] {
  // Segments before `first` all end before the range (their largest end is < a).
  const first = lowerBound(full.segmentMaxEnd, scale.a);
  const last = upperBound(full.segmentStarts, scale.b);
  const out: LayoutSegment[] = [];
  for (let i = first; i < last; i += 1) {
    const s = full.segments[i]!;
    if (s.end < scale.a) continue;
    out.push({ lane: s.lane, x1: scale.x(s.start), x2: scale.x(s.end), type: s.type });
  }
  return out;
}

function rangeBoundaries(full: FullLayout, scale: Scale): Boundary[] {
  const lo = lowerBound(full.startTimes, scale.a);
  const hi = upperBound(full.startTimes, scale.b);
  const right = LABEL_WIDTH + scale.span;
  const out: Boundary[] = [];
  for (let i = lo; i < hi; i += 1) {
    const s = full.starts[i]!;
    out.push({ t: s.t, x: scale.x(s.t), stage: s.stage, unit: s.unit, room: 0 });
  }
  return out.map((b, i) => ({ ...b, room: (out[i + 1]?.x ?? right) - b.x }));
}

function rangeLinks(
  full: FullLayout,
  pointAt: ReadonlyMap<number, Point>,
  markOf: ReadonlyMap<string, Mark>,
): Link[] {
  const links: Link[] = [];
  const indexes = [...pointAt.keys()].sort((x, y) => x - y);
  for (const i of indexes) {
    const target = full.linkTo[i]!;
    if (target < 0) continue;
    const from = pointAt.get(i)!;
    const to = pointAt.get(target);
    if (!to) continue;
    const fromMark = markOf.get(from.event.eventId)!;
    const toMark = markOf.get(to.event.eventId)!;
    if (fromMark === toMark) continue;
    links.push({ from, to, x1: fromMark.x, y1: fromMark.y, x2: toMark.x, y2: toMark.y });
  }
  return links;
}

export function applyRange(full: FullLayout, range: Range): GraphLayout {
  const scale = scaleOf(full.width, range);
  const pointAt = new Map<number, Point>();
  const marks: Mark[] = [];
  for (let lane = 0; lane < full.lanes.length; lane += 1)
    marks.push(...laneMarks(full, scale, lane, pointAt));
  const markOf = new Map<string, Mark>();
  for (const m of marks) for (const p of m.members) markOf.set(p.event.eventId, m);
  const points = [...pointAt.entries()].sort((x, y) => x[0] - y[0]).map(([, p]) => p);
  // U40 (BR404.1): the axis ticks are worked out by axis-ticks.ts from the range and xOfRange
  // (they need the language and the time zone, which this layout does not know).
  return {
    range,
    lanes: full.lanes,
    points,
    marks,
    markOf,
    segments: rangeSegments(full, scale),
    boundaries: rangeBoundaries(full, scale),
    links: rangeLinks(full, pointAt, markOf),
    width: full.width,
    height: full.height,
  };
}

/** U40 (BR404.1): the drawing x of a time in a layout's range (the same scale as the marks). */
export function xOfRange(layout: Pick<GraphLayout, 'range' | 'width'>): (t: number) => number {
  return scaleOf(layout.width, layout.range).x;
}

/** The U4 call: the whole range (BR86.2 default view). */
export function layoutGraph(input: LayoutInput): GraphLayout {
  const full = layoutFull(input);
  return applyRange(full, full.range);
}
