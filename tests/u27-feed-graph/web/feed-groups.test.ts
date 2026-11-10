// U27 feed run grouping (BR251.1-BR251.3, BR251.5, NFR6.271; AC8.2.1, AC8.2.2): the group key
// (kind, stage, unit, personKey) - each of the four breaks a run -, A, R and D never grouped,
// a run of one stays a single line, a hidden event between two runs of the same name keeps
// them apart (review R-03), the default exclusions, the filter judgement on a whole group
// (at least one member), the line position of an event, and empty / null-keyed inputs.
// Made-up events from the U4 typed builders.
import { describe, expect, it } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import {
  buildFeedLines,
  isGroupable,
  lineEvents,
  lineIndexOf,
  lineShown,
  sameRun,
  type FeedLine,
} from '../../../src/web/u4-decisions-time/feed/feed-groups.ts';
import {
  approval,
  at,
  event,
  question,
  rejection,
} from '../../u4-decisions-time/fixtures/time-inputs.ts';

const answer = (eventId: string, hhmm: string, extra: Partial<DecisionEvent> = {}) =>
  event({ eventId, occurredAt: at(hhmm), ...extra });
const review = (eventId: string, hhmm: string, extra: Partial<DecisionEvent> = {}) =>
  event({
    eventId,
    occurredAt: at(hhmm),
    kind: 'review',
    letter: 'RV',
    subkind: null,
    actorKind: 'ai-reviewer',
    personKey: 'ai:reviewer',
    personId: null,
    personBasis: null,
    displayName: 'reviewer',
    ...extra,
  });

/** "G:a1,a2" for a group, "S:x" for a single line. */
const shape = (lines: readonly FeedLine[]) =>
  lines.map((l) =>
    l.type === 'group' ? `G:${l.events.map((e) => e.eventId).join(',')}` : `S:${l.key}`,
  );

describe('feed run grouping (BR251.1)', () => {
  it('groups two or more consecutive answers of one person in one stage, keyed by the first eventId', () => {
    const lines = buildFeedLines([
      answer('a1', '10:00'),
      answer('a2', '10:05'),
      answer('a3', '10:09'),
    ]);
    expect(shape(lines)).toEqual(['G:a1,a2,a3']);
    expect(lines[0]!.key).toBe('a1');
  });

  it('breaks the run when the kind changes', () => {
    const lines = buildFeedLines([
      answer('a1', '10:00'),
      answer('a2', '10:01'),
      review('rv1', '10:02', { personKey: 'p-kim' }),
      review('rv2', '10:03', { personKey: 'p-kim' }),
    ]);
    expect(shape(lines)).toEqual(['G:a1,a2', 'G:rv1,rv2']);
  });

  it('breaks the run when the stage changes', () => {
    const lines = buildFeedLines([
      answer('a1', '10:00'),
      answer('a2', '10:01', { stage: 'user-stories' }),
      answer('a3', '10:02', { stage: 'user-stories' }),
    ]);
    expect(shape(lines)).toEqual(['S:a1', 'G:a2,a3']);
  });

  it('breaks the run when the unit changes', () => {
    const lines = buildFeedLines([
      answer('a1', '10:00', { unit: 'u1-core' }),
      answer('a2', '10:01', { unit: 'u1-core' }),
      answer('a3', '10:02', { unit: 'u2-web' }),
    ]);
    expect(shape(lines)).toEqual(['G:a1,a2', 'S:a3']);
  });

  it('breaks the run when the person changes (FD review R-01)', () => {
    const park = { personKey: 'p-park', personId: 'p-park', displayName: 'Park Seoyeon' };
    const lines = buildFeedLines([
      answer('a1', '10:00'),
      answer('p1', '10:01', park),
      answer('p2', '10:02', park),
      answer('a2', '10:03'),
    ]);
    expect(shape(lines)).toEqual(['S:a1', 'G:p1,p2', 'S:a2']);
  });

  it('keeps a run of one as a single line', () => {
    expect(shape(buildFeedLines([answer('a1', '10:00')]))).toEqual(['S:a1']);
  });

  it('keeps two runs of the same name apart when another event sits between them (review R-03)', () => {
    const lines = buildFeedLines([
      answer('a1', '10:00'),
      answer('a2', '10:01'),
      review('rv', '10:02'),
      answer('a3', '10:03'),
      answer('a4', '10:04'),
    ]);
    expect(shape(lines)).toEqual(['G:a1,a2', 'S:rv', 'G:a3,a4']);
  });

  it('groups answer records like answers and reviews (BR251.2)', () => {
    const record = (id: string, hhmm: string) =>
      answer(id, hhmm, { kind: 'answer-record', letter: null, subkind: null });
    expect(shape(buildFeedLines([record('r1', '10:00'), record('r2', '10:01')]))).toEqual([
      'G:r1,r2',
    ]);
  });
});

describe('A, R and D stay single (BR251.2, AC8.2.2)', () => {
  it('never groups approvals, change requests or finding dispositions', () => {
    const change = (id: string, hhmm: string) => rejection(id, at(hhmm));
    const disposition = (id: string, hhmm: string) => ({
      ...approval(id, at(hhmm)),
      kind: 'finding-disposition' as const,
      letter: 'D' as const,
    });
    const lines = buildFeedLines([
      approval('A1', at('10:00')),
      approval('A2', at('10:01')),
      change('R1', '10:02'),
      change('R2', '10:03'),
      disposition('D1', '10:04'),
      disposition('D2', '10:05'),
    ]);
    expect(shape(lines)).toEqual(['S:A1', 'S:A2', 'S:R1', 'S:R2', 'S:D1', 'S:D2']);
    expect(
      ['approved', 'changes-requested', 'finding-disposition'].some((k) => isGroupable(k as never)),
    ).toBe(false);
    expect(isGroupable('answer') && isGroupable('review') && isGroupable('answer-record')).toBe(
      true,
    );
  });

  it('leaves out questions and awaiting-approval marks before grouping (default exclusions)', () => {
    const awaiting = { ...question('w', at('10:01')), kind: 'awaiting-approval' as const };
    const lines = buildFeedLines([
      answer('a1', '10:00'),
      question('q', at('10:00')),
      awaiting,
      answer('a2', '10:02'),
    ]);
    // The left-out events never break a run: they are not feed lines at all.
    expect(shape(lines)).toEqual(['G:a1,a2']);
    expect(isGroupable('question')).toBe(false);
  });
});

describe('filters on whole groups (BR251.3) and line positions (BR251.5)', () => {
  const park = { personKey: 'p-park', personId: 'p-park', displayName: 'Park Seoyeon' };
  const lines = buildFeedLines([
    answer('a1', '10:00'),
    answer('a2', '10:01'),
    approval('A1', at('10:02')),
    answer('a3', '10:03', { stage: 'user-stories', ...park }),
    answer('a4', '10:04', { stage: 'user-stories', ...park }),
  ]);

  it('shows a group when at least one member passes and hides it when none does', () => {
    expect(lineShown(lines[0]!, (e) => e.eventId === 'a2')).toBe(true);
    expect(lineShown(lines[0]!, (e) => e.personKey === 'p-park')).toBe(false);
    // The kind filter "a" keeps both groups apart - they are never merged (mockups 7).
    const kept = lines.filter((l) => lineShown(l, (e) => e.kind === 'answer'));
    expect(shape(kept)).toEqual(['G:a1,a2', 'G:a3,a4']);
  });

  it('finds the line that holds an event, counting a group as one line', () => {
    expect(lineIndexOf(lines, 'a4')).toBe(2);
    expect(lineIndexOf(lines, 'A1')).toBe(1);
    expect(lineIndexOf(lines, 'missing')).toBe(-1);
    expect(lineIndexOf(lines, null)).toBe(-1);
    expect(lineEvents(lines[2]!).map((e) => e.eventId)).toEqual(['a3', 'a4']);
    expect(lineEvents(lines[1]!).map((e) => e.eventId)).toEqual(['A1']);
  });
});

describe('edge inputs (NFR6.271)', () => {
  it('gives no lines for an empty, null or undefined list', () => {
    expect(buildFeedLines([])).toEqual([]);
    expect(buildFeedLines(null)).toEqual([]);
    expect(buildFeedLines(undefined)).toEqual([]);
    expect(lineIndexOf([], 'a1')).toBe(-1);
  });

  it('compares null units and null-like person keys without throwing', () => {
    const nullPerson = { personKey: null as unknown as string };
    const lines = buildFeedLines([
      answer('a1', '10:00', { unit: null, ...nullPerson }),
      answer('a2', '10:01', { unit: null, ...nullPerson }),
      answer('a3', '10:02', { unit: null }),
    ]);
    expect(shape(lines)).toEqual(['G:a1,a2', 'S:a3']);
    expect(sameRun(answer('x', '10:00', nullPerson), answer('y', '10:00'))).toBe(false);
    expect(sameRun(answer('x', '10:00', nullPerson), answer('y', '10:01', nullPerson))).toBe(true);
  });

  it('keeps a feed of one kind only as one group (a whole list alike)', () => {
    const many = Array.from({ length: 30 }, (_, i) =>
      answer(`a${i}`, `10:${String(i).padStart(2, '0')}`),
    );
    const lines = buildFeedLines(many);
    expect(lines).toHaveLength(1);
    expect(lineEvents(lines[0]!)).toHaveLength(30);
  });
});
