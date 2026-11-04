// Decision events (BR26.1-BR26.3, BR26.5-BR26.8, NFR6.37) on the real-shape fixtures.
import { describe, expect, it } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import { aggregateOf } from '../../../src/server/u4-decisions-time/index.ts';
import { buildTimeline } from '../../../src/server/u4-decisions-time/timeline/build.ts';
import { auditFile } from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { KIM, peopleTable, readFixture, sampleIntent } from '../fixtures/timeline-builder.ts';

const CLONE = 'c0ffee000001-0000feed0001';
const people = peopleTable({ [CLONE]: KIM });

async function eventsOf(fixture: string, resolve = people) {
  const intent = await sampleIntent({ audit: { [CLONE]: fixture } });
  return { intent, timeline: buildTimeline(intent, resolve) };
}

const kinds = (events: readonly DecisionEvent[]) =>
  events.map((e) => [e.kind, e.letter, e.actorKind]);

describe('decision events (BR26)', () => {
  it('maps audit events to kinds, letters and actors (BR26.1)', async () => {
    const summary = auditFile([
      { event: 'STAGE_STARTED', stage: 'intent-capture', timestamp: '2026-05-01T00:00:00Z' },
      {
        event: 'SUMMARY_CONFIRMATION_RECORDED',
        stage: 'intent-capture',
        timestamp: '2026-05-01T00:10:00Z',
        fields: { Details: 'Looks correct', 'Person Reply': 'Looks correct' },
      },
    ]);
    const { timeline } = await eventsOf(readFixture('per-question-summary.md') + summary.slice(19));
    const byKind = new Map(timeline.events.map((e) => [e.kind, e]));
    expect(kinds(timeline.events.filter((e) => e.kind !== 'answer'))).toEqual([
      ['question', null, 'agent'],
      ['answer-record', null, 'human'],
      ['awaiting-approval', null, 'agent'],
      ['changes-requested', 'R', 'human'],
      ['review', 'RV', 'ai-reviewer'],
      ['awaiting-approval', null, 'agent'],
      ['approved', 'A', 'human'],
    ]);
    expect(byKind.get('changes-requested')?.feedback).toBe(
      'Split story 3 into two.\\nKeep the rest.',
    );
    expect(byKind.get('review')).toMatchObject({
      reviewer: 'aidlc-sample-reviewer',
      verdict: 'READY',
      iteration: 2,
      personKey: 'ai:aidlc-sample-reviewer',
    });
    const confirmation = timeline.events.find((e) => e.subkind === 'summary-confirmation');
    expect(confirmation).toMatchObject({ kind: 'answer', letter: 'a', personKey: KIM.personId });
  });

  it('counts an entry that throws apart from unplaced ones and logs only the count (NFR6.34)', async () => {
    const intent = await sampleIntent({
      audit: { [CLONE]: readFixture('per-question-summary.md') },
    });
    const lines: Array<Record<string, unknown>> = [];
    const capture = (obj: Record<string, unknown>) => void lines.push(obj);
    const failing = () => {
      throw new Error('lookup failed for kim@example.com');
    };
    const timeline = buildTimeline(intent, failing, { logger: { debug: capture, warn: capture } });
    expect(timeline.meta.unplacedEvents).toBe(0);
    expect(lines).toHaveLength(1);
    expect(lines[0]!.failedEntries).toBeGreaterThan(0);
    expect(JSON.stringify(lines)).not.toContain('example.com');
  });

  it("keeps an Autonomous unit-end approval as the agent's and does not count it (BR26.1)", async () => {
    const { timeline } = await eventsOf(readFixture('construction-units.md'));
    const auto = timeline.events.find((e) => e.subkind === 'autonomous');
    expect(auto).toMatchObject({
      kind: 'approved',
      letter: 'A',
      actorKind: 'agent',
      personKey: 'agent',
      unit: 'u2-sample',
    });
    // a (By day), A (plan approval), A (unit-end u1) are the person's; the autonomous A is not.
    expect(aggregateOf(timeline, Date.parse('2026-05-05T00:00:00Z')).humanDecisions).toBe(3);
  });

  it("merges the approval screen's answer into the approval: last '\\n' piece, Request Changes -> GATE_REJECTED (BR26.2)", async () => {
    const { intent, timeline } = await eventsOf(readFixture('per-question-summary.md'));
    const entries = intent.record.auditEntries ?? [];
    const replyId = (reply: string, from: string) =>
      entries.find(
        (e) => e.event === 'QUESTION_REPLIED' && e.fields.Reply === reply && e.timestamp >= from,
      )!.recordId;
    const approval = timeline.events.find((e) => e.kind === 'approved')!;
    expect(approval.mergedReplyIds).toEqual([replyId('Approve', '2026-05-02T04:00:00Z')]);
    expect(approval.questionText).toBe('Approve the user stories?');
    expect(approval.options).toEqual(['Approve', 'Request Changes']);
    expect(approval.answerText).toBe('Looks fine now\\nApprove');
    const rejection = timeline.events.find((e) => e.kind === 'changes-requested')!;
    expect(rejection.mergedReplyIds).toEqual([replyId('Request Changes', '2026-05-02T03:00:00Z')]);
    // Merged replies are not shown on their own.
    const merged = new Set([...approval.mergedReplyIds, ...rejection.mergedReplyIds]);
    expect(timeline.events.some((e) => merged.has(e.eventId))).toBe(false);
  });

  it('makes a QUESTION_ANSWERED the answer when no QUESTION_REPLIED is in its window (written answer, BR26.8)', async () => {
    const { timeline } = await eventsOf(readFixture('written-answer.md'));
    const answers = timeline.events.filter((e) => e.letter === 'a');
    expect(answers[0]).toMatchObject({
      kind: 'answer',
      subkind: 'question-answered',
      questionText: 'Q1 Which export format comes first?',
      options: ['CSV', 'Spreadsheet'],
      answerText: 'CSV first, the spreadsheet later',
      personKey: KIM.personId,
    });
    expect(timeline.events.some((e) => e.kind === 'answer-record')).toBe(false);
  });

  it('shows per-question answers as three a points and the summary as one answer record line (BR26.8)', async () => {
    const { timeline } = await eventsOf(readFixture('per-question-summary.md'));
    const before = timeline.events.filter((e) => e.occurredAt < '2026-05-02T02:30:00Z');
    expect(before.filter((e) => e.letter === 'a').map((e) => e.answerText)).toEqual([
      'A',
      'B',
      '<script>alert(1)</script>',
    ]);
    expect(before.filter((e) => e.letter === 'a').map((e) => e.questionText)).toEqual([
      'Q1 Which persona comes first?',
      'Q2 Should stories cover refunds?',
      'Q3 How many acceptance criteria per story?',
    ]);
    const record = before.find((e) => e.kind === 'answer-record');
    expect(record).toMatchObject({ letter: null, answerText: 'Q1=A, Q2=B, Q3=answered in text' });
  });

  it('joins the questions one summary covers into one answer with the first options (BR26.8, BR26.4)', async () => {
    const { timeline } = await eventsOf(readFixture('written-answer.md'));
    const second = timeline.events.filter((e) => e.letter === 'a')[1];
    expect(second?.questionText).toBe('Q2 Keep the old export page?\\nQ3 Who may export?');
    // 'Yes, keep it,No' holds a sentence with a comma: one choice, as written.
    expect(second?.options).toEqual(['Yes, keep it,No']);
    expect(second?.answerText).toBe('Q2 yes, Q3 admins only');
    expect(timeline.events.filter((e) => e.letter === 'a')).toHaveLength(2);
  });

  it('recomputes stage and unit by scanning the file, including the Plan Target (BR26.3)', async () => {
    const { intent, timeline } = await eventsOf(readFixture('construction-units.md'));
    const place = (pred: (e: DecisionEvent) => boolean) => {
      const e = timeline.events.find(pred)!;
      return [e.stage, e.unit];
    };
    expect(place((e) => e.answerText === 'By day' && e.letter === 'a')).toEqual([
      'functional-design',
      'u1-sample',
    ]);
    // Asked in code-generation before its UNIT_STARTED: the current unit is kept.
    expect(
      place((e) => e.questionText === 'Approve the code generation plan?' && e.kind === 'question'),
    ).toEqual(['code-generation', 'u1-sample']);
    expect(place((e) => e.subkind === 'plan-approval')).toEqual(['code-generation', 'u1-sample']);
    // U2's stage for the reply after the code-generation question is the last STAGE_STARTED.
    const reply = intent.record.auditEntries!.find(
      (e) => e.event === 'QUESTION_REPLIED' && e.fields.Reply === 'Approve',
    )!;
    expect(reply.stage).toBe('functional-design');
    const unitEnd = timeline.events.find((e) => e.mergedReplyIds.includes(reply.recordId))!;
    expect([unitEnd.stage, unitEnd.unit]).toEqual(['code-generation', 'u1-sample']);
    expect(timeline.meta.unplacedEvents).toBe(0);
  });

  it('keeps entries of the same second in file order by entry number (#9 before #10, BR26.7)', async () => {
    const { timeline } = await eventsOf(readFixture('same-second.md'));
    const answers = timeline.events.filter((e) => e.letter === 'a');
    expect(answers.map((e) => e.answerText)).toEqual(['R7', 'R8', 'R9', 'R10']);
    expect(answers.map((e) => e.eventId.split('#').pop())).toEqual(['7', '8', '9', '10']);
  });
});
