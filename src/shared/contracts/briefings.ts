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
export type BriefingBlockCode = (typeof BRIEFING_BLOCK_CODES)[number];
export type BriefingOutcomeCode = BriefingFailureCode | BriefingBlockCode;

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
 * C55 subject kinds, in their sort order. U34 adds `person`: its label is a pseudonym '사람 N'
 * only (BR344.2, entities.md). U44 (BR442.7, BR449.1) puts `org` first - the organization totals
 * of an org pack; the order of the other four among themselves stays, so no hash changes.
 */
export const FACT_SUBJECT_KINDS = ['org', 'space', 'intent', 'stage', 'person'] as const;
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

/** BR331.3: the fact limits of the scopes (U44 BR442.5: the organization is 150 too). */
export const FACT_LIMITS = { org: 150, space: 150, intent: 80 } as const;

/** U44 (BR449.1): `org` is the whole organization - one scope with no key. */
export type BriefingScopeKind = 'org' | 'space' | 'intent';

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
  /**
   * U45 (BR453.3, BR454.2): the items' difference from the previous briefing of the same scope
   * and language; absent when there is none or this briefing dropped every sentence (AC13.2.2).
   */
  readonly diff?: BriefingDiff;
}

/**
 * U45 (C50 diff; BR453.3, security-design.md SD-3): worked out by the server for each done
 * answer and never stored. `newItems` are the current items' 0-based places in ascending order;
 * `goneItems` are the previous items without a match, in their order, with names turned back
 * through that briefing's own table. `pseudonymsKept` is true only when that table is gone and
 * a '사람 N' was left in a gone item (the card shows the note).
 */
export interface BriefingDiff {
  readonly previousGeneratedAt: string;
  readonly newItems: readonly number[];
  readonly goneItems: readonly BriefingSentence[];
  readonly pseudonymsKept?: true;
}

/**
 * C50 the scope a state answers for. U44 (BR441.2): the org scope has no key and the label
 * 'organization' (the screen shows its own wording instead).
 */
export interface BriefingScopeRef {
  readonly kind: BriefingScopeKind;
  readonly key?: string;
  readonly label: string;
}

/**
 * U36 (C50 usage, BR366.1, BR366.2): the generation count of the current period - the calls sent
 * in the last `periodDays` days, the limit, and when the next one is allowed (only at the limit).
 */
export interface BriefingUsage {
  readonly used: number;
  readonly limit: number;
  readonly periodDays: number;
  readonly nextAt?: string;
}

/** C50 the outcome of a failed or blocked answer (U36 adds the token-limit numbers, BR365.2). */
export interface BriefingOutcome {
  readonly code: BriefingOutcomeCode;
  readonly estimatedInputTokens?: number;
  readonly maxInputTokens?: number;
}

/** C50 data of GET /briefings and of every POST answer. */
export interface BriefingState {
  readonly scope: BriefingScopeRef;
  readonly lang: BriefingLang;
  readonly state: BriefingStateName;
  /** The current pack's hash ('' when off; the running job's hash while generating). */
  readonly packHash: string;
  /**
   * U36 (BR368.2, BR368.3): true in sample mode (the fixed sample briefings); `off` with sample
   * true means the scope has no sample. False in real mode and in the test-only simulation.
   */
  readonly sample: boolean;
  readonly dataChanged?: boolean;
  readonly regenerateAllowed?: boolean;
  readonly briefing?: BriefingView;
  readonly outcome?: BriefingOutcome;
  /** U36 (BR365.3): the period count, in real mode and in the simulation only. */
  readonly usage?: BriefingUsage;
}

/** C51 one row of the preview's fact counts (FACT_KINDS order, kinds without facts left out). */
export interface BriefingFactCount {
  readonly kind: FactKind;
  readonly count: number;
}

/**
 * U36 C51 GET /api/v1/briefings/preview data (BR364.1, BR364.2): the pack as it would be sent
 * (pseudonyms, never names) and its numbers. `pack` is absent when the answer stops before the
 * pack is built (blocked disabled, a running job); `running` means a job of the same scope and
 * language runs already (the screen opens no modal and asks the state again).
 */
export interface BriefingPreview {
  readonly packHash: string;
  readonly pack?: FactPack;
  readonly factCounts: readonly BriefingFactCount[];
  readonly pseudonymCount: number;
  readonly estimatedInputTokens: number;
  readonly model: string;
  readonly usage: BriefingUsage;
  /** token-limit adds the limit the estimate went over (the card's warning names both). */
  readonly blocked?: { readonly code: BriefingBlockCode; readonly maxInputTokens?: number };
  readonly running?: boolean;
}

/**
 * C52 the POST body. Exactly one of spaceKey and intentKey (BR338.1), or U44 (BR441.1) `scope:
 * 'org'` alone for the whole organization.
 */
export interface BriefingRequest {
  readonly spaceKey?: string;
  readonly intentKey?: string;
  readonly scope?: 'org';
  readonly lang: BriefingLang;
  readonly packHash: string;
  readonly regenerate?: boolean;
}

/**
 * C52 the reasons of a 409 CONFLICT. U36 (BR362.1) adds `consent-stale`: the settings PUT's
 * consentFor (what the consent modal showed) differs from the values after the PUT.
 */
export const BRIEFING_CONFLICT_REASONS = [
  'pack-changed',
  'regenerate-not-needed',
  'consent-stale',
] as const;
export type BriefingConflictReason = (typeof BRIEFING_CONFLICT_REASONS)[number];

/**
 * U36 (C53, security-design.md SD-3): the other 409 reasons of the settings PUT - switching on (or
 * changing the recipient while on) without a valid consent, and any PUT in sample mode.
 */
export const BRIEFING_SETTINGS_CONFLICTS = ['consent-required', 'sample-mode'] as const;
export type BriefingSettingsConflict = (typeof BRIEFING_SETTINGS_CONFLICTS)[number];

/** C53 (U35, BR355.1): the three settings a person types (no key or token field, AC4.3.1). */
export const BRIEFING_SETTINGS_FIELDS = ['profileName', 'region', 'modelId'] as const;
export type BriefingSettingsField = (typeof BRIEFING_SETTINGS_FIELDS)[number];

/** U36 (C53, BR362.2): the consent states. */
export const BRIEFING_CONSENT_STATES = ['none', 'valid', 'needs-renewal'] as const;
export type BriefingConsentState = (typeof BRIEFING_CONSENT_STATES)[number];

/** U36 (BR362.2): what a consent is bound to, in this order (`changed` keeps it). */
export const BRIEFING_CONSENT_FIELDS = [
  'profileName',
  'region',
  'modelId',
  'packSchemaVersion',
] as const;
export type BriefingConsentField = (typeof BRIEFING_CONSENT_FIELDS)[number];

/** U36 (BR363.1): where the model id says the call may be processed. */
export const BRIEFING_ROUTINGS = ['single', 'geography', 'global'] as const;
export type BriefingRouting = (typeof BRIEFING_ROUTINGS)[number];

/** U36 (C53 consent): the consent state with the recorded recipient (no account id, Q2 A). */
export interface BriefingConsentView {
  readonly state: BriefingConsentState;
  readonly changed?: readonly BriefingConsentField[];
  readonly consentedAt?: string;
  readonly profileName?: string;
  readonly region?: string;
  readonly modelId?: string;
}

/** U36 (C53 recipient, BR363.1, BR363.2): the consent modal's recipient (no account id). */
export interface BriefingRecipientView {
  readonly profileName: string;
  readonly region: string;
  readonly modelId: string;
  readonly routing: BriefingRouting;
  readonly crossRegion: boolean;
}

/**
 * C53 GET / PUT /api/v1/briefings/settings data (U35). Sample mode has no settings (Q7 A); U36
 * adds the switch, the count limit, the period, the consent and the recipient to the real-mode
 * shape (and to the test-only simulation, BR368.8) - optional fields, read as off when absent.
 */
export type BriefingSettingsView =
  | { readonly sampleMode: true }
  | {
      readonly sampleMode: false;
      readonly profileName: string;
      readonly region: string;
      readonly modelId: string;
      readonly enabled?: boolean;
      readonly periodLimit?: number;
      readonly periodDays?: number;
      /** U36: the current FACT_PACK_SCHEMA_VERSION (the consentFor of the consent modal). */
      readonly packSchemaVersion?: number;
      readonly consent?: BriefingConsentView;
      readonly recipient?: BriefingRecipientView;
    };

/** U36 (BR362.1): the recipient the consent modal showed. */
export interface BriefingConsentFor {
  readonly profileName: string;
  readonly region: string;
  readonly modelId: string;
  readonly packSchemaVersion: number;
}

/**
 * C53 PUT body: only the fields sent are saved; the others keep their saved value. U35 has the
 * three recipient fields; U36 adds the switch, the count limit and the consent (BR361.2).
 */
export interface BriefingSettingsUpdate {
  readonly profileName?: string;
  readonly region?: string;
  readonly modelId?: string;
  readonly enabled?: boolean;
  readonly periodLimit?: number;
  readonly consentAccepted?: boolean;
  readonly consentFor?: BriefingConsentFor;
}

/**
 * C53 400 INVALID_INPUT reasons of U35 (BR355.1, BR355.2); U36 adds `not-positive` (a count limit
 * below 1, BR366.6) and `empty` (switching on with an empty profile name, BR361.2).
 */
export const BRIEFING_SETTINGS_REASONS = [
  'invalid',
  'unknown-region',
  'invalid-model',
  'secret-like',
  'not-positive',
  'empty',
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
