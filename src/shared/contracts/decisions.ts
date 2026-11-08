// C5 stage and decision shapes (contract-summary.md C5) with the changes and additions of the
// U4 functional design (functional-spec.md section 4, "계약에 바꾸거나 더하는 것"):
// StageRun.unit/phase/waitIntervals/codeChanges, DecisionEvent.unit/stageRunId/subkind/letter/
// personKey/displayName/feedback/iteration/mergedReplyIds, kind answer-record, the
// findingDispositions shape (status kept as recorded, BR26.9), and the outputs, outputs/content
// and totals paths. Shared by the server and the web UI; no runtime dependencies.
import type { StageChecklistItem } from './records.ts';

/** `stage` of events recorded before any stage entry (BR26.3 "(단계 없음)"). */
export const NO_STAGE = '';

export const STAGE_OUTCOMES = [
  'in-progress',
  'awaiting-approval',
  'revising',
  'approved',
  'skipped',
] as const;
export type StageOutcome = (typeof STAGE_OUTCOMES)[number];

/** One approval wait (BR27.1): open while `end` is null. */
export interface WaitInterval {
  /** UTC ISO 8601. */
  readonly start: string;
  readonly end: string | null;
  /** eventId of the decision that closed the wait (its lane draws the dotted line, BR28.2). */
  readonly closedBy: string | null;
}

export type StageOutputKind = 'document' | 'unit' | 'code';

export interface StageRunOutput {
  readonly path: string;
  readonly kind: StageOutputKind;
  readonly name: string;
}

/**
 * U17 (C35, BR129.1): the plugin stage node a stage row is joined to. The slug is the only join
 * key - never the display number, never a '<plugin>-' prefix guess. Absent = ordinary stage.
 */
export interface PluginAttribution {
  readonly slug: string;
  /** The node's own plugin field, never guessed from the slug. */
  readonly plugin: string;
  /** The node's phase (FR6.4); the gantt groups a plugin row by it. */
  readonly phase: string;
  /** The node's enabled field; false adds '(지금 꺼짐)' to the badge. */
  readonly enabledNow: boolean;
}

export interface StageRun {
  /** intentKey + '#' + stage + ('@' + unit | '') + '#' + startedAt. */
  readonly stageRunId: string;
  readonly intentKey: string;
  readonly stage: string;
  /** The unit of a Construction unit run (BR27.2). */
  readonly unit: string | null;
  /** From the state file's Stage Progress groups (initialization ... operation). */
  readonly phase: string | null;
  readonly startedAt: string;
  /** Start of the latest approval wait. */
  readonly awaitingApprovalAt: string | null;
  readonly waitIntervals: readonly WaitInterval[];
  readonly completedAt: string | null;
  readonly outcome: StageOutcome;
  readonly outputs: readonly StageRunOutput[];
  /** code-generation unit runs: writes in source-manifest.json; null = no information. */
  readonly codeChanges: number | null;
  /**
   * U17 (C35): set when the run's stage slug matches a plugin stage node of the intent's own
   * workspace. Optional, so DECISIONS_REQUIRED_FIELDS is unchanged (NFR7).
   */
  readonly pluginAttribution?: PluginAttribution;
}

/** meta of GET /intents/{key}/stages: the state file's timeline rows (BR27.3). */
export interface StagesMetaExtra {
  readonly checklist: readonly StageChecklistItem[];
  /** False when the intent has no audit entries ('시간 정보 없음'). */
  readonly hasAudit: boolean;
  /**
   * U17 (C35, NFR1.177): the attributable slugs of this intent - the plugin stage nodes whose
   * slug matches a run or a checklist line here - so the screen can draw a planned (bar-less)
   * plugin row that has no run yet (AC6.2.2). Optional; only GET /intents/{key}/stages adds it.
   */
  readonly pluginStages?: readonly PluginAttribution[];
}

export const DECISION_KINDS = [
  'question',
  'answer',
  'awaiting-approval',
  'approved',
  'changes-requested',
  'review',
  'finding-disposition',
  'answer-record',
] as const;
export type DecisionKind = (typeof DECISION_KINDS)[number];

export type DecisionSubkind =
  | 'question-reply'
  | 'question-answered'
  | 'summary-confirmation'
  | 'plan-approval'
  | 'gate'
  | 'autonomous';

/** Graph point letters (BR29.2); also the `kind` filter of /decisions/search. */
export const DECISION_LETTERS = ['A', 'R', 'a', 'D', 'RV'] as const;
export type DecisionLetter = (typeof DECISION_LETTERS)[number];
/** Letters counted as human decisions (BR33.2, BR33.4). */
export const HUMAN_DECISION_LETTERS: readonly DecisionLetter[] = ['A', 'R', 'a'];

export type ActorKind = 'human' | 'ai-reviewer' | 'agent';
export type PersonBasis = 'mapping' | 'git' | 'unresolved';

/** Prefixes of personKey (BR26.6). */
export const UNRESOLVED_PERSON_PREFIX = 'unresolved:';
export const AI_PERSON_PREFIX = 'ai:';
export const AGENT_PERSON_KEY = 'agent';

/** One finding disposition of an approval, as recorded (BR26.9). */
export interface FindingDisposition {
  readonly findingId: string;
  /** Recorded value: 'Accepted risk', 'Fix requested', ... or the demo 'accepted-risk'. */
  readonly status: string;
  readonly severity: string | null;
  readonly artifact: string | null;
  /** Demo format only. */
  readonly note: string | null;
}

export type DispositionKind =
  'accepted-risk' | 'fix-requested' | 'changed-after-review' | 'approved-autonomously';

const DISPOSITION_KINDS: Readonly<Record<string, DispositionKind>> = {
  'accepted risk': 'accepted-risk',
  'accepted-risk': 'accepted-risk',
  'fix requested': 'fix-requested',
  'fix-requested': 'fix-requested',
  'changed after review': 'changed-after-review',
  'changed-after-review': 'changed-after-review',
  'approved autonomously': 'approved-autonomously',
  'approved-autonomously': 'approved-autonomously',
};

/** BR26.9 display group of a recorded status; null = unknown (shown as recorded). */
export function dispositionKind(status: string): DispositionKind | null {
  return DISPOSITION_KINDS[status.trim().toLowerCase()] ?? null;
}

export interface DecisionEvent {
  /** C9 recordId (merged events: the approval's). D points: the approval's id + ':D'. */
  readonly eventId: string;
  readonly intentKey: string;
  /** Recomputed by U4 (BR26.3); NO_STAGE before the first stage entry. */
  readonly stage: string;
  readonly unit: string | null;
  readonly stageRunId: string | null;
  readonly kind: DecisionKind;
  readonly subkind: DecisionSubkind | null;
  readonly letter: DecisionLetter | null;
  /** UTC ISO 8601. */
  readonly occurredAt: string;
  readonly actorKind: ActorKind;
  readonly cloneId: string | null;
  /** personId, 'unresolved:' + cloneId, 'ai:' + reviewer, or 'agent'. */
  readonly personKey: string;
  readonly personId: string | null;
  readonly personBasis: PersonBasis | null;
  /** Lane name: the person's name, '미확인', the reviewer name, or 'agent'. */
  readonly displayName: string;
  /** Unresolved because the commit author looks like a bot (evidence text only, C11). */
  readonly isBot: boolean;
  readonly reviewer: string | null;
  /** Recorded text, unchanged (the two characters \n stand for a line break). */
  readonly questionText: string | null;
  readonly options: readonly string[];
  readonly answerText: string | null;
  readonly feedback: string | null;
  readonly verdict: 'READY' | 'NOT-READY' | null;
  readonly iteration: number | null;
  readonly findingDispositions: readonly FindingDisposition[];
  /** The raw Review Finding Dispositions text when it could not be read (BR26.9). */
  readonly dispositionsRaw: string | null;
  /** QUESTION_REPLIED recordIds merged into this approval (BR26.2). */
  readonly mergedReplyIds: readonly string[];
  /** stageOutputs paths of the same stage (and unit). */
  readonly relatedOutputs: readonly string[];
}

/** meta of GET /intents/{key}/events (NFR6.40). */
export interface EventsMetaExtra {
  readonly unplacedEvents: number;
  readonly brokenDispositions: number;
}

/** Where a decision belongs (search and recent rows, BR32.1). */
export interface DecisionContext {
  readonly intentKey: string;
  readonly intentLabel: string;
  readonly spaceKey: string;
  readonly spaceName: string;
  readonly projectKey: string;
  readonly projectName: string;
  readonly orgKey: string;
  readonly orgName: string;
}

export interface DecisionHit extends DecisionEvent {
  readonly context: DecisionContext;
}

/** GET /decisions/totals (BR33.1-BR33.3). Hours are unrounded. */
export interface Totals {
  readonly elapsedHours: number;
  readonly waitHours: number;
  readonly humanDecisions: number;
  readonly aiReviews: number;
  /** Human personKeys; every unresolved clone counts once (BR33.3). */
  readonly participants: number;
  readonly unresolvedParticipants: number;
}

export interface IntentTotals extends Totals {
  readonly intentKey: string;
}

export interface OutputDocument {
  readonly path: string;
  readonly name: string;
}

/** One stage (and unit) of the outputs area (BR31.1). */
export interface OutputGroup {
  readonly stage: string;
  readonly unit: string | null;
  readonly phase: string | null;
  readonly documents: readonly OutputDocument[];
  readonly reviews: readonly OutputDocument[];
  /** A run of this stage (unit) is awaiting approval. */
  readonly awaitingApproval: boolean;
}

/** GET /intents/{key}/outputs (added by U4). */
export interface IntentOutputs {
  readonly groups: readonly OutputGroup[];
  /** Distinct construction units in the output paths; null when there is none. */
  readonly units: number | null;
  /** Sum of source-manifest writes; null when no manifest could be read. */
  readonly codeChanges: number | null;
  readonly documents: number;
  /** Every path the content route opens (stage outputs and review copies). */
  readonly paths: readonly string[];
}

/** GET /intents/{key}/outputs/content (BR31.2). */
export interface OutputContent {
  readonly path: string;
  readonly text: string;
  readonly truncated: boolean;
  /** Size of the file in bytes. */
  readonly size: number;
}

/** GET /decisions/search query (BR32.1). */
export interface DecisionQuery {
  readonly q?: string;
  readonly personId?: string;
  readonly orgKey?: string;
  readonly projectKey?: string;
  readonly spaceKey?: string;
  readonly stage?: string;
  readonly kind?: DecisionLetter;
  /** YYYY-MM-DD in this computer's time zone, inclusive. */
  readonly from?: string;
  readonly to?: string;
  readonly page?: number;
}

export const DECISION_FILTER_KEYS = [
  'q',
  'personId',
  'orgKey',
  'projectKey',
  'spaceKey',
  'stage',
  'kind',
  'from',
  'to',
] as const;

export const DECISION_PAGE_SIZE = 20;
export const RECENT_DEFAULT = 5;
export const RECENT_MAX = 50;
/** /outputs/content returns at most this many bytes (BR31.2). */
export const MAX_CONTENT_BYTES = 1024 * 1024;
/** Larger .md files are shown as plain text (NFR1.40). */
export const MARKDOWN_RENDER_LIMIT = 256 * 1024;
export const FEED_PAGE_SIZE = 200;
export const TABLE_PAGE_SIZE = 50;
export const MAX_PERSON_LANES = 8;
/** BR26.2: an answer chosen on the approval screen is merged within this window. */
export const MERGE_WINDOW_MS = 10 * 60 * 1000;

/** NFR9.8: fields every item of a C5 answer carries. */
export const DECISIONS_REQUIRED_FIELDS = {
  StageRun: [
    'stageRunId',
    'intentKey',
    'stage',
    'unit',
    'phase',
    'startedAt',
    'awaitingApprovalAt',
    'waitIntervals',
    'completedAt',
    'outcome',
    'outputs',
    'codeChanges',
  ],
  DecisionEvent: [
    'eventId',
    'intentKey',
    'stage',
    'unit',
    'stageRunId',
    'kind',
    'letter',
    'occurredAt',
    'actorKind',
    'personKey',
    'displayName',
    'options',
    'findingDispositions',
    'mergedReplyIds',
    'relatedOutputs',
  ],
  DecisionHit: ['eventId', 'intentKey', 'kind', 'letter', 'occurredAt', 'context'],
  Totals: [
    'elapsedHours',
    'waitHours',
    'humanDecisions',
    'aiReviews',
    'participants',
    'unresolvedParticipants',
  ],
  IntentTotals: ['intentKey', 'elapsedHours', 'waitHours', 'humanDecisions', 'participants'],
  IntentOutputs: ['groups', 'units', 'codeChanges', 'documents', 'paths'],
  OutputContent: ['path', 'text', 'truncated', 'size'],
} as const satisfies {
  StageRun: readonly (keyof StageRun)[];
  DecisionEvent: readonly (keyof DecisionEvent)[];
  DecisionHit: readonly (keyof DecisionHit)[];
  Totals: readonly (keyof Totals)[];
  IntentTotals: readonly (keyof IntentTotals)[];
  IntentOutputs: readonly (keyof IntentOutputs)[];
  OutputContent: readonly (keyof OutputContent)[];
};
