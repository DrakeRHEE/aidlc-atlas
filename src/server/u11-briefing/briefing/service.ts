// U33 BriefingService (C50, C52, C54; rules.md BR335, BR336, BR337; performance-design.md section 1;
// reliability-design.md sections 2-5; scalability-design.md sections 2-3; observability-design.md
// section 1; security-design.md SC-3, SC-4, SC-7). The unit's door: routes.ts uses only this.
//   GET state(scope, lang): 404 before any door -> off when briefings are off (no pack) -> a running
//     job of the same (scope, lang) answers generating with the job's own hash (no pack, NFR1.339)
//     -> otherwise the pack is built inside withStableSnapshot and the state is decided: failed
//     (this key's failure, 15 minutes), done (this key's entry), done + dataChanged (the newest
//     entry of the same scope and language), else ready.
//   POST generate(request): the check order 0-8 of functional-spec.md section 4.1 (0 and 1 are the
//     app hook and routes.ts). Right after the pack's await the job index is looked up again, and
//     from there to the registration there is no await, so two POSTs of one (scope, lang) start
//     one job (BR335.4). The job is registered synchronously, 202 goes out, and the port is called
//     on setImmediate; the watch timer is timeoutMs + 5 s (unref'd). A job ends only through the
//     synchronous finish(job, result), which acts only while the index still holds that job (a
//     late answer is dropped).
//   Cache: two memory slots (real, sample); a success goes into memory first and the real slot is
//     then written to briefings/ through one write queue (a failure keeps the entry in memory with
//     persisted false; the next success writes up to 20 of those again). Retention 30 days, 200
//     items, 20 MB - after start-up loading and after each write. startLoading() runs once right
//     after listen; requests wait for it at most 2 s.
//   Logs: the closed BriefingLog lines only - numbers, enum values, the first 8 key characters and
//     error names; never a scope key, a label, the pack, the instructions or the output.
//   U34 (rules.md BR345.2, BR347; nfr-design/logical-components.md LC4, security-design.md
//     section 5): every built pack's pseudonym table goes into an LRU of 400 by pack hash (a
//     build and a look-up both count as a use); the base name index of the U3 people is kept for
//     one (snapshotId, mappingVersion); every answer with a briefing turns '사람 N' / 'Person N'
//     back into names right after viewOf. Without its table an earlier briefing keeps its
//     pseudonyms and says so (pseudonymsKept). The table never reaches the disk, a log, the port
//     or the cache file - the entries keep the pseudonyms.
//   U35 (rules.md BR352.1, BR354, BR358.1; reliability-design.md RD-6; observability-design.md
//     OD-1): in real mode every request makes its model settings from the settings store's copy
//     (REAL_MODEL_LIMITS + profile, Region, model) and uses the real port; sample mode keeps the
//     fixed fake settings and port. The key's modelId comes from those settings, and a job keeps
//     the settings and the port it started with to its end, so the answer's model, the entry,
//     the cost and the log line agree even when the settings change meanwhile. A success stores
//     its estimated cost (BR354.1) in the version 2 entry and the answer; the job-done line adds
//     the token counts and the cost, also for a failure with usage (BR354.2) - never an error
//     name, a profile, a Region or a model id.
//   U44 (rules.md BR441, BR443.1, BR449.1; performance-design.md PD-1, PD-7; security-design.md
//     SD-1): the org scope is { kind: 'org' } - its place needs no look-up (key 'org' inside the
//     cache and job keys only; the answers carry no key and the label 'organization'), the key,
//     the request and the token estimate take the scope kind's version and instructions from
//     promptFor, and the org pack is memoised in one slot (orgPack). Every check, job, ledger,
//     consent, preview and sample rule is the same for every scope; the log lines too.
//   U45 (rules.md BR453.1-BR453.6; performance-design.md PD-1; security-design.md SD-3, SD-4;
//     reliability-design.md RD-3): both done branches of decide() add the diff from the previous
//     entry of the same (scope, lang) (diff.ts) - worked out in the same synchronous span, never
//     stored, the previous table read without renewing the LRU, no log line, and nothing when it
//     throws. Sample answers (sampleDone) never carry one.
import {
  BRIEFING_LANGS,
  FACT_KINDS,
  type BriefingBlockCode,
  type BriefingDiff,
  type BriefingEvidence,
  type BriefingFactCount,
  type BriefingFailureCode,
  type BriefingLang,
  type BriefingOutcome,
  type BriefingPreview,
  type BriefingRouting,
  type BriefingScopeKind,
  type BriefingScopeRef,
  type BriefingSentence,
  type BriefingState,
  type BriefingUsage,
  type BriefingView,
  type DataMode,
  type FactPack,
} from '../../../shared/contracts/index.ts';
import { termOf } from '../../../shared/glossary/term-of-source.ts';
import { errorFields } from '../../error-fields.ts';
import { HttpError } from '../../http/errors.ts';
import {
  lookupKey,
  withStableSnapshot,
  type Snapshot,
  type SnapshotStore,
} from '../../snapshot/index.ts';
import {
  CACHE_ENTRY_VERSION,
  decodeEntry,
  encodeEntry,
  type BriefingCacheEntry,
  type DiscardReason,
} from './cache-codec.ts';
import { consentStateOf, isOn, type BriefingControlsValue } from './consent-rules.ts';
import { briefingDiff, pickPrevious, type DiffEntry } from './diff.ts';
import { buildFactPack, FACT_PACK_SCHEMA_VERSION, type BuiltPack } from './fact-pack.ts';
import { safeErrorName } from './gateway-errors.ts';
import { fileNameOf, keyIdOf, scopeLangKeyOf, type BriefingKey } from './key.ts';
import { gatherMaterials, type BriefingDoors, type BriefingScope } from './materials.ts';
import { briefingModeOf } from './mode.ts';
import { estimateCostCents } from './model-prices.ts';
import { ORG_LABEL } from './org-pack.ts';
import type { BriefingPeopleAnswer } from './people-door.ts';
import {
  REAL_MODEL_LIMITS,
  type BriefingGenerateResult,
  type BriefingModelConfig,
  type BriefingModelPort,
  type BriefingModelUsage,
} from './port.ts';
import {
  buildNameMatcher,
  hasPseudonym,
  peopleIdentities,
  reverseText,
  type NameMatcher,
  type PseudonymEntry,
} from './privacy.ts';
import { OUTPUT_SCHEMA, promptFor } from './prompt.ts';
import {
  ORG_SCOPE_KEY,
  parseSampleFile,
  type SampleBriefing,
  type SampleFileReason,
} from './sample-briefings.ts';
import { DEFAULT_BRIEFING_SETTINGS, type BriefingSettingsValue } from './settings-rules.ts';
import { wasNotSent } from './usage-window.ts';
import { verifyBriefing, type ShapeRule, type VerifiedSentence } from './verify.ts';
import { dataTextOf, estimateTokens, toWireSchema } from './wire-request.ts';

/** reliability-design.md section 2: the watch time beyond the port's own limit. */
export const WATCH_EXTRA_MS = 5_000;
/** BR335.6: how long a failure stays. */
export const FAILED_KEEP_MS = 15 * 60_000;
/** scalability-design.md section 2: failure records kept at most. */
export const FAILED_KEEP_MAX = 500;
/** scalability-design.md section 3. */
export const BRIEFING_RETENTION_MS = 30 * 24 * 3_600_000;
export const BRIEFING_MAX_ITEMS = 200;
export const BRIEFING_MAX_TOTAL_BYTES = 20 * 1024 * 1024;
/** reliability-design.md section 5: the longest a request waits for start-up loading. */
export const LOAD_WAIT_MS = 2_000;
/** reliability-design.md section 4: entries written again after a later success. */
export const REWRITE_MAX = 20;
/** reliability-design.md section 2: the longest close() waits for the write queue. */
export const CLOSE_WAIT_MS = 2_000;
const RETRY_ATTEMPTS = 5;
/** BR345.2 (review R-07): pseudonym tables kept at most (twice BRIEFING_MAX_ITEMS). */
export const PSEUDONYM_TABLES_MAX = 400;

/** The pino methods this unit uses (U36: `error` for a ledger write failure; warn without it). */
export interface BriefingLogger {
  info(obj: object, msg: string): void;
  warn(obj: object, msg: string): void;
  debug(obj: object, msg: string): void;
  error?(obj: object, msg: string): void;
}

/** U36 (PD-1a): why a job ended before its call went out. */
export type BriefingAbortReason =
  'disabled' | 'consent' | 'recipient-changed' | 'mode-changed' | 'closed' | 'timeout';

/**
 * U36 (observability-design.md OD-1, NFR2.365): the fields of each new line, in order - the log
 * tests compare every line's keys with these lists. Numbers, enum values and error names only.
 */
export const BRIEFING_U36_LOG_FIELDS = {
  'briefing-blocked': ['event', 'scopeKind', 'lang', 'code'],
  'briefing-preview': ['event', 'scopeKind', 'lang', 'facts', 'estimatedInputTokens'],
  'briefing-consent-recorded': ['event', 'packSchemaVersion', 'routing'],
  'briefing-usage-write-failed': ['event', 'errorName', 'code'],
  'briefing-usage-reset': ['event', 'reason'],
  'briefing-usage-clock': ['event', 'pulled'],
  'briefing-send-aborted': ['event', 'scopeKind', 'lang', 'reason'],
  'briefing-samples-unreadable': ['event', 'reason'],
} as const;

/** observability-design.md section 1: the only log objects (SC-4). */
export type BriefingLog =
  | {
      readonly event: 'briefing-job-started';
      readonly scopeKind: BriefingScopeKind;
      readonly lang: BriefingLang;
      readonly facts: number;
      readonly key: string;
    }
  | {
      readonly event: 'briefing-job-done';
      readonly scopeKind: BriefingScopeKind;
      readonly lang: BriefingLang;
      readonly key: string;
      readonly result: 'done' | 'failed';
      readonly code: BriefingFailureCode | null;
      readonly dropped: number;
      readonly ms: number;
      /** U35 (OD-1, BR358.1): the answer's usage, null when the call gave none. */
      readonly inputTokens: number | null;
      readonly outputTokens: number | null;
      /** U35 (BR354): the estimate of that usage, null when there is none or no price. */
      readonly estimatedCostCents: number | null;
      /**
       * Build and Test loop-back 2: on an invalid-output line only, the shape rule the answer
       * broke (verify.ts SHAPE_RULES), null when the port itself gave invalid-output (no JSON,
       * another stop reason). A rule name only - never a text, value or id.
       */
      readonly shape?: ShapeRule | null;
    }
  | {
      readonly event: 'briefing-job-joined';
      readonly scopeKind: BriefingScopeKind;
      readonly lang: BriefingLang;
    }
  | {
      readonly event: 'briefing-cache-discarded';
      readonly reason: DiscardReason | 'too-large' | 'expired' | 'over-limit' | 'unreadable';
    }
  | {
      readonly event: 'briefing-cache-write-failed';
      readonly errorName: string | null;
      readonly errorCode: string | null;
    }
  | { readonly event: 'briefing-fake-enabled' }
  // U36 (OD-1): the eight new lines.
  | {
      readonly event: 'briefing-blocked';
      readonly scopeKind: BriefingScopeKind;
      readonly lang: BriefingLang;
      readonly code: BriefingBlockCode;
    }
  | {
      readonly event: 'briefing-preview';
      readonly scopeKind: BriefingScopeKind;
      readonly lang: BriefingLang;
      readonly facts: number;
      readonly estimatedInputTokens: number;
    }
  | {
      readonly event: 'briefing-consent-recorded';
      readonly packSchemaVersion: number;
      readonly routing: BriefingRouting;
    }
  | {
      readonly event: 'briefing-usage-write-failed';
      readonly errorName: string | null;
      readonly code: string | null;
    }
  | { readonly event: 'briefing-usage-reset'; readonly reason: 'broken' }
  | { readonly event: 'briefing-usage-clock'; readonly pulled: number }
  | {
      readonly event: 'briefing-send-aborted';
      readonly scopeKind: BriefingScopeKind;
      readonly lang: BriefingLang;
      readonly reason: BriefingAbortReason;
    }
  | {
      readonly event: 'briefing-samples-unreadable';
      readonly reason: SampleFileReason | 'read-failed' | 'bad-sample';
    };

/** The one place a line is written (one type, fixed levels). */
export function logBriefing(logger: BriefingLogger | undefined, line: BriefingLog): void {
  if (logger === undefined) return;
  switch (line.event) {
    case 'briefing-job-started':
    case 'briefing-blocked':
    case 'briefing-consent-recorded':
    case 'briefing-send-aborted':
      logger.info(line, line.event);
      return;
    case 'briefing-preview':
      logger.debug(line, line.event);
      return;
    case 'briefing-usage-write-failed':
      if (logger.error) logger.error(line, line.event);
      else logger.warn(line, line.event);
      return;
    case 'briefing-job-done':
      if (line.result === 'done') logger.info(line, line.event);
      else logger.warn(line, line.event);
      return;
    case 'briefing-job-joined':
      logger.debug(line, line.event);
      return;
    case 'briefing-cache-discarded':
      if (line.reason === 'expired' || line.reason === 'over-limit') logger.debug(line, line.event);
      else logger.warn(line, line.event);
      return;
    default:
      logger.warn(line, line.event);
  }
}

/**
 * U36 (LC-5): the count ledger as the service sees it (usage-ledger.ts UsageLedger; tests pass a
 * double that holds or fails the write).
 */
export interface BriefingLedger {
  usage(now: number, limit: number): BriefingUsage;
  reserve(now: number): number;
  release(token: number): void;
  persist(): Promise<void>;
}

/**
 * U36 (BR361.4, BR368.8; security-design.md SD-4): what replaces U33's fakeBriefingPolicy - the
 * test-only switch, the controls copy (switch, count limit, consent), the ledger and U7's text of
 * the sample file. With these the mode is briefingModeOf per request: sample mode answers the
 * fixed samples, the simulation and real mode run the controls.
 */
export interface BriefingControlOptions {
  readonly fakeFlag: boolean;
  readonly store: { current(): BriefingControlsValue };
  readonly ledger: BriefingLedger;
  readonly samples: Promise<string | null>;
}

/** The disk cache (app-settings/briefing-cache.ts) as this unit sees it (structural). */
export interface BriefingDiskCache {
  enabled(): boolean;
  list(): Promise<string[]>;
  load(
    name: string,
  ): Promise<
    | { readonly kind: 'none' }
    | { readonly kind: 'text'; readonly text: string; readonly bytes: number }
    | { readonly kind: 'too-large' }
  >;
  write(name: string, text: string, isCurrent: () => boolean): Promise<'written' | 'dropped'>;
  remove(name: string): Promise<void>;
  sweepTemp(): Promise<number>;
}

export interface TimerHandle {
  unref?(): unknown;
}

/** Injected time (tests run the watch time and the 15 minutes on a fake clock). */
export interface BriefingClock {
  now(): number;
  setTimer(fn: () => void, ms: number): TimerHandle;
  clearTimer(handle: TimerHandle): void;
  /** Runs fn after the current request answers (setImmediate). */
  defer(fn: () => void): void;
}

export const systemClock: BriefingClock = {
  now: () => Date.now(),
  setTimer: (fn, ms) => setTimeout(fn, ms),
  clearTimer: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
  defer: (fn) => {
    setImmediate(fn);
  },
};

export interface BriefingServiceOptions {
  readonly store: SnapshotStore;
  readonly doors: BriefingDoors;
  /** demo-guide.json anomalyAsOf (U7 through main.ts); null = readAt. */
  readonly sampleAsOf: Promise<string | null>;
  /** The sample-mode port and model settings (the e2e fake; U36's sample briefing). */
  readonly port: BriefingModelPort;
  readonly model: BriefingModelConfig;
  /**
   * U35 (BR352.1): the real-mode port and the settings copy the model settings come from; absent
   * = the port and model above in both modes (the U33 tests' setup).
   */
  readonly real?: {
    readonly port: BriefingModelPort;
    readonly settings: { current(): BriefingSettingsValue };
  };
  /**
   * U36: the controls of main.ts (BR361.4). Without them the service keeps the U33-U35 shape for
   * the earlier units' tests: `enabledFor` alone turns briefings on, with no consent, count or
   * sample (main.ts always passes the controls, so the app has one policy).
   */
  readonly controls?: BriefingControlOptions;
  /** SC-7: asked per request with the snapshot's data mode (without `controls` only). */
  readonly enabledFor?: (dataMode: DataMode) => boolean;
  /** The real-mode disk cache; null = memory only. */
  readonly disk: BriefingDiskCache | null;
  readonly logger?: BriefingLogger;
  readonly clock?: BriefingClock;
}

/** U44 (BR441.1, SD-1): `org` is the whole organization (no key; 'org' is its cache key). */
export type BriefingScopeQuery =
  | { readonly kind: 'org' }
  | { readonly kind: 'space'; readonly key: string }
  | { readonly kind: 'intent'; readonly key: string };

export interface BriefingRequestInput {
  readonly scope: BriefingScopeQuery;
  readonly lang: BriefingLang;
  readonly packHash: string;
  readonly regenerate: boolean;
}

export interface BriefingAnswer {
  readonly status: 200 | 202;
  readonly data: BriefingState;
  readonly snapshot: Snapshot;
}

export class BriefingNotFoundError extends HttpError {
  constructor() {
    super(404, 'NOT_FOUND');
  }
}

export class BriefingRetryError extends HttpError {
  constructor() {
    super(409, 'READ_IN_PROGRESS');
  }
}

export class BriefingConflictError extends HttpError {
  constructor(reason: 'pack-changed' | 'regenerate-not-needed') {
    super(409, 'CONFLICT', { reason });
  }
}

interface Entry {
  readonly keyId: string;
  readonly scopeLang: string;
  readonly data: BriefingCacheEntry;
  readonly bytes: number;
  readonly createdMs: number;
  persisted: boolean;
}

/** One memory slot (real or sample): entries by key id and the newest key per (scope, lang). */
interface Slot {
  readonly entries: Map<string, Entry>;
  readonly latest: Map<string, string>;
}

/** U45 (PD-1): what the previous look-up reads of a cache entry. */
const diffEntryOf = (e: Entry): DiffEntry => ({
  keyId: e.keyId,
  scopeLang: e.scopeLang,
  createdMs: e.createdMs,
  packHash: e.data.key.packHash,
  allDropped: e.data.briefing.allDropped,
});

/** U45 (PD-1): the slot's entries one by one, without copying the map into an array. */
function* diffEntriesOf(slot: Slot): Generator<DiffEntry> {
  for (const e of slot.entries.values()) yield diffEntryOf(e);
}

interface Job {
  readonly keyId: string;
  readonly scopeLang: string;
  readonly scopeKind: BriefingScopeKind;
  readonly lang: BriefingLang;
  readonly dataMode: DataMode;
  readonly token: number;
  readonly startedAt: number;
  readonly packHash: string;
  readonly pack: FactPack;
  readonly key: BriefingKey;
  /** U35 (RD-6): the settings and the port the job started with, kept to its end. */
  readonly model: BriefingModelConfig;
  readonly port: BriefingModelPort;
  readonly controller: AbortController;
  timer: TimerHandle | null;
  /**
   * U36 (PD-1, PD-1a): a controlled job's mode, the recipient it started with and its ledger
   * token (null for the U33-U35 setup without controls, which reserves nothing).
   */
  readonly controlled: {
    readonly mode: 'simulated' | 'real';
    readonly recipient: BriefingSettingsValue;
    readonly token: number;
  } | null;
}

/** U36: the request's policy - what the mode and the saved switch say (BR361.4). */
type Policy =
  | { readonly kind: 'off' }
  | { readonly kind: 'open' }
  | { readonly kind: 'sample' }
  | { readonly kind: 'controlled'; readonly mode: 'simulated' | 'real' };

/**
 * Review R-02: a policy as one comparable value - the controlled ones keep their mode, so a data
 * mode change between the simulation and real mode during the awaits is seen as a change.
 */
const policyKey = (p: Policy): string =>
  p.kind === 'controlled' ? `controlled:${p.mode}` : p.kind;

/** U36: what start() needs to register one job. */
interface StartParts {
  readonly key: BriefingKey;
  readonly keyId: string;
  readonly scopeLang: string;
  readonly built: BuiltPack;
  readonly dataMode: DataMode;
  readonly model: BriefingModelConfig;
  readonly controlled: Job['controlled'];
}

/** U36 (BR365.1 (8)-(10)): the checks' answer with the numbers every answer carries. */
interface Gate {
  readonly blocked: BriefingOutcome | null;
  readonly usage: BriefingUsage;
  readonly tokens: number;
}

/** U36 C51: the preview's data with the snapshot of its meta. */
export interface PreviewAnswer {
  readonly data: BriefingPreview;
  readonly snapshot: Snapshot;
}

/** C51 blocked: the code, and the limit of a token-limit (the card's warning names it). */
function previewBlockOf(outcome: BriefingOutcome): NonNullable<BriefingPreview['blocked']> {
  const code = outcome.code as BriefingBlockCode;
  return outcome.maxInputTokens === undefined
    ? { code }
    : { code, maxInputTokens: outcome.maxInputTokens };
}

/** BR368.2: the model name of a sample briefing. */
export const SAMPLE_MODEL = 'sample';

/** BR364.1: the preview is not used in sample mode (400 with the field `mode`). */
const modeInvalid = (): HttpError =>
  new HttpError(400, 'INVALID_INPUT', { fields: [{ field: 'mode', reason: 'invalid' }] });

/**
 * U36 (BR367.1, PD-2): the fixed part of every request - the instructions and the output shape.
 * U44 (PD-7): once per scope kind, as the org scope has its own instructions.
 */
const fixedTokens = new Map<BriefingScopeKind, number>();
function fixedTokensOf(kind: BriefingScopeKind): number {
  let known = fixedTokens.get(kind);
  if (known === undefined) {
    known =
      estimateTokens(promptFor(kind).instructions) +
      estimateTokens(JSON.stringify(toWireSchema(OUTPUT_SCHEMA)));
    fixedTokens.set(kind, known);
  }
  return known;
}

/** BR367.1: the estimate of the whole request - the fixed part and the data area. */
export function requestTokensOf(pack: FactPack, lang: BriefingLang): number {
  return fixedTokensOf(pack.scope.kind) + estimateTokens(dataTextOf(pack, lang));
}

/** C51 factCounts: FACT_KINDS order, kinds without facts left out. */
function factCountsOf(pack: FactPack): BriefingFactCount[] {
  return FACT_KINDS.map((kind) => ({
    kind,
    count: pack.facts.filter((f) => f.kind === kind).length,
  })).filter((row) => row.count > 0);
}

/** U35 (BR352.1): one call's model settings - the fixed real values with the saved settings. */
export function modelConfigOf(settings: BriefingSettingsValue): BriefingModelConfig {
  return {
    ...REAL_MODEL_LIMITS,
    modelId: settings.modelId,
    region: settings.region,
    profileName: settings.profileName,
  };
}

/** U35 (OD-1): the log numbers of a result's usage (null when there is none). */
function usageLogOf(usage: BriefingModelUsage | undefined, modelId: string) {
  if (usage === undefined) {
    return { inputTokens: null, outputTokens: null, estimatedCostCents: null };
  }
  return {
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
    estimatedCostCents: estimateCostCents(usage, modelId),
  };
}

interface Failure {
  readonly keyId: string;
  readonly code: BriefingFailureCode;
  readonly endedAt: number;
}

interface Place {
  readonly ref: { readonly kind: BriefingScopeKind; readonly key: string; readonly label: string };
}

const SLOT_OF: Readonly<Record<DataMode, 'real' | 'sample'>> = { real: 'real', demo: 'sample' };

/**
 * U43 (BR438.3): the evidence row of the answer gets the glossary term of its source here, when
 * the answer is made - the cache entry never holds it (the entry stays version 2).
 */
const evidenceView = (e: BriefingEvidence): BriefingEvidence => {
  const termId = termOf(e.source);
  return termId === undefined ? { ...e } : { ...e, termId };
};

const sentenceView = (s: VerifiedSentence): BriefingSentence => ({
  text: s.text,
  evidence: s.evidence.map(evidenceView),
});

/** U34 (BR347.1): a sentence with its text and evidence labels turned back into names. */
const revealed = (s: BriefingSentence, entries: readonly PseudonymEntry[]): BriefingSentence => ({
  text: reverseText(s.text, entries),
  evidence: s.evidence.map((e) => ({ ...e, label: reverseText(e.label, entries) })),
});

const sentencesOf = (v: BriefingView): BriefingSentence[] => [
  ...(v.summary === null ? [] : [v.summary]),
  ...v.items,
  ...v.anomalyNotes,
  ...v.nextDecisions,
];

/**
 * U34 (BR347.1-BR347.3): the view with names in place of its table's pseudonyms; without a table
 * the pseudonyms stay, marked pseudonymsKept when there is at least one (another pack's table is
 * never used - its numbers may name other people).
 */
export function revealView(
  view: BriefingView,
  entries: readonly PseudonymEntry[] | undefined,
): BriefingView {
  if (entries === undefined) {
    const kept = sentencesOf(view).some(
      (s) => hasPseudonym(s.text) || s.evidence.some((e) => hasPseudonym(e.label)),
    );
    return kept ? { ...view, pseudonymsKept: true } : view;
  }
  return {
    ...view,
    summary: view.summary === null ? null : revealed(view.summary, entries),
    items: view.items.map((s) => revealed(s, entries)),
    anomalyNotes: view.anomalyNotes.map((s) => revealed(s, entries)),
    nextDecisions: view.nextDecisions.map((s) => revealed(s, entries)),
  };
}

/** C50 BriefingView of a cache entry (the pseudonym reverse step is U34's revealView). */
export function viewOf(entry: BriefingCacheEntry): BriefingView {
  const b = entry.briefing;
  return {
    packHash: entry.key.packHash,
    generatedAt: entry.generatedAt,
    model: entry.model,
    asOf: entry.asOf,
    estimatedCostCents: entry.estimatedCostCents,
    inputTokens: entry.usage.inputTokens,
    outputTokens: entry.usage.outputTokens,
    summary: b.summary === null ? null : sentenceView(b.summary),
    verdict: b.verdict,
    items: b.items.map(sentenceView),
    anomalyNotes: b.anomalyNotes.map(sentenceView),
    nextDecisions: b.nextDecisions.map(sentenceView),
    droppedCount: b.droppedCount,
    allDropped: b.allDropped,
  };
}

/** U44 (BR441.2, BR441.3): the org scope's place - always there, so never a 404. */
const ORG_PLACE: Place = { ref: { kind: 'org', key: ORG_SCOPE_KEY, label: ORG_LABEL } };

/** BR441.2: the answer's scope - the org scope's key stays inside the cache and job keys. */
const scopeRefOf = (ref: Place['ref']): BriefingScopeRef =>
  ref.kind === 'org' ? { kind: ref.kind, label: ref.label } : { ...ref };

/**
 * U44 (PD-1): the org pack memo key - snapshot, mapping version, data mode and the reference
 * instant of that snapshot (sample instant or readAt), so a pack is built once per snapshot.
 */
const orgMemoKeyOf = (snapshot: Snapshot, mappingVersion: number, asOf: string): string =>
  JSON.stringify([snapshot.snapshotId, mappingVersion, snapshot.dataMode, asOf]);

/** The request's unfloored reference instant (the sample instant in sample data, else readAt). */
const asOfOf = (snapshot: Snapshot, sampleAsOf: string | null): string =>
  snapshot.dataMode === 'demo' && sampleAsOf !== null ? sampleAsOf : snapshot.readAt;

/** A scope key of this snapshot with its label; 404 otherwise (lookupKey, no door read). */
function placeOf(snapshot: Snapshot, scope: BriefingScopeQuery): Place {
  if (scope.kind === 'org') return ORG_PLACE;
  if (scope.kind === 'space') {
    const space = lookupKey(snapshot.index.spaceByKey, scope.key);
    if (space === undefined) throw new BriefingNotFoundError();
    return { ref: { kind: 'space', key: space.spaceKey, label: space.name } };
  }
  const intent = lookupKey(snapshot.index.intentByKey, scope.key);
  if (intent === undefined) throw new BriefingNotFoundError();
  return { ref: { kind: 'intent', key: intent.intentKey, label: intent.label } };
}

export class BriefingService {
  private readonly options: BriefingServiceOptions;
  private readonly clock: BriefingClock;
  private readonly slots: Record<'real' | 'sample', Slot> = {
    real: { entries: new Map(), latest: new Map() },
    sample: { entries: new Map(), latest: new Map() },
  };
  private readonly jobs = new Map<string, Job>();
  private readonly failures = new Map<string, Failure>();
  private nextToken = 1;
  private loading: Promise<void> | null = null;
  private diskOn: boolean;
  private closed = false;
  private queue: Promise<void> = Promise.resolve();
  /** How many packs were built (the "no pack while generating" tests). */
  packBuilds = 0;
  /** U34 (observability-design.md): how many base name indexes were built (memo tests). */
  matcherBuilds = 0;
  /** U34 (BR345.2): pseudonym tables by pack hash, least recently used first. */
  private readonly pseudonyms = new Map<string, readonly PseudonymEntry[]>();
  /** U34 (security-design.md section 3): the base name index of one people answer. */
  private baseIndex: {
    readonly snapshotId: string;
    readonly mappingVersion: number;
    readonly matcher: NameMatcher;
  } | null = null;

  /** U36 (BR368.2): the samples shown since start-up, by (scope, lang), with their pack hash. */
  private readonly shownSamples = new Map<string, string>();
  /** U36 (PD-5): the parsed sample file, made once on first use. */
  private samplesTable: Promise<ReadonlyMap<string, SampleBriefing>> | null = null;
  /** U44 (PD-1): the one org pack slot and the org builds running by memo key. */
  private orgMemo: { readonly key: string; readonly built: BuiltPack } | null = null;
  private readonly orgRunning = new Map<
    string,
    Promise<{ readonly built: BuiltPack; readonly made: string; readonly snapshotId: string }>
  >();

  constructor(options: BriefingServiceOptions) {
    this.options = options;
    this.clock = options.clock ?? systemClock;
    this.diskOn = options.disk !== null;
    // SC-7 (kept from U33's policy): one warn line when the test-only switch is on.
    if (options.controls?.fakeFlag === true) {
      logBriefing(options.logger, { event: 'briefing-fake-enabled' });
    }
  }

  /** The current snapshot, for the answer envelope's meta. */
  get snapshot(): Snapshot {
    return this.options.store.get();
  }

  /** How many jobs run now (tests). */
  get runningJobs(): number {
    return this.jobs.size;
  }

  /** Entries held in a slot (tests). */
  entryCount(slot: 'real' | 'sample'): number {
    return this.slots[slot].entries.size;
  }

  /** The current write queue (tests wait for disk writes). */
  idle(): Promise<void> {
    return this.queue;
  }

  /** U34: how many pseudonym tables are held (the LRU tests). */
  get pseudonymTableCount(): number {
    return this.pseudonyms.size;
  }

  /** U34 (BR345.2): the pack's table as the most recently used one; the oldest past 400 goes. */
  private keepPseudonyms(packHash: string, entries: readonly PseudonymEntry[]): void {
    this.pseudonyms.delete(packHash);
    this.pseudonyms.set(packHash, entries);
    while (this.pseudonyms.size > PSEUDONYM_TABLES_MAX) {
      this.pseudonyms.delete(this.pseudonyms.keys().next().value!);
    }
  }

  /** U34 (BR345.2): a look-up is a use too. */
  private pseudonymsOf(packHash: string): readonly PseudonymEntry[] | undefined {
    const entries = this.pseudonyms.get(packHash);
    if (entries !== undefined) this.keepPseudonyms(packHash, entries);
    return entries;
  }

  /**
   * U45 (SD-4, NFR2.455): the previous pack's table for the diff only - a plain read that leaves
   * the LRU order as it is, so old tables still go first.
   */
  private peekPseudonyms(packHash: string): readonly PseudonymEntry[] | undefined {
    return this.pseudonyms.get(packHash);
  }

  /** U34 (review R-01): the base name index, built again for a new snapshot or mapping version. */
  private readonly baseMatcherOf = (answer: BriefingPeopleAnswer): NameMatcher => {
    const held = this.baseIndex;
    if (
      held !== null &&
      held.snapshotId === answer.snapshotId &&
      held.mappingVersion === answer.mappingVersion
    ) {
      return held.matcher;
    }
    const matcher = buildNameMatcher(peopleIdentities(answer));
    this.matcherBuilds += 1;
    this.baseIndex = {
      snapshotId: answer.snapshotId,
      mappingVersion: answer.mappingVersion,
      matcher,
    };
    return matcher;
  };

  // ---- start-up and shutdown -------------------------------------------------------------

  /** Starts loading the disk cache once (not awaited by main.ts). */
  startLoading(): Promise<void> {
    // Review R-05: a loading that fails in an unexpected way turns the disk cache off and the
    // service goes on memory only (requests never wait on a rejected promise).
    this.loading ??= this.loadAll().catch(() => {
      this.diskOn = false;
      logBriefing(this.options.logger, { event: 'briefing-cache-discarded', reason: 'unreadable' });
    });
    return this.loading;
  }

  private async loadAll(): Promise<void> {
    const disk = this.options.disk;
    if (disk === null) return;
    let names: string[];
    try {
      await disk.sweepTemp();
      names = await disk.list();
    } catch {
      this.diskOn = false;
      logBriefing(this.options.logger, { event: 'briefing-cache-discarded', reason: 'unreadable' });
      return;
    }
    for (const name of names) await this.loadOne(disk, name);
    if (!disk.enabled()) this.diskOn = false;
    await this.prune('real');
  }

  private async loadOne(disk: BriefingDiskCache, name: string): Promise<void> {
    const discard = async (reason: DiscardReason | 'too-large' | 'unreadable') => {
      logBriefing(this.options.logger, { event: 'briefing-cache-discarded', reason });
      await disk.remove(name).catch(() => undefined);
    };
    let loaded;
    try {
      loaded = await disk.load(name);
    } catch {
      logBriefing(this.options.logger, { event: 'briefing-cache-discarded', reason: 'unreadable' });
      return;
    }
    if (loaded.kind === 'none') return;
    if (loaded.kind === 'too-large') {
      logBriefing(this.options.logger, { event: 'briefing-cache-discarded', reason: 'too-large' });
      return;
    }
    const decoded = decodeEntry(name, loaded.text);
    if (!decoded.ok) {
      await discard(decoded.reason);
      return;
    }
    const keyId = name.slice(0, -'.json'.length);
    // A request that did not wait for the loading may already have made this key: memory wins.
    if (this.slots.real.entries.has(keyId)) return;
    this.put('real', this.entryOf(keyId, decoded.entry, loaded.bytes, true));
  }

  /** Waits for `work`, at most `ms` (the timer is unref'd and cleared afterwards). */
  private async waitAtMost(work: Promise<void>, ms: number): Promise<void> {
    let release: () => void = () => undefined;
    const limit = new Promise<void>((resolve) => {
      release = resolve;
    });
    const handle = this.clock.setTimer(() => release(), ms);
    handle.unref?.();
    try {
      await Promise.race([work, limit]);
    } finally {
      this.clock.clearTimer(handle);
    }
  }

  /** Waits for start-up loading, at most LOAD_WAIT_MS. */
  private async loaded(): Promise<void> {
    if (this.loading === null) return;
    await this.waitAtMost(this.loading, LOAD_WAIT_MS);
  }

  /** Ends every running job without a result and waits for the write queue (at most 2 s). */
  async close(): Promise<void> {
    // Review R-06: a POST that was already past its awaits starts no job on a closed service.
    this.closed = true;
    for (const job of this.jobs.values()) {
      if (job.timer !== null) this.clock.clearTimer(job.timer);
      job.controller.abort();
    }
    this.jobs.clear();
    // U35 (RD-7): the ports end their clients after the jobs' signals were cut.
    this.options.port.close?.();
    this.options.real?.port.close?.();
    await this.waitAtMost(this.queue, CLOSE_WAIT_MS);
  }

  // ---- requests ---------------------------------------------------------------------------

  /** C50 GET /briefings (U36: sample mode answers the fixed samples, BR368.3; usage, BR365.3). */
  async state(scope: BriefingScopeQuery, lang: BriefingLang): Promise<BriefingAnswer> {
    const first = this.options.store.get();
    const place = placeOf(first, scope);
    const scopeLang = scopeLangKeyOf(place.ref.kind, place.ref.key, lang);
    const policy = this.policyOf(first.dataMode);
    if (policy.kind === 'sample') return this.sampleState(place, lang);
    if (policy.kind === 'off') return this.offAnswer(place, lang, first);
    const running = this.jobs.get(scopeLang);
    if (running !== undefined) {
      return this.counted(this.generatingAnswer(place, lang, running, 200, first), policy);
    }
    await this.loaded();
    const built = await this.buildPack(place);
    const snapshot = this.options.store.get();
    // Review R-04: the data mode may have changed during the awaits.
    const now = this.policyOf(snapshot.dataMode);
    if (now.kind === 'sample') return this.sampleState(place, lang);
    if (now.kind === 'off') return this.offAnswer(place, lang, snapshot);
    const again = this.jobs.get(scopeLang);
    if (again !== undefined) {
      return this.counted(this.generatingAnswer(place, lang, again, 200, snapshot), now);
    }
    const data = this.decide(place, lang, built, snapshot.dataMode);
    return this.counted({ status: 200, data, snapshot }, now);
  }

  /**
   * C52 POST /briefings (U36 BR365.1: the order of functional-spec.md section 4.1 with the sample
   * answer first and, for a controlled mode, the consent, count and token checks, then the ledger
   * reservation in the same synchronous stretch as the job registration).
   */
  async generate(request: BriefingRequestInput): Promise<BriefingAnswer> {
    const first = this.options.store.get();
    const place = placeOf(first, request.scope);
    const scopeLang = scopeLangKeyOf(place.ref.kind, place.ref.key, request.lang);
    const policy = this.policyOf(first.dataMode);
    if (policy.kind === 'sample') return this.sampleGenerate(place, request);
    if (policy.kind === 'off') return this.offAnswer(place, request.lang, first);
    const running = this.jobs.get(scopeLang);
    if (running !== undefined) {
      return this.counted(this.join(place, request.lang, running, first), policy);
    }
    await this.loaded();
    const built = await this.buildPack(place);
    // From here to the registration there is no await (review Major 1).
    const snapshot = this.options.store.get();
    // Review R-04: the data mode may have changed during the awaits.
    const now = this.policyOf(snapshot.dataMode);
    if (now.kind === 'off') return this.offAnswer(place, request.lang, snapshot);
    if (now.kind !== policy.kind || policyKey(now) !== policyKey(policy)) {
      throw new BriefingRetryError();
    }
    const again = this.jobs.get(scopeLang);
    if (again !== undefined) {
      return this.counted(this.join(place, request.lang, again, snapshot), now);
    }
    if (request.packHash !== built.packHash) throw new BriefingConflictError('pack-changed');
    const model = this.modelFor(snapshot.dataMode);
    const key = this.keyOf(place, request.lang, built.packHash, model);
    const keyId = keyIdOf(key);
    const slot = this.slots[SLOT_OF[snapshot.dataMode]];
    const entry = slot.entries.get(keyId);
    if (request.regenerate && entry !== undefined && !entry.data.briefing.allDropped) {
      throw new BriefingConflictError('regenerate-not-needed');
    }
    if (!request.regenerate && entry !== undefined) {
      const data = this.decide(place, request.lang, built, snapshot.dataMode);
      return this.counted({ status: 200, data, snapshot }, now);
    }
    if (this.closed) return this.offAnswer(place, request.lang, snapshot);
    const parts = { key, keyId, scopeLang, built, dataMode: snapshot.dataMode, model };
    if (now.kind === 'open') {
      const job = this.start({ ...parts, controlled: null });
      return this.generatingAnswer(place, request.lang, job, 202, snapshot);
    }
    return this.controlledStart(place, request.lang, parts, now.mode, snapshot);
  }

  /** BR365.1 (8)-(11): the three checks, then the ledger and the job in one synchronous step. */
  private controlledStart(
    place: Place,
    lang: BriefingLang,
    parts: Omit<StartParts, 'controlled'>,
    mode: 'simulated' | 'real',
    snapshot: Snapshot,
  ): BriefingAnswer {
    const gate = this.gateOf(parts.built, lang, parts.model);
    if (gate.blocked !== null) {
      logBriefing(this.options.logger, {
        event: 'briefing-blocked',
        scopeKind: place.ref.kind,
        lang,
        code: gate.blocked.code as BriefingBlockCode,
      });
      return this.blockedAnswer(place, lang, parts.built.packHash, gate, snapshot);
    }
    const token = this.options.controls!.ledger.reserve(this.clock.now());
    const recipient = this.recipientNow();
    const job = this.start({ ...parts, controlled: { mode, recipient, token } });
    const policy: Policy = { kind: 'controlled', mode };
    return this.counted(this.generatingAnswer(place, lang, job, 202, snapshot), policy);
  }

  /**
   * U36 C51 GET /briefings/preview (BR364.1, BR364.2; PD-2): the same checks as the POST in the
   * same order - sample mode 400, unknown scope 404, off, a running job, the pack, consent, count,
   * tokens - and the pack as it would be sent. It never counts, caches or calls the port.
   */
  async preview(scope: BriefingScopeQuery, lang: BriefingLang): Promise<PreviewAnswer> {
    const first = this.options.store.get();
    const policy = this.policyOf(first.dataMode);
    if (policy.kind === 'sample' || policy.kind === 'open') throw modeInvalid();
    const place = placeOf(first, scope);
    if (policy.kind === 'off') return this.previewStop(place, lang, first, { code: 'disabled' });
    const scopeLang = scopeLangKeyOf(place.ref.kind, place.ref.key, lang);
    if (this.jobs.has(scopeLang)) return this.previewStop(place, lang, first, 'running');
    const built = await this.buildPack(place);
    const snapshot = this.options.store.get();
    const now = this.policyOf(snapshot.dataMode);
    if (now.kind === 'off') return this.previewStop(place, lang, snapshot, { code: 'disabled' });
    if (now.kind !== policy.kind || policyKey(now) !== policyKey(policy)) {
      throw new BriefingRetryError();
    }
    if (this.jobs.has(scopeLang)) return this.previewStop(place, lang, snapshot, 'running');
    const model = this.modelFor(snapshot.dataMode);
    const gate = this.gateOf(built, lang, model);
    const data: BriefingPreview = {
      packHash: built.packHash,
      pack: built.pack,
      factCounts: factCountsOf(built.pack),
      pseudonymCount: built.pseudonymCount,
      estimatedInputTokens: gate.tokens,
      model: model.modelId,
      usage: gate.usage,
      ...(gate.blocked === null ? {} : { blocked: previewBlockOf(gate.blocked) }),
    };
    const base = { scopeKind: place.ref.kind, lang } as const;
    if (gate.blocked === null) {
      logBriefing(this.options.logger, {
        event: 'briefing-preview',
        ...base,
        facts: built.pack.facts.length,
        estimatedInputTokens: gate.tokens,
      });
    } else {
      logBriefing(this.options.logger, {
        event: 'briefing-blocked',
        ...base,
        code: data.blocked!.code,
      });
    }
    return { data, snapshot };
  }

  /** BR364.1: an answer that stops before the pack - off (blocked disabled) or a running job. */
  private previewStop(
    place: Place,
    lang: BriefingLang,
    snapshot: Snapshot,
    stop: { readonly code: 'disabled' } | 'running',
  ): PreviewAnswer {
    const job = this.jobs.get(scopeLangKeyOf(place.ref.kind, place.ref.key, lang));
    const data: BriefingPreview = {
      packHash: stop === 'running' ? job!.packHash : '',
      factCounts: [],
      pseudonymCount: 0,
      estimatedInputTokens: 0,
      model: this.modelFor(snapshot.dataMode).modelId,
      usage: this.usageNow(),
      ...(stop === 'running' ? { running: true } : { blocked: stop }),
    };
    if (stop !== 'running') {
      logBriefing(this.options.logger, {
        event: 'briefing-blocked',
        scopeKind: place.ref.kind,
        lang,
        code: 'disabled',
      });
    }
    return { data, snapshot };
  }

  // ---- U36 policy, checks and usage ---------------------------------------------------------

  /** BR361.4: the request's policy from its data mode and the saved switch. */
  private policyOf(dataMode: DataMode): Policy {
    const controls = this.options.controls;
    if (controls === undefined) {
      return this.options.enabledFor?.(dataMode) === true ? { kind: 'open' } : { kind: 'off' };
    }
    const mode = briefingModeOf({ dataMode, fakeFlag: controls.fakeFlag });
    if (mode === 'sample') return { kind: 'sample' };
    return isOn(controls.store.current(), this.recipientNow())
      ? { kind: 'controlled', mode }
      : { kind: 'off' };
  }

  /** The saved recipient (U35's settings copy; the defaults when there is none). */
  private recipientNow(): BriefingSettingsValue {
    return this.options.real?.settings.current() ?? DEFAULT_BRIEFING_SETTINGS;
  }

  /** BR366.1: the period count now (controlled modes only). */
  private usageNow(): BriefingUsage {
    const controls = this.options.controls!;
    return controls.ledger.usage(this.clock.now(), controls.store.current().periodLimit);
  }

  /** BR365.3: a controlled answer carries the period count. */
  private counted(answer: BriefingAnswer, policy: Policy): BriefingAnswer {
    if (policy.kind !== 'controlled') return answer;
    return { ...answer, data: { ...answer.data, usage: this.usageNow() } };
  }

  /** BR365.1 (8)-(10), BR364.1: consent, then the count, then the request's input tokens. */
  private gateOf(built: BuiltPack, lang: BriefingLang, model: BriefingModelConfig): Gate {
    const controls = this.options.controls!;
    const usage = this.usageNow();
    const tokens = requestTokensOf(built.pack, lang);
    const consent = consentStateOf(
      this.recipientNow(),
      controls.store.current().consent,
      FACT_PACK_SCHEMA_VERSION,
    );
    if (consent.state !== 'valid') return { blocked: { code: 'consent-required' }, usage, tokens };
    if (usage.used >= usage.limit) return { blocked: { code: 'count-limit' }, usage, tokens };
    if (tokens > model.maxInputTokens) {
      const blocked: BriefingOutcome = {
        code: 'token-limit',
        estimatedInputTokens: tokens,
        maxInputTokens: model.maxInputTokens,
      };
      return { blocked, usage, tokens };
    }
    return { blocked: null, usage, tokens };
  }

  /** BR365.2: blocked - not sent, not counted, not cached, never a failure record. */
  private blockedAnswer(
    place: Place,
    lang: BriefingLang,
    packHash: string,
    gate: Gate,
    snapshot: Snapshot,
  ): BriefingAnswer {
    return {
      status: 200,
      data: {
        ...this.base(place, lang),
        state: 'blocked',
        packHash,
        regenerateAllowed: false,
        outcome: gate.blocked!,
        usage: gate.usage,
      },
      snapshot,
    };
  }

  // ---- U36 sample mode (BR368.1-BR368.7) ------------------------------------------------------

  /** PD-5: the sample file parsed once; a file that gives nothing logs one warn line. */
  private samples(): Promise<ReadonlyMap<string, SampleBriefing>> {
    this.samplesTable ??= (this.options.controls?.samples ?? Promise.resolve(null)).then(
      (text) => this.parseSamples(text),
      () => this.parseSamples(null),
    );
    return this.samplesTable;
  }

  private parseSamples(text: string | null): ReadonlyMap<string, SampleBriefing> {
    const unreadable = (reason: SampleFileReason | 'read-failed' | 'bad-sample') =>
      logBriefing(this.options.logger, { event: 'briefing-samples-unreadable', reason });
    if (text === null) {
      unreadable('read-failed');
      return new Map();
    }
    const parsed = parseSampleFile(text);
    if (!parsed.ok) {
      unreadable(parsed.reason);
      return new Map();
    }
    if (parsed.dropped > 0) unreadable('bad-sample');
    return parsed.samples;
  }

  private sampleBase(place: Place, lang: BriefingLang) {
    return { scope: scopeRefOf(place.ref), lang, sample: true } as const;
  }

  /** BR368.3: done once shown, ready when the scope has a sample, off + sample otherwise. */
  private async sampleState(place: Place, lang: BriefingLang): Promise<BriefingAnswer> {
    const scopeLang = scopeLangKeyOf(place.ref.kind, place.ref.key, lang);
    const sample = (await this.samples()).get(scopeLang);
    if (sample === undefined) return this.noSampleAnswer(place, lang);
    const built = await this.buildPack(place);
    const snapshot = this.options.store.get();
    const base = { ...this.sampleBase(place, lang), packHash: built.packHash };
    if (this.shownSamples.get(scopeLang) === built.packHash) {
      return { status: 200, data: this.sampleDone(place, lang, built, sample), snapshot };
    }
    return { status: 200, data: { ...base, state: 'ready', regenerateAllowed: false }, snapshot };
  }

  /** BR368.2: the sample checked by the real verifier against the current demo pack. */
  private async sampleGenerate(
    place: Place,
    request: BriefingRequestInput,
  ): Promise<BriefingAnswer> {
    const scopeLang = scopeLangKeyOf(place.ref.kind, place.ref.key, request.lang);
    const sample = (await this.samples()).get(scopeLang);
    if (sample === undefined) return this.noSampleAnswer(place, request.lang);
    const built = await this.buildPack(place);
    const snapshot = this.options.store.get();
    if (this.policyOf(snapshot.dataMode).kind !== 'sample') throw new BriefingRetryError();
    if (request.packHash !== built.packHash) throw new BriefingConflictError('pack-changed');
    this.shownSamples.set(scopeLang, built.packHash);
    return { status: 200, data: this.sampleDone(place, request.lang, built, sample), snapshot };
  }

  private noSampleAnswer(place: Place, lang: BriefingLang): BriefingAnswer {
    const snapshot = this.options.store.get();
    return {
      status: 200,
      data: { ...this.sampleBase(place, lang), state: 'off', packHash: '' },
      snapshot,
    };
  }

  /** BR368.2, BR368.6: model 'sample', the demo reference time, zero tokens and cost. */
  private sampleDone(
    place: Place,
    lang: BriefingLang,
    built: BuiltPack,
    sample: SampleBriefing,
  ): BriefingState {
    const verified = verifyBriefing(built.pack, sample.output);
    const briefing = verified.ok
      ? verified.briefing
      : {
          summary: null,
          verdict: 'unclear' as const,
          items: [],
          anomalyNotes: [],
          nextDecisions: [],
          droppedCount: 0,
          allDropped: true,
        };
    const entry: BriefingCacheEntry = {
      version: CACHE_ENTRY_VERSION,
      key: this.keyOf(place, lang, built.packHash, { modelId: SAMPLE_MODEL }),
      generatedAt: built.pack.asOf,
      asOf: built.pack.asOf,
      model: SAMPLE_MODEL,
      usage: { inputTokens: 0, outputTokens: 0 },
      briefing,
      estimatedCostCents: 0,
    };
    return {
      ...this.sampleBase(place, lang),
      state: 'done',
      packHash: built.packHash,
      dataChanged: false,
      regenerateAllowed: false,
      briefing: revealView(viewOf(entry), built.pseudonyms),
    };
  }

  /** U35 (BR352.1): this request's model settings - from the settings copy in real mode. */
  private modelFor(dataMode: DataMode): BriefingModelConfig {
    const real = this.options.real;
    if (real === undefined || dataMode !== 'real') return this.options.model;
    return modelConfigOf(real.settings.current());
  }

  /** U35: the real port in real mode, the sample-mode port otherwise. */
  private portFor(dataMode: DataMode): BriefingModelPort {
    const real = this.options.real;
    return real !== undefined && dataMode === 'real' ? real.port : this.options.port;
  }

  private keyOf(
    place: Place,
    lang: BriefingLang,
    packHash: string,
    model: { readonly modelId: string },
  ): BriefingKey {
    return {
      scopeKind: place.ref.kind,
      scopeKey: place.ref.key,
      lang,
      packHash,
      modelId: model.modelId,
      // U44 (BR443.1): ORG_PROMPT_VERSION for the org scope, PROMPT_VERSION for the space and
      // intent scopes (u44-2 and u33-2 since Build and Test loop-back 2).
      promptVersion: promptFor(place.ref.kind).version,
    };
  }

  private async buildPack(place: Place): Promise<BuiltPack> {
    const sampleAsOf = await this.options.sampleAsOf;
    if (place.ref.kind === 'org') return this.orgPack(sampleAsOf);
    return (await this.freshPack(place, sampleAsOf)).built;
  }

  /**
   * One pack built from the doors inside withStableSnapshot, with the org memo key of the attempt
   * that passed its snapshot comparison (the people answer of that attempt gives its mapping
   * version: the name index is made only after the comparison).
   */
  private async freshPack(
    place: Place,
    sampleAsOf: string | null,
  ): Promise<{ readonly built: BuiltPack; readonly made: string; readonly snapshotId: string }> {
    const scope = { ...place.ref } as BriefingScope;
    let made = '';
    let snapshotId = '';
    const input = await withStableSnapshot(
      () => {
        const first = this.options.store.get();
        const asOf = asOfOf(first, sampleAsOf);
        return gatherMaterials(this.options.doors, this.options.store, {
          scope,
          asOf,
          baseMatcher: (answer) => {
            made = orgMemoKeyOf(first, answer.mappingVersion, asOf);
            snapshotId = first.snapshotId;
            return this.baseMatcherOf(answer);
          },
        });
      },
      { maxAttempts: RETRY_ATTEMPTS, exhausted: () => new BriefingRetryError() },
    );
    this.packBuilds += 1;
    const built = buildFactPack(input);
    this.keepPseudonyms(built.packHash, built.pseudonyms);
    return { built, made, snapshotId };
  }

  /**
   * U44 (PD-1): the org pack, built once per (snapshot, mapping version, data mode, reference
   * instant). The look-up key is the current one (the store and the people door); a build of the
   * same key that runs already is waited for. A build is kept only when the key of its passing
   * attempt is that key and its snapshot is still the current one, so a late build never takes
   * the slot of a newer key. A hit renews the pack's pseudonym table in the LRU (U34 BR345.2).
   */
  private async orgPack(sampleAsOf: string | null): Promise<BuiltPack> {
    const people = await this.options.doors.people();
    const now = this.options.store.get();
    const key = orgMemoKeyOf(now, people.mappingVersion, asOfOf(now, sampleAsOf));
    const held = this.orgMemo;
    if (held !== null && held.key === key) {
      this.keepPseudonyms(held.built.packHash, held.built.pseudonyms);
      return held.built;
    }
    let work = this.orgRunning.get(key);
    if (work === undefined) {
      const started = this.freshPack(ORG_PLACE, sampleAsOf);
      const forget = () => {
        if (this.orgRunning.get(key) === started) this.orgRunning.delete(key);
      };
      started.then(forget, forget);
      this.orgRunning.set(key, started);
      work = started;
    }
    const { built, made, snapshotId } = await work;
    if (made === key && this.options.store.get().snapshotId === snapshotId) {
      this.orgMemo = { key, built };
    }
    return built;
  }

  /** U44 (PD-1): forgets the org pack memo (cold-path tests). */
  clearMemo(): void {
    this.orgMemo = null;
  }

  private base(place: Place, lang: BriefingLang) {
    return { scope: scopeRefOf(place.ref), lang, sample: false } as const;
  }

  private offAnswer(place: Place, lang: BriefingLang, snapshot: Snapshot): BriefingAnswer {
    return {
      status: 200,
      data: { ...this.base(place, lang), state: 'off', packHash: '' },
      snapshot,
    };
  }

  private generatingAnswer(
    place: Place,
    lang: BriefingLang,
    job: Job,
    status: 200 | 202,
    snapshot: Snapshot,
  ): BriefingAnswer {
    return {
      status,
      data: {
        ...this.base(place, lang),
        state: 'generating',
        packHash: job.packHash,
        regenerateAllowed: false,
      },
      snapshot,
    };
  }

  private join(place: Place, lang: BriefingLang, job: Job, snapshot: Snapshot): BriefingAnswer {
    logBriefing(this.options.logger, {
      event: 'briefing-job-joined',
      scopeKind: job.scopeKind,
      lang,
    });
    return this.generatingAnswer(place, lang, job, 202, snapshot);
  }

  /** BR335.2: failed, done, done + dataChanged or ready for the current pack. */
  private decide(
    place: Place,
    lang: BriefingLang,
    built: BuiltPack,
    dataMode: DataMode,
  ): BriefingState {
    const key = this.keyOf(place, lang, built.packHash, this.modelFor(dataMode));
    const keyId = keyIdOf(key);
    const scopeLang = scopeLangKeyOf(place.ref.kind, place.ref.key, lang);
    const base = { ...this.base(place, lang), packHash: built.packHash };
    const failure = this.failureOf(scopeLang);
    if (failure !== null && failure.keyId === keyId) {
      return {
        ...base,
        state: 'failed',
        outcome: { code: failure.code },
        regenerateAllowed: false,
      };
    }
    const slot = this.slots[SLOT_OF[dataMode]];
    const current = slot.entries.get(keyId);
    if (current !== undefined) {
      return {
        ...base,
        state: 'done',
        dataChanged: false,
        regenerateAllowed: current.data.briefing.allDropped,
        briefing: this.shownView(slot, current, place),
      };
    }
    const latestId = slot.latest.get(scopeLang);
    const latest = latestId === undefined ? undefined : slot.entries.get(latestId);
    if (latest !== undefined) {
      return {
        ...base,
        state: 'done',
        dataChanged: true,
        regenerateAllowed: false,
        briefing: this.shownView(slot, latest, place),
      };
    }
    return { ...base, state: 'ready', regenerateAllowed: false };
  }

  /** U34 (BR347.1): the entry's view with names back, through its own pack's table only. */
  private reveal(entry: BriefingCacheEntry): BriefingView {
    return revealView(viewOf(entry), this.pseudonymsOf(entry.key.packHash));
  }

  /**
   * U45 (BR453.4, BR453.6; PD-1): the shown entry's view with the diff from the previous one when
   * there is a previous one - in the same synchronous span as decide(), so a prune of another
   * request never lands between the look-up and the reads.
   */
  private shownView(slot: Slot, shown: Entry, place: Place): BriefingView {
    const view = this.reveal(shown.data);
    const diff = view.allDropped ? null : this.diffFor(slot, shown, place, view);
    return diff === null ? view : { ...view, diff };
  }

  /**
   * U45 (PD-1, RD-3, SD-4): the previous entry by pickPrevious, its view with its own table read
   * without renewing the LRU, and briefingDiff - all in one try: whatever throws (a damaged
   * previous entry) means no diff and no log line; the answer stays 200.
   */
  private diffFor(slot: Slot, shown: Entry, place: Place, view: BriefingView): BriefingDiff | null {
    try {
      const picked = pickPrevious(diffEntriesOf(slot), diffEntryOf(shown));
      const previous = picked === null ? undefined : slot.entries.get(picked.keyId);
      if (previous === undefined) return null;
      const table = this.peekPseudonyms(previous.data.key.packHash);
      const before = revealView(viewOf(previous.data), table);
      return briefingDiff(
        view.items,
        before.items,
        place.ref.label,
        previous.data.generatedAt,
        table !== undefined,
      );
    } catch {
      return null;
    }
  }

  /** BR335.6: a failure of this (scope, lang) that is still kept (expired ones are dropped). */
  private failureOf(scopeLang: string): Failure | null {
    const failure = this.failures.get(scopeLang);
    if (failure === undefined) return null;
    if (this.clock.now() - failure.endedAt >= FAILED_KEEP_MS) {
      this.failures.delete(scopeLang);
      return null;
    }
    return failure;
  }

  // ---- jobs -------------------------------------------------------------------------------

  private start(parts: StartParts): Job {
    const job: Job = {
      keyId: parts.keyId,
      scopeLang: parts.scopeLang,
      scopeKind: parts.key.scopeKind,
      lang: parts.key.lang,
      dataMode: parts.dataMode,
      token: this.nextToken++,
      startedAt: this.clock.now(),
      packHash: parts.built.packHash,
      pack: parts.built.pack,
      key: parts.key,
      model: parts.model,
      port: this.portFor(parts.dataMode),
      controller: new AbortController(),
      timer: null,
      controlled: parts.controlled,
    };
    this.jobs.set(job.scopeLang, job);
    this.failures.delete(job.scopeLang);
    logBriefing(this.options.logger, {
      event: 'briefing-job-started',
      scopeKind: job.scopeKind,
      lang: job.lang,
      facts: job.pack.facts.length,
      key: job.keyId.slice(0, 8),
    });
    job.timer = this.clock.setTimer(() => {
      job.controller.abort();
      this.finish(job, { ok: false, code: 'timeout', errorName: null });
    }, job.model.timeoutMs + WATCH_EXTRA_MS);
    job.timer.unref?.();
    this.clock.defer(() => void (job.controlled === null ? this.call(job) : this.send(job)));
    return job;
  }

  /**
   * U36 PD-1 (12)-(14): after the 202 the ledger is written; then the switch, the consent, the
   * recipient and the mode are read once from the two copies in one tick and compared with what
   * the job started with; only then the port is called with the job's own settings.
   */
  private async send(job: Job): Promise<void> {
    const controlled = job.controlled!;
    const ledger = this.options.controls!.ledger;
    try {
      await ledger.persist();
    } catch (err) {
      // BR366.4 (RD-1): the count cannot be written, so nothing is sent; the joined requests see
      // the same failure through the job's end.
      ledger.release(controlled.token);
      this.logWriteFailed(err);
      this.finish(job, { ok: false, code: 'service-error', errorName: null });
      return;
    }
    if (this.jobs.get(job.scopeLang) !== job) {
      // PD-1a: the service closed or the watch time ran out while the ledger was written.
      await this.abortBeforeSend(job, this.closed ? 'closed' : 'timeout');
      return;
    }
    const reason = this.recheck(job);
    if (reason !== null) {
      await this.abortBeforeSend(job, reason);
      return;
    }
    await this.call(job);
  }

  /** PD-1 (13), SD-1: the one read of both copies against what the job started with. */
  private recheck(job: Job): BriefingAbortReason | null {
    const controlled = job.controlled!;
    const options = this.options.controls!;
    const dataMode = this.options.store.get().dataMode;
    const settings = this.recipientNow();
    const controls = options.store.current();
    if (briefingModeOf({ dataMode, fakeFlag: options.fakeFlag }) !== controlled.mode) {
      return 'mode-changed';
    }
    if (!isOn(controls, settings)) return 'disabled';
    const consent = consentStateOf(settings, controls.consent, FACT_PACK_SCHEMA_VERSION);
    if (consent.state !== 'valid') return 'consent';
    const before = controlled.recipient;
    const same =
      before.profileName === settings.profileName &&
      before.region === settings.region &&
      before.modelId === settings.modelId;
    return same ? null : 'recipient-changed';
  }

  /**
   * PD-1a: the one way a job ends before its call - the reservation leaves the ledger (written
   * again), the port is not called, the job leaves the index without a failure record (a timeout
   * already left its own), and one `briefing-send-aborted` line.
   */
  private async abortBeforeSend(job: Job, reason: BriefingAbortReason): Promise<void> {
    if (this.jobs.get(job.scopeLang) === job) {
      if (job.timer !== null) this.clock.clearTimer(job.timer);
      this.jobs.delete(job.scopeLang);
    }
    logBriefing(this.options.logger, {
      event: 'briefing-send-aborted',
      scopeKind: job.scopeKind,
      lang: job.lang,
      reason,
    });
    await this.releaseReservation(job);
  }

  /** BR366.3 (b), (c): a call that never went out leaves the ledger (written again). */
  private async releaseReservation(job: Job): Promise<void> {
    const ledger = this.options.controls!.ledger;
    ledger.release(job.controlled!.token);
    try {
      await ledger.persist();
    } catch (err) {
      // RD-1: the file keeps the one more count (more, never fewer).
      this.logWriteFailed(err);
    }
  }

  private logWriteFailed(err: unknown): void {
    logBriefing(this.options.logger, {
      event: 'briefing-usage-write-failed',
      errorName: safeErrorName(err),
      code: errorFields(err).code,
    });
  }

  private async call(job: Job): Promise<void> {
    if (this.jobs.get(job.scopeLang) !== job) return;
    let result: BriefingGenerateResult;
    try {
      result = await job.port.generate({
        ...job.model,
        instructions: promptFor(job.scopeKind).instructions,
        pack: job.pack,
        outputSchema: OUTPUT_SCHEMA,
        lang: job.lang,
        signal: job.controller.signal,
      });
    } catch (err) {
      result = { ok: false, code: 'service-error', errorName: errorFields(err).name };
    }
    this.finish(job, result);
    // SD-2 (BR366.3 (b)): the credentials wrapper, an empty profile and a client that did not load
    // never sent anything, so they leave the ledger; every other result counts.
    if (job.controlled !== null && !result.ok && wasNotSent(result)) {
      await this.releaseReservation(job);
    }
  }

  /** The one end of a job (synchronous): only while the index still holds this very job. */
  private finish(job: Job, result: BriefingGenerateResult): void {
    const held = this.jobs.get(job.scopeLang);
    if (held === undefined || held.token !== job.token) return;
    if (job.timer !== null) this.clock.clearTimer(job.timer);
    this.jobs.delete(job.scopeLang);
    const ms = Math.max(0, this.clock.now() - job.startedAt);
    // U35 (OD-1, BR354.2): the usage numbers and their estimate, a failure's too when it has usage.
    const numbers = usageLogOf(result.usage, job.model.modelId);
    const done = (code: BriefingFailureCode | null, dropped: number, shape: ShapeRule | null) =>
      logBriefing(this.options.logger, {
        event: 'briefing-job-done',
        scopeKind: job.scopeKind,
        lang: job.lang,
        key: job.keyId.slice(0, 8),
        result: code === null ? 'done' : 'failed',
        code,
        dropped,
        ms,
        ...numbers,
        // Build and Test loop-back 2: the one extra key, on invalid-output lines only.
        ...(code === 'invalid-output' ? { shape } : {}),
      });
    const verified = result.ok ? verifyBriefing(job.pack, result.output) : null;
    if (!result.ok || verified === null || !verified.ok) {
      const code: BriefingFailureCode = result.ok ? 'invalid-output' : result.code;
      this.recordFailure({ keyId: job.keyId, code, endedAt: this.clock.now() }, job.scopeLang);
      done(code, 0, verified !== null && !verified.ok ? verified.shape : null);
      return;
    }
    const entryData: BriefingCacheEntry = {
      version: CACHE_ENTRY_VERSION,
      key: job.key,
      generatedAt: new Date(this.clock.now()).toISOString(),
      asOf: job.pack.asOf,
      model: job.model.modelId,
      usage: { inputTokens: result.usage.inputTokens, outputTokens: result.usage.outputTokens },
      briefing: verified.briefing,
      // BR354.1: worked out once here, so the cache gives the same value later.
      estimatedCostCents: numbers.estimatedCostCents,
    };
    const slotName = SLOT_OF[job.dataMode];
    const entry = this.entryOf(job.keyId, entryData, null, false);
    this.put(slotName, entry);
    this.failures.delete(job.scopeLang);
    done(null, verified.briefing.droppedCount, null);
    // Review R-03: both memory slots keep their limits on every new entry, with or without disk;
    // the real slot's dropped files are deleted through the write queue when the disk is on.
    const removed = this.pruneMemory(slotName);
    if (slotName !== 'real') return;
    this.enqueueWrite(entry);
    this.enqueueRemove(removed);
  }

  private enqueueRemove(removed: readonly Entry[]): void {
    const disk = this.options.disk;
    if (disk === null || !this.diskOn || removed.length === 0) return;
    const next = this.queue.then(async () => {
      for (const entry of removed) {
        await disk.remove(fileNameOf(entry.keyId)).catch(() => undefined);
      }
    });
    this.queue = next.catch(() => undefined);
  }

  private recordFailure(failure: Failure, scopeLang: string): void {
    this.failures.delete(scopeLang);
    this.failures.set(scopeLang, failure);
    while (this.failures.size > FAILED_KEEP_MAX) {
      this.failures.delete(this.failures.keys().next().value!);
    }
  }

  // ---- memory index and disk --------------------------------------------------------------

  private entryOf(
    keyId: string,
    data: BriefingCacheEntry,
    bytes: number | null,
    persisted: boolean,
  ): Entry {
    return {
      keyId,
      scopeLang: scopeLangKeyOf(data.key.scopeKind, data.key.scopeKey, data.key.lang),
      data,
      bytes: bytes ?? Buffer.byteLength(encodeEntry(data), 'utf8'),
      createdMs: Date.parse(data.generatedAt),
      persisted,
    };
  }

  private put(slotName: 'real' | 'sample', entry: Entry): void {
    const slot = this.slots[slotName];
    slot.entries.set(entry.keyId, entry);
    const latestId = slot.latest.get(entry.scopeLang);
    const latest = latestId === undefined ? undefined : slot.entries.get(latestId);
    if (latest === undefined || latest.createdMs <= entry.createdMs) {
      slot.latest.set(entry.scopeLang, entry.keyId);
    }
  }

  private drop(slotName: 'real' | 'sample', entry: Entry): void {
    const slot = this.slots[slotName];
    slot.entries.delete(entry.keyId);
    if (slot.latest.get(entry.scopeLang) !== entry.keyId) return;
    let newest: Entry | null = null;
    for (const other of slot.entries.values()) {
      if (other.scopeLang !== entry.scopeLang) continue;
      if (newest === null || other.createdMs > newest.createdMs) newest = other;
    }
    if (newest === null) slot.latest.delete(entry.scopeLang);
    else slot.latest.set(entry.scopeLang, newest.keyId);
  }

  /** scalability-design.md section 3: expired, then over the count, then over the size. */
  private pruneMemory(slotName: 'real' | 'sample'): Entry[] {
    const slot = this.slots[slotName];
    const now = this.clock.now();
    const removed: Entry[] = [];
    const ordered = [...slot.entries.values()].sort((a, b) => a.createdMs - b.createdMs);
    let total = ordered.reduce((n, e) => n + e.bytes, 0);
    let count = ordered.length;
    for (const entry of ordered) {
      const expired = now - entry.createdMs > BRIEFING_RETENTION_MS;
      if (!expired && count <= BRIEFING_MAX_ITEMS && total <= BRIEFING_MAX_TOTAL_BYTES) break;
      this.drop(slotName, entry);
      removed.push(entry);
      count -= 1;
      total -= entry.bytes;
      logBriefing(this.options.logger, {
        event: 'briefing-cache-discarded',
        reason: expired ? 'expired' : 'over-limit',
      });
    }
    return removed;
  }

  private async prune(slotName: 'real' | 'sample'): Promise<void> {
    const removed = this.pruneMemory(slotName);
    const disk = this.options.disk;
    if (slotName !== 'real' || disk === null || !this.diskOn) return;
    for (const entry of removed) await disk.remove(fileNameOf(entry.keyId)).catch(() => undefined);
  }

  private enqueueWrite(entry: Entry): void {
    if (this.options.disk === null || !this.diskOn) return;
    const next = this.queue.then(() => this.writeEntry(entry));
    this.queue = next.catch(() => undefined);
  }

  private async writeOne(disk: BriefingDiskCache, entry: Entry): Promise<boolean> {
    const isCurrent = () => this.slots.real.entries.get(entry.keyId) === entry;
    if (!isCurrent()) return true;
    try {
      const written = await disk.write(fileNameOf(entry.keyId), encodeEntry(entry.data), isCurrent);
      if (written === 'written') entry.persisted = true;
      if (!disk.enabled()) this.diskOn = false;
      return true;
    } catch (err) {
      const fields = errorFields(err);
      logBriefing(this.options.logger, {
        event: 'briefing-cache-write-failed',
        errorName: fields.name,
        errorCode: fields.code,
      });
      entry.persisted = false;
      return false;
    }
  }

  private async writeEntry(entry: Entry): Promise<void> {
    const disk = this.options.disk;
    if (disk === null || !this.diskOn) return;
    if (!(await this.writeOne(disk, entry))) return;
    // reliability-design.md section 4: a success writes the earlier failed ones again (at most 20).
    const waiting = [...this.slots.real.entries.values()]
      .filter((e) => !e.persisted && e !== entry)
      .slice(0, REWRITE_MAX);
    for (const other of waiting) await this.writeOne(disk, other);
    await this.prune('real');
  }
}

/** routes.ts: the closed list of languages. */
export const LANGS: ReadonlySet<string> = new Set(BRIEFING_LANGS);
