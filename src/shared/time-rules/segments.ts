// BR28.1, BR28.2: participation (work) and approval-wait segments of the graph lanes.
// Per stage run, every segment is clamped to the run's span, work never overlaps the run's
// waits, and the work of one person in one run is merged, so a person's work + wait never
// exceeds the elapsed time of the runs they took part in (NFR6.33).
import type { DecisionEvent, StageRun } from '../contracts/index.ts';
import { spanMs, toMs } from './format.ts';

export interface Segment {
  readonly personKey: string;
  readonly actorKind: DecisionEvent['actorKind'];
  readonly stage: string;
  readonly unit: string | null;
  readonly stageRunId: string;
  /** UTC ISO 8601. */
  readonly start: string;
  readonly end: string;
  readonly type: 'work' | 'wait';
}

export type RunInput = Pick<
  StageRun,
  'stageRunId' | 'stage' | 'unit' | 'startedAt' | 'completedAt' | 'outcome' | 'waitIntervals'
>;
export type EventInput = Pick<
  DecisionEvent,
  | 'eventId'
  | 'stageRunId'
  | 'kind'
  | 'letter'
  | 'subkind'
  | 'actorKind'
  | 'personKey'
  | 'occurredAt'
>;

/** A time span [start, end] in UTC milliseconds (end > start). U10 (C24) exports it. */
export type Interval = [number, number];

/** The run's span [start, end]; open runs end at `now` (BR28.3). */
export function runSpan(run: RunInput, now: number): Interval {
  const start = toMs(run.startedAt);
  const end = run.completedAt === null ? now : toMs(run.completedAt);
  return [start, Math.max(start, end)];
}

/** Sorted, merged intervals. */
export function mergeIntervals(intervals: readonly Interval[]): Interval[] {
  const sorted = intervals.filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  const out: Interval[] = [];
  for (const [a, b] of sorted) {
    const last = out[out.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}

/** The run's waits clamped to its span (open waits end at `now`). */
export function runWaits(run: RunInput, now: number): Array<Interval & { closedBy?: string }> {
  const [s, e] = runSpan(run, now);
  return run.waitIntervals.flatMap((w) => {
    const start = Math.max(s, toMs(w.start));
    const end = Math.min(e, w.end === null ? now : toMs(w.end));
    return end > start
      ? [Object.assign([start, end] as Interval, { closedBy: w.closedBy ?? '' })]
      : [];
  });
}

/** [start, end] minus the merged `holes`. */
function subtract(interval: Interval, holes: readonly Interval[]): Interval[] {
  let pieces: Interval[] = [interval];
  for (const [ha, hb] of holes) {
    pieces = pieces.flatMap(([a, b]) => {
      if (hb <= a || ha >= b) return [[a, b] as Interval];
      const kept: Interval[] = [];
      if (ha > a) kept.push([a, ha]);
      if (hb < b) kept.push([hb, b]);
      return kept;
    });
  }
  return pieces.filter(([a, b]) => b > a);
}

/**
 * A person's own decision: a human A, R or a that is not an autonomous approval (BR28.1). U11
 * (BR87.1) exports it so the intent detail counts and filters people's decisions with the same
 * rule as the server's U4 totals (isHumanDecision there gives the same result).
 */
export const isHumanDecision = (e: Pick<EventInput, 'actorKind' | 'subkind' | 'letter'>): boolean =>
  e.actorKind === 'human' &&
  e.subkind !== 'autonomous' &&
  (e.letter === 'A' || e.letter === 'R' || e.letter === 'a');

const iso = (ms: number): string => new Date(ms).toISOString();

interface RunEvents {
  readonly questions: number[];
  readonly decisions: EventInput[];
}

function eventsByRun(events: readonly EventInput[]): Map<string, RunEvents> {
  const byRun = new Map<string, RunEvents>();
  for (const e of events) {
    if (e.stageRunId === null) continue;
    let entry = byRun.get(e.stageRunId);
    if (!entry) {
      entry = { questions: [], decisions: [] };
      byRun.set(e.stageRunId, entry);
    }
    if (e.kind === 'question') entry.questions.push(toMs(e.occurredAt));
    else if (isHumanDecision(e)) entry.decisions.push(e);
  }
  for (const entry of byRun.values()) {
    entry.questions.sort((a, b) => a - b);
    entry.decisions.sort((a, b) => toMs(a.occurredAt) - toMs(b.occurredAt));
  }
  return byRun;
}

/** Latest value in a sorted list that is <= limit, or null. */
function latestAtOrBefore(sorted: readonly number[], limit: number): number | null {
  let found: number | null = null;
  for (const value of sorted) {
    if (value > limit) break;
    found = value;
  }
  return found;
}

function workOfRun(run: RunInput, entry: RunEvents, now: number): Segment[] {
  const [s, e] = runSpan(run, now);
  const holes = mergeIntervals(runWaits(run, now));
  const byPerson = new Map<string, { actorKind: EventInput['actorKind']; spans: Interval[] }>();
  const lastOfPerson = new Map<string, number>();
  for (const decision of entry.decisions) {
    const end = Math.min(e, toMs(decision.occurredAt));
    const question = latestAtOrBefore(entry.questions, end);
    const previous = lastOfPerson.get(decision.personKey);
    const start = Math.max(s, question ?? previous ?? s);
    lastOfPerson.set(decision.personKey, toMs(decision.occurredAt));
    if (end <= start) continue;
    let person = byPerson.get(decision.personKey);
    if (!person) {
      person = { actorKind: decision.actorKind, spans: [] };
      byPerson.set(decision.personKey, person);
    }
    person.spans.push(...subtract([start, end], holes));
  }
  const out: Segment[] = [];
  for (const [personKey, person] of byPerson) {
    for (const [a, b] of mergeIntervals(person.spans)) {
      out.push({
        personKey,
        actorKind: person.actorKind,
        stage: run.stage,
        unit: run.unit,
        stageRunId: run.stageRunId,
        start: iso(a),
        end: iso(b),
        type: 'work',
      });
    }
  }
  return out;
}

function waitsOfRun(
  run: RunInput,
  closers: ReadonlyMap<string, EventInput>,
  now: number,
): Segment[] {
  const out: Segment[] = [];
  for (const wait of mergeWaitsKeepingCloser(runWaits(run, now))) {
    // BR28.2: an open wait has no lane (the screen shows "awaiting" only).
    const closer = wait.closedBy ? closers.get(wait.closedBy) : undefined;
    if (!closer || closer.actorKind !== 'human') continue;
    out.push({
      personKey: closer.personKey,
      actorKind: closer.actorKind,
      stage: run.stage,
      unit: run.unit,
      stageRunId: run.stageRunId,
      start: iso(wait[0]),
      end: iso(wait[1]),
      type: 'wait',
    });
  }
  return out;
}

/** Waits never overlap each other: an overlapping later wait is cut to start after the earlier. */
export function mergeWaitsKeepingCloser(
  waits: ReadonlyArray<Interval & { closedBy?: string }>,
): Array<Interval & { closedBy?: string }> {
  const sorted = [...waits].sort((a, b) => a[0] - b[0]);
  const out: Array<Interval & { closedBy?: string }> = [];
  let reached = Number.NEGATIVE_INFINITY;
  for (const w of sorted) {
    const start = Math.max(w[0], reached);
    if (w[1] <= start) continue;
    out.push(Object.assign([start, w[1]] as Interval, { closedBy: w.closedBy ?? '' }));
    reached = w[1];
  }
  return out;
}

/**
 * C12 participationSegments(runs, events, now): work segments (question received or run
 * start -> answer, BR28.1) and wait segments (approval wait -> decision, BR28.2). `now` is the
 * caller's clock in milliseconds; the module never reads one (NFR6.33).
 */
export function participationSegments(
  runs: readonly RunInput[],
  events: readonly EventInput[],
  now: number,
): Segment[] {
  const byRun = eventsByRun(events);
  const closers = new Map(events.map((e) => [e.eventId, e]));
  const out: Segment[] = [];
  for (const run of runs) {
    if (run.outcome === 'skipped') continue;
    const entry = byRun.get(run.stageRunId);
    if (entry) out.push(...workOfRun(run, entry, now));
    out.push(...waitsOfRun(run, closers, now));
  }
  return out;
}

/** U8 (BR68.4, BR64.1): one approval wait of a run, after the runWaits clamp and merge. */
export interface WaitEntry {
  /** UTC milliseconds. */
  readonly start: number;
  /** UTC milliseconds; an open wait ends at `now`. */
  readonly end: number;
  /** The recorded wait has no end (still waiting). */
  readonly open: boolean;
  /** eventId of the closing decision as recorded; null when none was recorded. */
  readonly closedBy: string | null;
}

/**
 * U8 (BR68.4): the run's waits clamped to its span and merged like runWaits (an overlapping
 * later wait is cut to start after the earlier, keeping its closer), with the recorded open
 * state and closedBy kept - runWaits turns an open end into `now` and a missing closedBy into
 * '', so the bottleneck analysis could not tell them apart.
 */
export function waitEntries(run: RunInput, now: number): WaitEntry[] {
  const [s, e] = runSpan(run, now);
  const clamped = run.waitIntervals.flatMap((w) => {
    const start = Math.max(s, toMs(w.start));
    const end = Math.min(e, w.end === null ? now : toMs(w.end));
    return end > start ? [{ start, end, open: w.end === null, closedBy: w.closedBy }] : [];
  });
  clamped.sort((a, b) => a.start - b.start);
  const out: WaitEntry[] = [];
  let reached = Number.NEGATIVE_INFINITY;
  for (const w of clamped) {
    const start = Math.max(w.start, reached);
    if (w.end <= start) continue;
    out.push({ start, end: w.end, open: w.open, closedBy: w.closedBy ?? null });
    reached = w.end;
  }
  return out;
}

/** Index of the latest value in a sorted list that is <= limit, or -1 (binary search). */
function latestIndexAtOrBefore(sorted: readonly number[], limit: number): number {
  let lo = 0;
  let hi = sorted.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if ((sorted[mid] as number) <= limit) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/**
 * U10 (BR81.1 (b)): question -> answer waits of one run. Each human answer (letter a) closes
 * the latest question received in the run at or before it; an answer with no question before
 * it makes no wait, and a question already closed by an earlier answer is not closed again.
 * Clamped to the run's span [start, end].
 */
function questionWaits(entry: RunEvents, start: number, end: number): Interval[] {
  const closed = new Set<number>();
  const out: Interval[] = [];
  for (const decision of entry.decisions) {
    if (decision.letter !== 'a') continue;
    const answeredAt = toMs(decision.occurredAt);
    const index = latestIndexAtOrBefore(entry.questions, answeredAt);
    if (index < 0 || closed.has(index)) continue;
    closed.add(index);
    const a = Math.max(start, entry.questions[index] as number);
    const b = Math.min(end, answeredAt);
    if (b > a) out.push([a, b]);
  }
  return out;
}

/**
 * U10 C24 humanWaitIntervals(runs, events, now) (BR81.1, FR2.1): the time people were waited
 * on - every approval wait of runWaits (closed by a person or automatically; an open wait
 * ends at `now`) united with the question -> answer waits, merged so an overlap counts once.
 * Skipped runs count nothing. Sorted by start; empty input gives [].
 */
export function humanWaitIntervals(
  runs: readonly RunInput[],
  events: readonly EventInput[],
  now: number,
): Interval[] {
  const byRun = eventsByRun(events);
  const all: Interval[] = [];
  for (const run of runs) {
    if (run.outcome === 'skipped') continue;
    for (const w of runWaits(run, now)) all.push([w[0], w[1]]);
    const entry = byRun.get(run.stageRunId);
    if (!entry) continue;
    const [s, e] = runSpan(run, now);
    all.push(...questionWaits(entry, s, e));
  }
  return mergeIntervals(all);
}

/** Total length of one run's waits in milliseconds (open waits up to `now`). */
export function waitMsOf(run: RunInput, now: number): number {
  return mergeWaitsKeepingCloser(runWaits(run, now)).reduce(
    (total, [a, b]) => total + spanMs(a, b),
    0,
  );
}
