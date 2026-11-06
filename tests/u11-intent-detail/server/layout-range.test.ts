// U11 graph layout with a range (BR86.1-BR86.3, BR86.6; performance-design.md section 6): no
// point outside the range, lanes and colours independent of the range, links only between two
// visible marks, segments cut to the range, stage boundaries one per instant, and the U4 call
// layoutGraph(input) = applyRange(layoutFull(input), whole range) with every point, letter and
// shape as before. Pure functions, no DOM.
import { describe, expect, it } from 'vitest';
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import type { Segment } from '../../../src/shared/time-rules/index.ts';
import {
  applyRange,
  LABEL_WIDTH,
  layoutFull,
  layoutGraph,
  RIGHT_PAD,
  type LayoutInput,
} from '../../../src/web/u4-decisions-time/graph/layout.ts';
import {
  approval,
  at,
  event,
  rejection,
  run,
} from '../../u4-decisions-time/fixtures/time-inputs.ts';

const ms = (hhmm: string) => Date.parse(at(hhmm));
const NOW = ms('23:00');
const DRAW = 1000 - LABEL_WIDTH - RIGHT_PAD;

const person = (key: string, name: string) => ({
  personKey: key,
  personId: key,
  displayName: name,
});

function input(events: DecisionEvent[], extra: Partial<LayoutInput> = {}): LayoutInput {
  return { events, allEvents: events, segments: [], runs: [], width: 1000, now: NOW, ...extra };
}

const events: DecisionEvent[] = [
  event({ eventId: 'k1', occurredAt: at('08:00'), ...person('p-kim', 'Kim') }),
  rejection('R1', at('09:00')),
  event({ eventId: 'p1', occurredAt: at('09:10'), ...person('p-park', 'Park') }),
  event({ eventId: 'k2', occurredAt: at('12:00'), ...person('p-kim', 'Kim') }),
  approval('A1', at('16:00'), 'p-park'),
  event({ eventId: 'k3', occurredAt: at('18:00'), ...person('p-kim', 'Kim') }),
];

describe('applyRange (BR86.2)', () => {
  it('draws no point outside the range and measures x in the range', () => {
    const full = layoutFull(input(events));
    const layout = applyRange(full, [ms('09:00'), ms('13:00')]);
    expect(layout.points.map((p) => p.event.eventId)).toEqual(['R1', 'p1', 'k2']);
    expect(layout.marks.flatMap((m) => m.members).every((p) => p.t >= ms('09:00'))).toBe(true);
    expect(layout.points[0]!.x).toBe(LABEL_WIDTH);
    expect(layout.points[2]!.x).toBe(LABEL_WIDTH + DRAW * 0.75);
  });

  it('keeps lanes, their order and colours whatever the range', () => {
    const full = layoutFull(input(events));
    const whole = applyRange(full, full.range);
    const part = applyRange(full, [ms('15:00'), ms('17:00')]);
    expect(part.lanes).toBe(whole.lanes);
    expect(part.lanes.map((l) => [l.key, l.colorIndex])).toEqual([
      ['p-kim', 0],
      ['p-park', 1],
    ]);
    expect(part.marks.map((m) => m.lane)).toEqual([1]);
  });

  it('links a change request only between two visible marks, never inside one or out of range', () => {
    const full = layoutFull(input(events));
    const whole = applyRange(full, full.range);
    expect(whole.links.map((l) => [l.from.event.eventId, l.to.event.eventId])).toEqual([
      ['R1', 'p1'],
    ]);
    const link = whole.links[0]!;
    expect([link.x1, link.x2]).toEqual([whole.markOf.get('R1')!.x, whole.markOf.get('p1')!.x]);
    // p1 is outside: no link.
    expect(applyRange(full, [ms('08:00'), ms('09:05')]).links).toEqual([]);
    // Both ends in one mark of their lanes? Different lanes never share a mark; a range so
    // wide that R1 and p1 sit 0.4 units apart still links the two marks.
    const wide = layoutFull(
      input(events, {
        runs: [
          run({
            stageRunId: 'r',
            startedAt: at('00:00'),
            completedAt: at('23:00'),
            outcome: 'approved',
          }),
        ],
      }),
    );
    expect(applyRange(wide, wide.range).links).toHaveLength(1);
  });

  it('cuts work and wait segments to the range and leaves out those outside', () => {
    const segments: Segment[] = [
      {
        personKey: 'p-kim',
        actorKind: 'human',
        stage: 'intent-capture',
        unit: null,
        stageRunId: 'r1',
        start: at('08:30'),
        end: at('11:00'),
        type: 'work',
      },
      {
        personKey: 'p-kim',
        actorKind: 'human',
        stage: 'intent-capture',
        unit: null,
        stageRunId: 'r1',
        start: at('14:00'),
        end: at('15:00'),
        type: 'wait',
      },
      {
        personKey: 'p-park',
        actorKind: 'human',
        stage: 'intent-capture',
        unit: null,
        stageRunId: 'r1',
        start: at('15:30'),
        end: at('16:00'),
        type: 'wait',
      },
    ];
    const full = layoutFull(input(events, { segments }));
    const layout = applyRange(full, [ms('10:00'), ms('14:00')]);
    expect(layout.segments).toEqual([
      { lane: 0, x1: LABEL_WIDTH, x2: LABEL_WIDTH + DRAW * 0.25, type: 'work' },
      { lane: 0, x1: LABEL_WIDTH + DRAW, x2: LABEL_WIDTH + DRAW, type: 'wait' },
    ]);
    // The lane sums still count the whole intent.
    expect(layout.lanes[0]!.workHours).toBe(2.5);
  });

  it('draws one stage boundary per run start inside the range with the room to the next', () => {
    const runs: StageRun[] = [
      run({
        stageRunId: 'a',
        stage: 'intent-capture',
        startedAt: at('08:00'),
        completedAt: at('10:00'),
      }),
      run({
        stageRunId: 'b',
        stage: 'scope-definition',
        startedAt: at('10:00'),
        completedAt: at('12:00'),
      }),
      run({ stageRunId: 'c', stage: 'code-generation', unit: 'u1', startedAt: at('10:00') }),
      run({
        stageRunId: 'd',
        stage: 'user-stories',
        startedAt: at('16:00'),
        completedAt: at('18:00'),
      }),
    ];
    const full = layoutFull(input(events, { runs }));
    const layout = applyRange(full, [ms('09:00'), ms('17:00')]);
    expect(layout.boundaries.map((b) => [b.stage, b.x])).toEqual([
      ['scope-definition', LABEL_WIDTH + DRAW / 8],
      ['user-stories', LABEL_WIDTH + (DRAW * 7) / 8],
    ]);
    expect(layout.boundaries.map((b) => b.room)).toEqual([(DRAW * 6) / 8, DRAW / 8]);
  });

  it('keeps layoutGraph(input) for the whole range: every point with its letter and shape', () => {
    const graph = layoutGraph(input(events));
    const full = layoutFull(input(events));
    expect(graph).toEqual(applyRange(full, full.range));
    expect(graph.points).toHaveLength(events.length);
    expect(graph.points.map((p) => [p.event.letter, p.shape])).toEqual([
      ['a', 'small-circle'],
      ['R', 'square'],
      ['a', 'small-circle'],
      ['a', 'small-circle'],
      ['A', 'circle'],
      ['a', 'small-circle'],
    ]);
  });
});
