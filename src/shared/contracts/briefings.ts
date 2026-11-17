// U33 briefing contracts (contract-summary.md C50, C52, C55, C56; functional-design entities.md,
// rules.md BR331-BR339; nfr-design logical-components.md LC1). A new contract file: the existing
// contract files and their *_REQUIRED_FIELDS lists are untouched (NFR5.331). Shared by the
// server and the web UI; no runtime dependencies.
//   - C55 FactPack / Fact: what the model receives (numbers, enum values and name texts only);
//   - C56 BriefingOutput: what the model must answer (five parts, four verdicts);
//   - C50 BriefingState / BriefingView: GET /api/v1/briefings and the body of every POST answer;
//   - C52 BriefingRequest: the POST /api/v1/briefings body.
// U34 (privacy), U35 (the real client, cost) and U36 (consent, counts, sample briefing) add
// fields; the shapes here stay as they are.

/** C50 states. `blocked` is U36's (before-sending limits); U33 never answers it. */
export const BRIEFING_STATES = ['off', 'ready', 'generating', 'done', 'failed', 'blocked'] as const;
export type BriefingStateName = (typeof BRIEFING_STATES)[number];

/** C56 / Q1 A: the four verdicts; the screen draws an unknown value neutral. */
export const BRIEFING_VERDICTS = ['on-track', 'watch', 'at-risk', 'unclear'] as const;
export type BriefingVerdict = (typeof BRIEFING_VERDICTS)[number];

/** C50 outcome codes of a sent call that failed (BR335.6, BR339.3). */
export const BRIEFING_FAILURE_CODES = [
  'refusal',
  'timeout',
  'credentials',
  'invalid-output',
  'service-error',
] as const;
export type BriefingFailureCode = (typeof BRIEFING_FAILURE_CODES)[number];

/** C50 outcome codes of a call stopped before sending (U36; U33 never answers them). */
export const BRIEFING_BLOCK_CODES = [
  'token-limit',
  'count-limit',
  'consent-required',
  'disabled',
] as const;
export type BriefingOutcomeCode = BriefingFailureCode | (typeof BRIEFING_BLOCK_CODES)[number];

export const BRIEFING_LANGS = ['ko', 'en'] as const;
export type BriefingLang = (typeof BRIEFING_LANGS)[number];

/** C55 fact kinds in their sort order (BR331.5). */
export const FACT_KINDS = [
  'intent-status',
  'stage-progress',
  'elapsed',
  'wait',
  'cost',
  'decisions',
  'governance',
  'trace',
  'value',
  'anomaly',
] as const;
export type FactKind = (typeof FACT_KINDS)[number];

/**
 * C55 subject kinds, in their sort order (org is U44's). U34 adds `person`: its label is a
 * pseudonym '사람 N' only (BR344.2, entities.md).
 */
export const FACT_SUBJECT_KINDS = ['space', 'intent', 'stage', 'person'] as const;
export type FactSubjectKind = (typeof FACT_SUBJECT_KINDS)[number];

/** C55 units. */
export const FACT_UNITS = [
  'hours',
  'days',
  'cents',
  'count',
  'pct',
  'pp',
  'ratio',
  'multiplier',
  'enum',
  'none',
] as const;
export type FactUnit = (typeof FACT_UNITS)[number];

/** BR331.3: the fact limits of the two scopes. */
export const FACT_LIMITS = { space: 150, intent: 80 } as const;

export type BriefingScopeKind = 'space' | 'intent';

/** C55 one fact. `value` is a number, a boolean or an enum value (never free text). */
export interface Fact {
  /** f-<n>, numbered from 1 after sorting (BR331.5). */
  readonly id: string;
  readonly kind: FactKind;
  readonly subject: { readonly kind: FactSubjectKind; readonly label: string };
  readonly value: number | boolean | string;
  readonly unit: FactUnit;
  /** The existing server value (rules.md BR331.2 table). */
  readonly source: string;
  readonly stale: boolean;
  /** U43 (BR438.1): the glossary term of the source; only for the sources that have one. */
  readonly termId?: string;
}

/** C55 the pack: the same object the model receives. */
export interface FactPack {
  readonly schemaVersion: number;
  readonly scope: { readonly kind: BriefingScopeKind; readonly label: string };
  /** The reference instant floored to the UTC hour (asOfHour, BR331.4); not in the hash. */
  readonly asOf: string;
  /** U34 (BR349.1): a source of the scope's project is stale. */
  readonly stale: boolean;
  /** U34 (BR349.1): the earliest lastGoodAt of those sources, only when stale. */
  readonly staleAsOf?: string;
  readonly facts: readonly Fact[];
}

/** C56 one sentence of the model output. */
export interface OutputSentence {
  readonly text: string;
  readonly factIds: readonly string[];
}

/** C56 the model output (the structured output JSON schema follows this shape). */
export interface BriefingOutput {
  readonly summary: OutputSentence;
  readonly verdict: BriefingVerdict;
  readonly items: readonly OutputSentence[];
  readonly anomalyNotes: readonly OutputSentence[];
  readonly nextDecisions: readonly OutputSentence[];
}

/** C56 / FD: the shape limits. */
export const OUTPUT_LIMITS = {
  textMax: 200,
  factIdsMax: 6,
  items: [3, 5],
  anomalyNotes: [0, 5],
  nextDecisions: [0, 3],
} as const;

/** C50 one evidence row of a sentence (the fact as it was when the briefing was made). */
export interface BriefingEvidence {
  readonly factId: string;
  readonly label: string;
  readonly value: number | boolean | string;
  readonly unit: string;
  readonly source: string;
  /**
   * U43 (BR438.3): the glossary term of the source, set when the answer is made (never stored
   * in the cache entry, so the entry stays version 2).
   */
  readonly termId?: string;
}

/** C50 a sentence of the view. */
export interface BriefingSentence {
  readonly text: string;
  readonly evidence: readonly BriefingEvidence[];
}

/** C50 the briefing of a done state. */
export interface BriefingView {
  readonly packHash: string;
  /** When it was first made (also when it comes from the cache, AC3.5.3). */
  readonly generatedAt: string;
  /** The model id, `fake` for the e2e fake (BR337.2). */
  readonly model: string;
  /** U33 addition: the pack's reference instant (asOfHour). */
  readonly asOf: string;
  /**
   * U35 (BR354.1, AC3.5.2-AC3.5.4): the estimated cost in whole cents, worked out once when the
   * briefing was made (the same value from the cache); null when the model's price is unknown.
   */
  readonly estimatedCostCents: number | null;
  readonly inputTokens: number;
  readonly outputTokens: number;
  /** null when the summary sentence was dropped (AC3.3.3). */
  readonly summary: BriefingSentence | null;
  readonly verdict: string;
  readonly items: readonly BriefingSentence[];
  readonly anomalyNotes: readonly BriefingSentence[];
  readonly nextDecisions: readonly BriefingSentence[];
  readonly droppedCount: number;
  readonly allDropped: boolean;
  /**
   * U34 (BR347.3, Q5 A): true when the briefing's pseudonym table is no longer in server memory,
   * so its '사람 N' were left as they are; absent otherwise (read as false).
   */
  readonly pseudonymsKept?: boolean;
}

/** C50 the scope a state answers for. */
export interface BriefingScopeRef {
  readonly kind: BriefingScopeKind;
  readonly key: string;
  readonly label: string;
}

/** C50 data of GET /briefings and of every POST answer. */
export interface BriefingState {
  readonly scope: BriefingScopeRef;
  readonly lang: BriefingLang;
  readonly state: BriefingStateName;
  /** The current pack's hash ('' when off; the running job's hash while generating). */
  readonly packHash: string;
  /** U36's sample briefing; false in U33. */
  readonly sample: boolean;
  readonly dataChanged?: boolean;
  readonly regenerateAllowed?: boolean;
  readonly briefing?: BriefingView;
  readonly outcome?: { readonly code: BriefingOutcomeCode };
}

/** C52 the POST body. Exactly one of spaceKey and intentKey (BR338.1). */
export interface BriefingRequest {
  readonly spaceKey?: string;
  readonly intentKey?: string;
  readonly lang: BriefingLang;
  readonly packHash: string;
  readonly regenerate?: boolean;
}

/** C52 the reasons of a 409 CONFLICT. */
export const BRIEFING_CONFLICT_REASONS = ['pack-changed', 'regenerate-not-needed'] as const;
export type BriefingConflictReason = (typeof BRIEFING_CONFLICT_REASONS)[number];

/** C53 (U35, BR355.1): the three settings a person types (no key or token field, AC4.3.1). */
export const BRIEFING_SETTINGS_FIELDS = ['profileName', 'region', 'modelId'] as const;
export type BriefingSettingsField = (typeof BRIEFING_SETTINGS_FIELDS)[number];

/**
 * C53 GET / PUT /api/v1/briefings/settings data (U35). Sample mode has no settings (Q7 A); U36
 * adds the switch, the consent and the count fields to the real-mode shape.
 */
export type BriefingSettingsView =
  | { readonly sampleMode: true }
  | {
      readonly sampleMode: false;
      readonly profileName: string;
      readonly region: string;
      readonly modelId: string;
    };

/** C53 PUT body (U35 part): only the fields sent are saved; the others keep their saved value. */
export interface BriefingSettingsUpdate {
  readonly profileName?: string;
  readonly region?: string;
  readonly modelId?: string;
}

/** C53 400 INVALID_INPUT reasons of U35 (BR355.1, BR355.2); U36 adds `not-positive`. */
export const BRIEFING_SETTINGS_REASONS = [
  'invalid',
  'unknown-region',
  'invalid-model',
  'secret-like',
] as const;
export type BriefingSettingsReason = (typeof BRIEFING_SETTINGS_REASONS)[number];

/** Field names the contracts require (contract tests; NFR5.331). */
export const BRIEFING_REQUIRED_FIELDS = {
  BriefingState: ['scope', 'lang', 'state', 'packHash', 'sample'],
  BriefingView: [
    'packHash',
    'generatedAt',
    'model',
    'summary',
    'verdict',
    'items',
    'anomalyNotes',
    'nextDecisions',
    'droppedCount',
    'allDropped',
  ],
  BriefingSentence: ['text', 'evidence'],
  BriefingEvidence: ['factId', 'label', 'value', 'unit', 'source'],
  BriefingRequest: ['lang', 'packHash'],
} as const;

export const FACT_PACK_REQUIRED_FIELDS = {
  FactPack: ['schemaVersion', 'scope', 'asOf', 'stale', 'facts'],
  Fact: ['id', 'kind', 'subject', 'value', 'unit', 'source', 'stale'],
} as const;

export const BRIEFING_OUTPUT_REQUIRED_FIELDS = {
  BriefingOutput: ['summary', 'verdict', 'items', 'anomalyNotes', 'nextDecisions'],
  OutputSentence: ['text', 'factIds'],
} as const;
