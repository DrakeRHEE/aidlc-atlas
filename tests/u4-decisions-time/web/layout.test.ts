// Graph layout pure function (BR29.1-BR29.4, NFR1.36). Runs in the server project (no DOM).
import { describe, expect, it } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import { colorIndexes, layoutGraph } from '../../../src/web/u4-decisions-time/graph/layout.ts';
import { approval, at, event, rejection } from '../fixtures/time-inputs.ts';

const NOW = Date.parse(at('23:00'));

function person(n: number, count: number, minute = 0): DecisionEvent[] {
  return Array.from({ length: count }, (_, i) =>
    event({
      eventId: `p${n}-${i}`,
      occurredAt: at(`1${n % 10}:${String(minute + i).padStart(2, '0')}`),
      personKey: `p-${n}`,
      personId: `p-${n}`,
      displayName: `Person ${String(n).padStart(2, '0')}`,
    }),
  );
}

const review = (id: string, occurredAt: string, reviewer = 'aidlc-sample-reviewer') =>
  event({
    eventId: id,
    occurredAt,
    kind: 'review',
    letter: 'RV',
    subkind: null,
    actorKind: 'ai-reviewer',
    personKey: `ai:${reviewer}`,
    personId: null,
    personBasis: null,
    displayName: reviewer,
  });

const unresolved = (id: string, clone: string, occurredAt: string) =>
  event({
    eventId: id,
    occurredAt,
    personKey: `unresolved:${clone}`,
    personId: null,
    personBasis: 'unresolved',
    displayName: '미확인',
    cloneId: clone,
  });

const layout = (events: DecisionEvent[], all = events, expandOthers = false) =>
  layoutGraph({
    events,
    allEvents: all,
    segments: [],
    runs: [],
    width: 1000,
    now: NOW,
    expandOthers,
  });

describe('graph layout (BR29)', () => {
  it('orders people by decisions then name, then one unresolved lane, then AI and automatic lanes', () => {
    const events = [
      ...person(1, 1),
      ...person(2, 3),
      ...person(3, 1),
      unresolved('u1', 'clone-a', at('12:00')),
      unresolved('u2', 'clone-b', at('12:05')),
      review('rv', at('12:10')),
      approval('auto', at('12:20'), 'agent'),
    ].map((e) =>
      e.eventId === 'auto'
        ? { ...e, actorKind: 'agent' as const, subkind: 'autonomous' as const }
        : e,
    );
    const result = layout(events);
    expect(result.lanes.map((l) => [l.kind, l.key])).toEqual([
      ['human', 'p-2'],
      ['human', 'p-1'],
      ['human', 'p-3'],
      ['unresolved', 'unresolved'],
      ['ai', 'ai:aidlc-sample-reviewer'],
      ['agent', 'agent'],
    ]);
    expect(result.lanes[3]!.personKeys).toEqual(['unresolved:clone-a', 'unresolved:clone-b']);
  });

  it("keeps 8 person lanes and folds the rest into 'others'; AI, unresolved and the 9th person on are grey", () => {
    const events = Array.from({ length: 10 }, (_, n) => person(n, 10 - n)).flat();
    const folded = layout([
      ...events,
      review('rv', at('19:00')),
      unresolved('u', 'c', at('19:01')),
    ]);
    expect(folded.lanes.filter((l) => l.kind === 'human')).toHaveLength(8);
    const others = folded.lanes.find((l) => l.kind === 'others')!;
    expect(others.personKeys).toEqual(['p-8', 'p-9']);
    expect(folded.lanes.filter((l) => l.kind !== 'human').every((l) => l.colorIndex === null)).toBe(
      true,
    );
    const open = layout(events, events, true);
    expect(open.lanes.filter((l) => l.kind === 'human')).toHaveLength(10);
    expect(open.lanes.slice(8).map((l) => l.colorIndex)).toEqual([null, null]);
  });

  it('keeps colours from the whole intent when the stage filter hides people (BR29.4)', () => {
    const all = [...person(1, 1), ...person(2, 4), ...person(3, 2)];
    const filtered = all.filter((e) => e.personKey !== 'p-2');
    const result = layout(filtered, all);
    expect(result.lanes.map((l) => [l.key, l.colorIndex])).toEqual([
      ['p-3', 1],
      ['p-1', 2],
    ]);
    expect(colorIndexes(all).get('p-2')).toBe(0);
  });

  // U11 (BR86.1): points of the same lane and time are no longer pushed POINT_GAP apart; they
  // stay at their time and form one cluster mark (same three points, same three checks).
  it('keeps points of the same lane and time at their time in one cluster', () => {
    const same = [
      event({ eventId: 'x1', occurredAt: at('10:00') }),
      event({ eventId: 'x2', occurredAt: at('10:00') }),
      event({ eventId: 'x3', occurredAt: at('10:00') }),
    ];
    const xs = layout(same).points.map((p) => p.x);
    expect(new Set(xs).size).toBe(1);
    expect(layout(same).marks.map((m) => [m.kind, m.members.length])).toEqual([['cluster', 3]]);
    expect(new Set(layout(same).points.map((p) => p.y)).size).toBe(1);
  });

  it('links a change request to the next point of another lane in the same stage (BR29.3)', () => {
    const events = [
      rejection('R1', at('10:00')),
      event({ eventId: 'later-same-lane', occurredAt: at('10:05') }),
      event({
        eventId: 'other-stage',
        occurredAt: at('10:06'),
        stage: 'user-stories',
        personKey: 'p-x',
        displayName: 'X',
      }),
      review('RV2', at('10:30')),
      approval('A1', at('11:00')),
    ];
    const result = layout(events);
    expect(result.links.map((l) => [l.from.event.eventId, l.to.event.eventId])).toEqual([
      ['R1', 'RV2'],
    ]);
    expect(result.points.find((p) => p.event.eventId === 'R1')!.shape).toBe('square');
  });
});
