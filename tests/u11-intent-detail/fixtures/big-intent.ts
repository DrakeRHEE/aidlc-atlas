// U11 large test intent (performance-design.md sections 2 and 6, NFR1.11, NFR1.12, NFR4.11):
// one fixed seed makes the same intent twice - as audit file texts in the real 2.x layout (the
// end-to-end test writes them to a temporary workspace at run time) and as the C5 shapes
// StageRun[] / DecisionEvent[] the node tests feed to the layout. 8 people (one clone each, a
// people mapping links them), 15 stages one after another, 2,000 decision points: per stage
// the person's answers (QUESTION_REPLIED, letter a) and one approval (GATE_APPROVED, letter A),
// so 15 A + 1,985 a. Every name and text is made up; nothing here is ever committed as a
// record file.
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import { auditFile, type EntrySpec } from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';
import { event, run } from '../../u4-decisions-time/fixtures/time-inputs.ts';

export const BIG_SEED = 20261106;
export const BIG_PEOPLE = 8;
export const BIG_STAGES = 15;
export const BIG_POINTS = 2_000;
export const BIG_DIR = '261106-big-decisions';

const HOUR = 3_600_000;
const SECOND = 1_000;
const START = Date.parse('2026-10-01T00:00:00Z');
const STAGE_NAMES = [
  'intent-capture',
  'scope-definition',
  'feasibility',
  'requirements-analysis',
  'user-stories',
  'refined-mockups',
  'domain-design',
  'contract-design',
  'units-generation',
  'delivery-planning',
  'functional-design',
  'nfr-requirements',
  'nfr-design',
  'code-generation',
  'build-and-test',
];
const PHASE_OF = (s: number) => (s < 3 ? 'ideation' : s < 10 ? 'inception' : 'construction');

export interface BigPerson {
  readonly personId: string;
  readonly displayName: string;
  readonly cloneId: string;
}

export interface BigIntent {
  readonly people: readonly BigPerson[];
  /** cloneId -> audit file text. */
  readonly audit: Readonly<Record<string, string>>;
  readonly runs: readonly StageRun[];
  readonly events: readonly DecisionEvent[];
  /** The U3 people mapping (PUT /people/mapping body) that links the clones to the people. */
  readonly mapping: {
    readonly people: ReadonlyArray<{ personId: string; displayName: string; emails: string[] }>;
    readonly cloneLinks: ReadonlyArray<{ cloneId: string; personId: string }>;
    readonly botOverrides: readonly never[];
  };
}

const iso = (ms: number) => new Date(ms).toISOString().replace('.000Z', 'Z');
const hex12 = (n: number) => n.toString(16).padStart(12, '0');

interface Draft {
  readonly t: number;
  readonly person: number;
  readonly spec: EntrySpec;
}

/** Answers per stage: 1,985 over 15 stages (the first five hold one more). */
const answersOf = (s: number) =>
  Math.floor((BIG_POINTS - BIG_STAGES) / BIG_STAGES) +
  (s < (BIG_POINTS - BIG_STAGES) % BIG_STAGES ? 1 : 0);

export function bigIntent(intentKey = 'big', seed = BIG_SEED): BigIntent {
  const random = makeRandom(seed);
  const people: BigPerson[] = Array.from({ length: BIG_PEOPLE }, (_, n) => ({
    personId: `p-${hex12(0xb16000 + n)}`,
    displayName: `Synth Person ${n + 1}`,
    cloneId: `b16b16b16b16-${hex12(n + 1)}`,
  }));
  const drafts: Draft[] = [];
  const runs: StageRun[] = [];
  const events: DecisionEvent[] = [];
  let t = START;
  for (let s = 0; s < BIG_STAGES; s += 1) {
    const stage = STAGE_NAMES[s]!;
    const length = 2 * HOUR + Math.floor(random() * 6 * HOUR);
    const awaiting = t + Math.floor(length * 0.85);
    const approvedAt = t + Math.floor(length * 0.95);
    const end = t + length;
    const approver = s % BIG_PEOPLE;
    const stageRunId = `${intentKey}#${stage}#${iso(t)}`;
    const approvalId = `${stageRunId}:A`;
    drafts.push(
      { t, person: 0, spec: { event: 'STAGE_STARTED', stage, timestamp: iso(t) } },
      {
        t: awaiting,
        person: 0,
        spec: { event: 'STAGE_AWAITING_APPROVAL', stage, timestamp: iso(awaiting) },
      },
      // The approval is written by its approver's clone.
      {
        t: approvedAt,
        person: approver,
        spec: {
          event: 'GATE_APPROVED',
          stage,
          timestamp: iso(approvedAt),
          fields: { 'User Input': 'Approve', 'Person Reply': 'Approve' },
        },
      },
      { t: end, person: 0, spec: { event: 'STAGE_COMPLETED', stage, timestamp: iso(end) } },
    );
    runs.push(
      run({
        stageRunId,
        intentKey,
        stage,
        phase: PHASE_OF(s),
        startedAt: iso(t),
        awaitingApprovalAt: iso(awaiting),
        waitIntervals: [{ start: iso(awaiting), end: iso(approvedAt), closedBy: approvalId }],
        completedAt: iso(end),
        outcome: 'approved',
      }),
    );
    for (let k = 0; k < answersOf(s); k += 1) {
      // Answers fall in the first 80% of the stage, on whole seconds, never at its start.
      const at = t + SECOND + Math.floor((random() * length * 0.8) / SECOND) * SECOND;
      const person = Math.floor(random() * BIG_PEOPLE);
      const p = people[person]!;
      drafts.push({
        t: at,
        person,
        spec: {
          event: 'QUESTION_REPLIED',
          stage,
          timestamp: iso(at),
          fields: { Question: `Synth question ${s}-${k}`, Reply: `Synth answer ${s}-${k}` },
        },
      });
      events.push(
        event({
          eventId: `${stageRunId}:a${k}`,
          intentKey,
          stage,
          stageRunId,
          occurredAt: iso(at),
          personKey: p.personId,
          personId: p.personId,
          displayName: p.displayName,
          cloneId: p.cloneId,
        }),
      );
    }
    const a = people[approver]!;
    events.push(
      event({
        eventId: approvalId,
        intentKey,
        stage,
        stageRunId,
        kind: 'approved',
        subkind: 'gate',
        letter: 'A',
        occurredAt: iso(approvedAt),
        personKey: a.personId,
        personId: a.personId,
        displayName: a.displayName,
        cloneId: a.cloneId,
      }),
    );
    t = end + Math.floor(random() * 2 * HOUR);
  }
  const audit: Record<string, string> = {};
  for (const [n, p] of people.entries()) {
    const own = drafts.filter((d) => d.person === n).sort((x, y) => x.t - y.t);
    audit[p.cloneId] = auditFile(own.map((d) => d.spec));
  }
  return {
    people,
    audit,
    runs,
    events: events.sort((x, y) => (x.occurredAt < y.occurredAt ? -1 : 1)),
    mapping: {
      people: people.map((p) => ({ personId: p.personId, displayName: p.displayName, emails: [] })),
      cloneLinks: people.map((p) => ({ cloneId: p.cloneId, personId: p.personId })),
      botOverrides: [],
    },
  };
}
