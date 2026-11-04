// Typed stage-run and event inputs for the time-rule tests (C12 shapes from the contracts).
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';

const DAY = '2026-05-06';
/** '07:40' -> an ISO instant on the test day (UTC). */
export const at = (hhmm: string, day = DAY): string => `${day}T${hhmm}:00.000Z`;

export function run(overrides: Partial<StageRun> & { stageRunId: string }): StageRun {
  return {
    intentKey: 'k',
    stage: 'intent-capture',
    unit: null,
    phase: 'ideation',
    startedAt: at('07:00'),
    awaitingApprovalAt: null,
    waitIntervals: [],
    completedAt: null,
    outcome: 'in-progress',
    outputs: [],
    codeChanges: null,
    ...overrides,
  };
}

export function event(
  overrides: Partial<DecisionEvent> & Pick<DecisionEvent, 'eventId' | 'occurredAt'>,
): DecisionEvent {
  return {
    intentKey: 'k',
    stage: 'intent-capture',
    unit: null,
    stageRunId: 'r1',
    kind: 'answer',
    subkind: 'question-reply',
    letter: 'a',
    actorKind: 'human',
    cloneId: 'clone-1',
    personKey: 'p-kim',
    personId: 'p-kim',
    personBasis: 'mapping',
    displayName: 'Kim Minji',
    isBot: false,
    reviewer: null,
    questionText: null,
    options: [],
    answerText: null,
    feedback: null,
    verdict: null,
    iteration: null,
    findingDispositions: [],
    dispositionsRaw: null,
    mergedReplyIds: [],
    relatedOutputs: [],
    ...overrides,
  };
}

export const question = (eventId: string, occurredAt: string, stageRunId = 'r1') =>
  event({
    eventId,
    occurredAt,
    stageRunId,
    kind: 'question',
    subkind: null,
    letter: null,
    actorKind: 'agent',
    personKey: 'agent',
    personId: null,
    personBasis: null,
    displayName: 'agent',
  });

export const approval = (
  eventId: string,
  occurredAt: string,
  personKey = 'p-kim',
  stageRunId = 'r1',
) =>
  event({
    eventId,
    occurredAt,
    stageRunId,
    kind: 'approved',
    subkind: 'gate',
    letter: 'A',
    personKey,
  });

export const rejection = (
  eventId: string,
  occurredAt: string,
  personKey = 'p-kim',
  stageRunId = 'r1',
) =>
  event({
    eventId,
    occurredAt,
    stageRunId,
    kind: 'changes-requested',
    subkind: 'gate',
    letter: 'R',
    personKey,
  });
