// U11 (BR87.1, NFR11.11): the intent detail judges "a person's decision" with the shared time
// rules' isHumanDecision, and it gives the same answer as the server U4 isHumanDecision (the
// totals of the dashboard) on one fixed event vector.
import { describe, expect, it } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import { isHumanDecision as sharedRule } from '../../../src/shared/time-rules/index.ts';
import { isHumanDecision as serverRule } from '../../../src/server/u4-decisions-time/index.ts';
import { approval, at, event, rejection } from '../../u4-decisions-time/fixtures/time-inputs.ts';

const human = [
  approval('A1', at('10:00')),
  rejection('R1', at('10:05')),
  event({ eventId: 'a1', occurredAt: at('10:10') }),
  // An unresolved person is still a person (letter a, actor human).
  event({
    eventId: 'a2',
    occurredAt: at('10:12'),
    personKey: 'unresolved:c1',
    personId: null,
    personBasis: 'unresolved',
    displayName: '미확인',
  }),
];
const notHuman: DecisionEvent[] = [
  { ...approval('auto', at('10:20')), subkind: 'autonomous' },
  { ...approval('agent', at('10:21'), 'agent'), actorKind: 'agent', subkind: 'autonomous' },
  event({
    eventId: 'rv',
    occurredAt: at('10:30'),
    kind: 'review',
    letter: 'RV',
    subkind: null,
    actorKind: 'ai-reviewer',
    personKey: 'ai:reviewer',
    personId: null,
    personBasis: null,
    displayName: 'reviewer',
  }),
  event({
    eventId: 'A1:D',
    occurredAt: at('10:00'),
    kind: 'finding-disposition',
    letter: 'D',
    subkind: null,
  }),
  event({
    eventId: 'q',
    occurredAt: at('09:00'),
    kind: 'question',
    letter: null,
    subkind: null,
    actorKind: 'agent',
    personKey: 'agent',
  }),
  event({ eventId: 'rec', occurredAt: at('10:40'), kind: 'answer-record', letter: null }),
];

describe('isHumanDecision in the shared time rules (BR87.1)', () => {
  it("counts a person's A, R and a, unresolved people included", () => {
    expect(human.map((e) => sharedRule(e))).toEqual([true, true, true, true]);
  });

  it('does not count autonomous approvals, by a person or by the agent', () => {
    expect(notHuman.slice(0, 2).map((e) => sharedRule(e))).toEqual([false, false]);
  });

  it('does not count AI reviews, finding dispositions, questions or answer records', () => {
    expect(notHuman.slice(2).map((e) => sharedRule(e))).toEqual([false, false, false, false]);
  });

  it('gives the same result as the server U4 rule on the whole vector', () => {
    const all = [...human, ...notHuman];
    expect(all.map((e) => sharedRule(e))).toEqual(all.map((e) => serverRule(e)));
    expect(all.filter((e) => sharedRule(e))).toHaveLength(4);
  });
});
