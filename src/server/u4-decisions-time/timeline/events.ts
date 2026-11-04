// BR26: decision events from the audit entries of one intent.
//   BR26.1 event kinds and graph letters; an Autonomous unit-end approval is the agent's and
//          is never counted as a person's decision
//   BR26.2 answers chosen on the approval screen merged into the approval (merge.ts)
//   BR26.3 stage and unit recomputed (placement.ts)
//   BR26.4 options (options.ts)
//   BR26.5 recorded text kept as written - values are references to the snapshot's strings
//   BR26.6 the decider through U3 (C11 resolve)
//   BR26.7 time order, then audit file, then entry number (the reader's BR9.6 order)
//   BR26.8 QUESTION_ANSWERED is the answer only when its question window holds no unmerged
//          QUESTION_REPLIED; otherwise it is an answer record line
//   BR26.9 finding dispositions: one D point per approval (dispositions.ts)
import {
  AGENT_PERSON_KEY,
  AI_PERSON_PREFIX,
  NO_STAGE,
  UNRESOLVED_PERSON_PREFIX,
  type DecisionEvent,
  type DecisionKind,
  type DecisionLetter,
  type DecisionSubkind,
  type FindingDisposition,
  type StageOutputFile,
} from '../../../shared/contracts/index.ts';
import type { AuditEntry } from '../../record-reader/index.ts';
import { parseDispositions } from './dispositions.ts';
import { mergeGateReplies } from './merge.ts';
import { parseOptions } from './options.ts';
import type { Placement, ResolveClone } from './types.ts';

/** Lane name of unresolved deciders (BR26.6); the screen shows its own translated label. */
export const UNRESOLVED_NAME = '미확인';
const LINE_BREAK = '\\n';

type PersonFields = Pick<
  DecisionEvent,
  'actorKind' | 'cloneId' | 'personKey' | 'personId' | 'personBasis' | 'displayName' | 'isBot'
>;

interface Question {
  readonly questionText: string | null;
  readonly options: readonly string[];
}

interface FileFacts {
  /** reply recordId -> approval recordId (BR26.2). */
  readonly merged: Map<string, string>;
  /** approval recordId -> merged reply entries, in file order. */
  readonly repliesOf: Map<string, AuditEntry[]>;
  readonly questionOf: Map<string, Question>;
  /** QUESTION_ANSWERED recordIds that are answer-record lines. */
  readonly records: Set<string>;
}

const value = (entry: AuditEntry, name: string): string | null => {
  const v = entry.fields[name];
  return v === undefined || v.trim() === '' ? null : v;
};

function emptyFacts(): FileFacts {
  return { merged: new Map(), repliesOf: new Map(), questionOf: new Map(), records: new Set() };
}

/** One pass over one audit file in file order (BR26.2, BR26.8). */
function scanFile(
  file: readonly AuditEntry[],
  placement: ReadonlyMap<string, Placement>,
  facts: FileFacts,
): void {
  const merged = mergeGateReplies(file);
  for (const [reply, approval] of merged) facts.merged.set(reply, approval);
  let stage: string | null = null;
  let questions: AuditEntry[] = [];
  let lastQuestion: AuditEntry | null = null;
  let openReplies = 0;
  const reset = (): void => {
    questions = [];
    lastQuestion = null;
    openReplies = 0;
  };
  for (const entry of file) {
    const place = placement.get(entry.recordId)?.stage ?? NO_STAGE;
    if (place !== stage) {
      stage = place;
      reset();
    }
    switch (entry.event) {
      case 'DECISION_RECORDED':
        questions.push(entry);
        lastQuestion = entry;
        openReplies = 0;
        break;
      case 'QUESTION_REPLIED': {
        const asked = lastQuestion as AuditEntry | null;
        const options = parseOptions(entry.fields.Options);
        facts.questionOf.set(entry.recordId, {
          questionText: value(entry, 'Question') ?? (asked ? value(asked, 'Decision') : null),
          options: options.length > 0 ? options : asked ? parseOptions(asked.fields.Options) : [],
        });
        const approval = merged.get(entry.recordId);
        if (approval) {
          const list = facts.repliesOf.get(approval) ?? [];
          list.push(entry);
          facts.repliesOf.set(approval, list);
        } else openReplies += 1;
        break;
      }
      case 'QUESTION_ANSWERED': {
        if (openReplies > 0) facts.records.add(entry.recordId);
        else {
          const texts = questions.map((q) => value(q, 'Decision')).filter((t) => t !== null);
          facts.questionOf.set(entry.recordId, {
            questionText: texts.length > 0 ? texts.join(LINE_BREAK) : null,
            options: questions[0] ? parseOptions(questions[0].fields.Options) : [],
          });
        }
        reset();
        break;
      }
      default:
        break;
    }
  }
}

export interface EventsInput {
  readonly intentKey: string;
  readonly projectKey: string;
  readonly entries: readonly AuditEntry[];
  readonly files: readonly (readonly AuditEntry[])[];
  readonly placement: ReadonlyMap<string, Placement>;
  readonly resolve: ResolveClone;
  readonly runOf: (entry: AuditEntry) => string | null;
  readonly stageOutputs: readonly StageOutputFile[];
}

export interface EventsResult {
  readonly events: DecisionEvent[];
  readonly unplacedEvents: number;
  readonly brokenDispositions: number;
  /** Entries that threw while being read; logged as a count only (NFR6.38). */
  readonly failedEntries: number;
}

interface Draft {
  readonly kind: DecisionKind;
  readonly subkind: DecisionSubkind | null;
  readonly letter: DecisionLetter | null;
  readonly person: PersonFields;
  readonly question?: Question | undefined;
  readonly answerText?: string | null;
  readonly feedback?: string | null;
  readonly reviewer?: string | null;
  readonly verdict?: DecisionEvent['verdict'];
  readonly iteration?: number | null;
  readonly dispositions?: readonly FindingDisposition[];
  readonly dispositionsRaw?: string | null;
  readonly mergedReplyIds?: readonly string[];
}

/** Builds the events of one intent. A failing entry is counted and skipped (NFR6.34). */
export function buildEvents(input: EventsInput): EventsResult {
  const facts = emptyFacts();
  for (const file of input.files) scanFile(file, input.placement, facts);

  const people = new Map<string, PersonFields>();
  const human = (cloneId: string): PersonFields => {
    let found = people.get(cloneId);
    if (!found) {
      const r = input.resolve(input.projectKey, cloneId);
      found =
        r.personId !== null
          ? {
              actorKind: 'human',
              cloneId,
              personKey: r.personId,
              personId: r.personId,
              personBasis: r.basis,
              displayName: r.displayName ?? r.personId,
              isBot: false,
            }
          : {
              actorKind: 'human',
              cloneId,
              personKey: `${UNRESOLVED_PERSON_PREFIX}${cloneId}`,
              personId: null,
              personBasis: 'unresolved',
              displayName: UNRESOLVED_NAME,
              isBot: r.isBot,
            };
      people.set(cloneId, found);
    }
    return found;
  };
  const agent = (cloneId: string): PersonFields => ({
    actorKind: 'agent',
    cloneId,
    personKey: AGENT_PERSON_KEY,
    personId: null,
    personBasis: null,
    displayName: AGENT_PERSON_KEY,
    isBot: false,
  });

  // Related outputs: the stage's (and unit's) output files; without a unit, the whole stage.
  const outputsByPlace = new Map<string, string[]>();
  const keyOf = (stage: string, unit: string | null) => `${stage}\n${unit ?? '*'}`;
  for (const f of input.stageOutputs) {
    const keys =
      f.unit === null ? [keyOf(f.stage, null)] : [keyOf(f.stage, f.unit), keyOf(f.stage, null)];
    for (const key of keys) {
      const list = outputsByPlace.get(key) ?? [];
      list.push(f.path);
      outputsByPlace.set(key, list);
    }
  }
  const related = (place: Placement): readonly string[] =>
    outputsByPlace.get(keyOf(place.stage, place.unit)) ?? [];

  const events: DecisionEvent[] = [];
  let unplaced = 0;
  let broken = 0;
  let failed = 0;
  const push = (entry: AuditEntry, place: Placement, draft: Draft, idSuffix = ''): void => {
    events.push({
      eventId: `${entry.recordId}${idSuffix}`,
      intentKey: input.intentKey,
      stage: place.stage,
      unit: place.unit,
      stageRunId: input.runOf(entry),
      kind: draft.kind,
      subkind: draft.subkind,
      letter: draft.letter,
      occurredAt: entry.timestamp,
      ...draft.person,
      reviewer: draft.reviewer ?? null,
      questionText: draft.question?.questionText ?? null,
      options: draft.question?.options ?? [],
      answerText: draft.answerText ?? null,
      feedback: draft.feedback ?? null,
      verdict: draft.verdict ?? null,
      iteration: draft.iteration ?? null,
      findingDispositions: draft.dispositions ?? [],
      dispositionsRaw: draft.dispositionsRaw ?? null,
      mergedReplyIds: draft.mergedReplyIds ?? [],
      relatedOutputs: related(place),
    });
  };
  const answerOf = (e: AuditEntry): string | null =>
    value(e, 'Person Reply') ?? value(e, 'Reply') ?? value(e, 'Details') ?? value(e, 'User Input');
  const mergedQuestion = (approval: AuditEntry): { question?: Question; ids: string[] } => {
    const replies = facts.repliesOf.get(approval.recordId) ?? [];
    const first = replies[0];
    return {
      ...(first ? { question: facts.questionOf.get(first.recordId) } : {}),
      ids: replies.map((r) => r.recordId),
    };
  };

  for (const entry of input.entries) {
    const place = input.placement.get(entry.recordId) ?? { stage: NO_STAGE, unit: null };
    try {
      const before = events.length;
      switch (entry.event) {
        case 'DECISION_RECORDED':
          push(entry, place, {
            kind: 'question',
            subkind: null,
            letter: null,
            person: agent(entry.cloneId),
            question: {
              questionText: value(entry, 'Decision'),
              options: parseOptions(entry.fields.Options),
            },
          });
          break;
        case 'STAGE_AWAITING_APPROVAL':
          push(entry, place, {
            kind: 'awaiting-approval',
            subkind: null,
            letter: null,
            person: agent(entry.cloneId),
          });
          break;
        case 'QUESTION_REPLIED':
          if (!facts.merged.has(entry.recordId)) {
            push(entry, place, {
              kind: 'answer',
              subkind: 'question-reply',
              letter: 'a',
              person: human(entry.cloneId),
              question: facts.questionOf.get(entry.recordId),
              answerText: value(entry, 'Reply'),
            });
          }
          break;
        case 'QUESTION_ANSWERED':
          if (facts.records.has(entry.recordId)) {
            push(entry, place, {
              kind: 'answer-record',
              subkind: 'question-answered',
              letter: null,
              person: human(entry.cloneId),
              answerText: value(entry, 'Details') ?? value(entry, 'Person Reply'),
            });
          } else {
            push(entry, place, {
              kind: 'answer',
              subkind: 'question-answered',
              letter: 'a',
              person: human(entry.cloneId),
              question: facts.questionOf.get(entry.recordId),
              answerText: value(entry, 'Person Reply') ?? value(entry, 'Details'),
            });
          }
          break;
        case 'SUMMARY_CONFIRMATION_RECORDED':
        case 'PLAN_APPROVAL_RECORDED': {
          const { question, ids } = mergedQuestion(entry);
          const summary = entry.event === 'SUMMARY_CONFIRMATION_RECORDED';
          push(entry, place, {
            kind: summary ? 'answer' : 'approved',
            subkind: summary ? 'summary-confirmation' : 'plan-approval',
            letter: summary ? 'a' : 'A',
            person: human(entry.cloneId),
            question,
            answerText: answerOf(entry),
            mergedReplyIds: ids,
          });
          break;
        }
        case 'GATE_APPROVED': {
          const autonomous = (entry.fields.Autonomous ?? '').trim().toLowerCase() === 'true';
          const { question, ids } = mergedQuestion(entry);
          const read = parseDispositions(entry.fields['Review Finding Dispositions']);
          const person = autonomous ? agent(entry.cloneId) : human(entry.cloneId);
          if (read && !read.ok) broken += 1;
          const dispositions = read?.ok ? read.items : [];
          push(entry, place, {
            kind: 'approved',
            subkind: autonomous ? 'autonomous' : 'gate',
            letter: 'A',
            person,
            question,
            answerText: answerOf(entry),
            dispositions,
            dispositionsRaw:
              read && !read.ok ? (entry.fields['Review Finding Dispositions'] ?? null) : null,
            mergedReplyIds: ids,
          });
          if (dispositions.length > 0) {
            push(
              entry,
              place,
              {
                kind: 'finding-disposition',
                subkind: autonomous ? 'autonomous' : 'gate',
                letter: 'D',
                person,
                dispositions,
              },
              ':D',
            );
          }
          break;
        }
        case 'GATE_REJECTED': {
          const { question, ids } = mergedQuestion(entry);
          const reply = facts.repliesOf.get(entry.recordId)?.[0];
          push(entry, place, {
            kind: 'changes-requested',
            subkind: 'gate',
            letter: 'R',
            person: human(entry.cloneId),
            question,
            answerText: value(entry, 'Person Reply') ?? (reply ? value(reply, 'Reply') : null),
            feedback: value(entry, 'Feedback'),
            mergedReplyIds: ids,
          });
          break;
        }
        case 'REVIEW_COMPLETED': {
          const reviewer = value(entry, 'Reviewer') ?? 'reviewer';
          const verdict = (entry.fields.Verdict ?? '').trim();
          const iteration = Number.parseInt(entry.fields.Iteration ?? '', 10);
          push(entry, place, {
            kind: 'review',
            subkind: null,
            letter: 'RV',
            person: {
              actorKind: 'ai-reviewer',
              cloneId: entry.cloneId,
              personKey: `${AI_PERSON_PREFIX}${reviewer}`,
              personId: null,
              personBasis: null,
              displayName: reviewer,
              isBot: false,
            },
            reviewer,
            verdict: verdict === 'READY' || verdict === 'NOT-READY' ? verdict : null,
            iteration: Number.isNaN(iteration) ? null : iteration,
          });
          break;
        }
        default:
          break;
      }
      if (events.length > before && place.stage === NO_STAGE) unplaced += 1;
    } catch {
      // NFR6.34: one bad entry never stops the intent; it is counted apart from
      // unplaced entries and reported as a count in the build log line.
      failed += 1;
    }
  }
  return { events, unplacedEvents: unplaced, brokenDispositions: broken, failedEntries: failed };
}
