// U27 feed run grouping (BR251.1-BR251.3, BR251.5, NFR1.271, NFR6.271): pure functions over the
// feed's events in time order. The default exclusions (questions and awaiting-approval marks)
// come first; then consecutive events with the same (kind, stage, unit, personKey) form one
// group of two or more - before any kind, person, scope or stage filter, so a filter never
// merges events that were apart. Approvals, change requests and finding dispositions are never
// grouped (BR251.2). A filter shows or hides a whole group: it is shown when at least one member
// passes (BR251.3). One pass over the events; nothing here throws on empty or null-keyed input.
import type { DecisionEvent, DecisionKind } from '../../../shared/contracts/index.ts';

/** Kinds the feed leaves out before anything else (BR30.2). */
const EXCLUDED: ReadonlySet<DecisionKind> = new Set(['question', 'awaiting-approval']);
/** BR251.2: A, R and D always stay single lines. */
const NEVER_GROUPED: ReadonlySet<DecisionKind> = new Set([
  'approved',
  'changes-requested',
  'finding-disposition',
]);

/** One shown feed line: a single event, or a run of two or more alike events. */
export type FeedLine =
  | { readonly type: 'single'; readonly key: string; readonly event: DecisionEvent }
  | {
      readonly type: 'group';
      /** The first member's eventId (BR251.4 - the key of the open state). */
      readonly key: string;
      readonly events: readonly DecisionEvent[];
    };

type GroupKeyed = Pick<DecisionEvent, 'kind' | 'stage' | 'unit' | 'personKey'>;

/** BR251.1: the same kind, stage, unit and person. */
export function sameRun(a: GroupKeyed, b: GroupKeyed): boolean {
  return (
    a.kind === b.kind && a.stage === b.stage && a.unit === b.unit && a.personKey === b.personKey
  );
}

export const isGroupable = (kind: DecisionKind): boolean =>
  !EXCLUDED.has(kind) && !NEVER_GROUPED.has(kind);

function toLine(run: readonly DecisionEvent[]): FeedLine {
  const first = run[0]!;
  return run.length === 1
    ? { type: 'single', key: first.eventId, event: first }
    : { type: 'group', key: first.eventId, events: run };
}

/** The feed lines of the events in time order (default exclusions applied here). */
export function buildFeedLines(events: readonly DecisionEvent[] | null | undefined): FeedLine[] {
  const lines: FeedLine[] = [];
  let run: DecisionEvent[] = [];
  for (const e of events ?? []) {
    if (EXCLUDED.has(e.kind)) continue;
    const last = run[run.length - 1];
    if (last && isGroupable(e.kind) && sameRun(last, e)) {
      run.push(e);
      continue;
    }
    if (run.length > 0) lines.push(toLine(run));
    run = [e];
  }
  if (run.length > 0) lines.push(toLine(run));
  return lines;
}

/** The events a line holds, in time order. */
export const lineEvents = (line: FeedLine): readonly DecisionEvent[] =>
  line.type === 'single' ? [line.event] : line.events;

/** BR251.3: a line is shown when at least one of its events passes the active filters. */
export const lineShown = (line: FeedLine, passes: (e: DecisionEvent) => boolean): boolean =>
  lineEvents(line).some(passes);

/** BR251.5: the position of the shown line that holds the event (-1: none). */
export function lineIndexOf(lines: readonly FeedLine[], eventId: string | null): number {
  if (eventId === null) return -1;
  return lines.findIndex((line) => lineEvents(line).some((e) => e.eventId === eventId));
}
