// BR29 graph layout as a pure function (performance-design.md NFR1.36: one O(points) pass).
//   lanes  - people by decision count (then name), at most 8 then 'others N' (BR29.1); one
//            'unresolved' lane for every unresolved clone; one grey lane per AI reviewer; a
//            grey 'automatic' lane for Autonomous approvals
//   colors - by the person order of the whole intent before any filter, 0-7, so filtering or
//            collapsing never changes a person's colour; the 9th person on is grey (BR29.4)
//   points - shape per letter (BR29.2); same-lane points closer than POINT_GAP move right
//   links  - from every R point to the next point of another lane in the same stage/unit
//            (BR29.3)
import {
  AI_PERSON_PREFIX,
  AGENT_PERSON_KEY,
  MAX_PERSON_LANES,
  UNRESOLVED_PERSON_PREFIX,
  type DecisionEvent,
  type StageRun,
} from '../../../shared/contracts/index.ts';
import { toHours, toMs, type Segment } from '../../../shared/time-rules/index.ts';

export const LABEL_WIDTH = 220;
export const RIGHT_PAD = 24;
export const TOP = 44;
export const LANE_HEIGHT = 48;
export const POINT_GAP = 16;

export type LaneKind = 'human' | 'unresolved' | 'ai' | 'agent' | 'others';
export type PointShape = 'circle' | 'square' | 'small-circle' | 'diamond' | 'hexagon';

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
  readonly x: number;
  readonly y: number;
  readonly shape: PointShape;
}

export interface LayoutSegment {
  readonly lane: number;
  readonly x1: number;
  readonly x2: number;
  readonly type: 'work' | 'wait';
}

export interface Band {
  readonly stage: string;
  readonly unit: string | null;
  readonly x1: number;
  readonly x2: number;
}

export interface GraphLayout {
  readonly lanes: readonly Lane[];
  readonly points: readonly Point[];
  readonly segments: readonly LayoutSegment[];
  readonly bands: readonly Band[];
  readonly links: ReadonlyArray<{ readonly from: Point; readonly to: Point }>;
  readonly ticks: ReadonlyArray<{ readonly x: number; readonly iso: string }>;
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

function timeRange(input: LayoutInput): [number, number] {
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

export function layoutGraph(input: LayoutInput): GraphLayout {
  const order = personOrder(input.allEvents);
  const colors = colorIndexes(input.allEvents);
  const drafts = laneDrafts(input, order);
  const laneOf = new Map<string, number>();
  drafts.forEach((d, i) => d.personKeys.forEach((k) => laneOf.set(k, i)));
  const [t0, t1] = timeRange(input);
  const span = Math.max(1, input.width - LABEL_WIDTH - RIGHT_PAD);
  const xOf = (iso: string | number) => {
    const t = typeof iso === 'number' ? iso : toMs(iso);
    return LABEL_WIDTH + ((Math.min(Math.max(t, t0), t1) - t0) / (t1 - t0)) * span;
  };
  const yOf = (lane: number) => TOP + lane * LANE_HEIGHT + LANE_HEIGHT / 2;

  const segments: LayoutSegment[] = [];
  const work = new Map<number, number>();
  const wait = new Map<number, number>();
  for (const s of input.segments) {
    const lane = laneOf.get(s.personKey);
    if (lane === undefined) continue;
    segments.push({ lane, x1: xOf(s.start), x2: xOf(s.end), type: s.type });
    const hours = toHours(Math.max(0, toMs(s.end) - toMs(s.start)));
    const sums = s.type === 'work' ? work : wait;
    sums.set(lane, (sums.get(lane) ?? 0) + hours);
  }

  const lastX = new Map<number, number>();
  const points: Point[] = [];
  const sorted = [...input.events]
    .filter((e) => e.letter !== null && laneOf.has(e.personKey))
    .sort((a, b) => (a.occurredAt < b.occurredAt ? -1 : a.occurredAt > b.occurredAt ? 1 : 0));
  for (const event of sorted) {
    const lane = laneOf.get(event.personKey)!;
    let x = xOf(event.occurredAt);
    const previous = lastX.get(lane);
    if (previous !== undefined && x - previous < POINT_GAP) x = previous + POINT_GAP;
    lastX.set(lane, x);
    points.push({
      event,
      lane,
      x,
      y: yOf(lane),
      shape: SHAPES[event.letter ?? 'a'] ?? 'small-circle',
    });
  }

  const links: Array<{ from: Point; to: Point }> = [];
  points.forEach((p, i) => {
    if (p.event.letter !== 'R') return;
    const next = points
      .slice(i + 1)
      .find(
        (q) =>
          q.lane !== p.lane && q.event.stage === p.event.stage && q.event.unit === p.event.unit,
      );
    if (next) links.push({ from: p, to: next });
  });

  const counts = new Map<number, number>();
  for (const p of points) {
    if (p.event.letter === 'A' || p.event.letter === 'R' || p.event.letter === 'a') {
      counts.set(p.lane, (counts.get(p.lane) ?? 0) + 1);
    }
  }
  const lanes: Lane[] = drafts.map((d, i) => ({
    key: d.key,
    kind: d.kind,
    personKeys: d.personKeys,
    sample: d.sample,
    colorIndex: d.kind === 'human' ? (colors.get(d.key) ?? null) : null,
    decisionCount: counts.get(i) ?? 0,
    workHours: work.get(i) ?? 0,
    waitHours: wait.get(i) ?? 0,
    y: yOf(i),
  }));
  const bands: Band[] = input.runs.map((r) => ({
    stage: r.stage,
    unit: r.unit,
    x1: xOf(r.startedAt),
    x2: xOf(r.completedAt ?? input.now),
  }));
  const maxX = points.reduce((m, p) => Math.max(m, p.x), 0);
  const width = Math.max(input.width, maxX + RIGHT_PAD);
  const ticks = Array.from({ length: 5 }, (_, i) => {
    const t = t0 + ((t1 - t0) * i) / 4;
    return { x: xOf(t), iso: new Date(t).toISOString() };
  });
  return {
    lanes,
    points,
    segments,
    bands,
    links,
    ticks,
    width,
    height: TOP + Math.max(1, lanes.length) * LANE_HEIGHT + 8,
  };
}
