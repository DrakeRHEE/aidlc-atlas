// U33 FactPackBuilder (C55; rules.md BR331.1-BR331.7; scalability-design.md section 1;
// security-design.md SC-2). Pure: no clock, no file system, no network - the service passes the
// reference instant (asOfHour) and the values it gathered (ESLint briefing pure block).
//   - The input type has numbers, enum values and name texts only (intent label, stage name,
//     space name): there is no field for question, answer or document text, decision text,
//     deferred-backlog memo, display name, person id or person key (BR331.6).
//   - Every fact has a source from the fixed table (BR331.2); another name is a coding error.
//   - The candidate facts of a scope come in three layers - anomalies, totals, intent rows - and
//     the limit (space 150, intent 80) drops whole groups from the back: intent rows first (the
//     shortest wait first), then totals, then anomalies (BR331.3).
//   - Facts are sorted by (kind order, subject kind order, subject label, source, value text) and
//     numbered f-1, f-2, ... (BR331.5); the hash is the SHA-256 of the key-sorted JSON of
//     { schemaVersion, scope, stale, facts } (asOf is not in it).
//   - Name texts lose control and invisible format characters ([\p{Cc}\p{Cf}]) and are cut to
//     120 code points (BR331.6).
// U34 (rules.md BR341-BR349; nfr-design/security-design.md sections 2-4, logical-components.md
// LC2): the drafts keep the raw name texts through the limit; then privacy.ts cleans every name
// text once (BR342: kept characters only, unknown e-mails "-"), puts known people's names in as
// pseudonyms numbered after the limit (BR345.1, BR346) and closes them at 120 code points. The
// person facts are the last layer (BR344.3); the stale fields come from the input (BR349.1); the
// hash takes the pseudonym digest as `people` (BR345.1), which the pack itself never carries.
// The branching lives in privacy.ts: this file only calls it (NFR9.342 (a)).
import { createHash } from 'node:crypto';
import {
  FACT_KINDS,
  FACT_LIMITS,
  FACT_SUBJECT_KINDS,
  type BriefingScopeKind,
  type Fact,
  type FactKind,
  type FactPack,
  type FactSubjectKind,
  type FactUnit,
} from '../../../shared/contracts/index.ts';
import { termOf } from '../../../shared/glossary/term-of-source.ts';
import {
  cleanLabel as labelSegments,
  LABEL_MAX_CODE_POINTS,
  nameTableOf,
  personLayer,
  pseudonymDigest,
  renderLabel,
  type NameTable,
  type PeopleInput,
  type PseudonymEntry,
} from './privacy.ts';

/**
 * U34 (BR341.3): 1 -> 2, the pack carries person facts, pseudonyms and the stale fields. U43
 * (BR438.1): 2 -> 3, a fact of a glossary source carries its termId (the hash changes with it).
 */
export const FACT_PACK_SCHEMA_VERSION = 3;
export { LABEL_MAX_CODE_POINTS };

/** BR331.2: the only source names a fact may carry. */
export const FACT_SOURCES = [
  'u3.directory.status',
  'u3.progress',
  'u4.aggregate.elapsedHours',
  'u4.aggregate.waitHours',
  'u4.timeline.stageDwellHours',
  'u4.events.humanDecisions',
  'u4.events.aiReviews',
  'u4.events.changesRequested',
  // U34 (BR344.2): one person's human decisions (subject kind person, label '사람 N').
  'u4.events.humanDecisionsByPerson',
  'u5.ledger.intentCents',
  'u5.ledger.spaceTotalCents',
  'u5.ledger.hasUnpriced',
  'u5.ledger.noInfoReason',
  'u6.version.isOlder',
  'u6.documents.unresolvedLinks',
  'u9.trace.state',
  'u9.trace.frMet',
  'u9.trace.frTotal',
  'u9.trace.brokenCount',
  'u10.value.leverage',
  'u10.value.humanHours',
  'u10.value.totalHours',
  'u10.value.assurancePct',
  'u11.anomaly.kind',
  'u11.anomaly.severity',
  'u11.anomaly.evidence',
] as const;
export type FactSource = (typeof FACT_SOURCES)[number];
const SOURCE_SET: ReadonlySet<string> = new Set(FACT_SOURCES);

/** The enum values a string fact may carry (status groups, trace states, kinds, ...). */
const ENUM_VALUE = /^[a-z][a-z0-9-]{0,39}$/;

/** Thrown for a fact this builder must never make (a coding error, never a record value). */
export class FactPackError extends Error {
  constructor(what: 'source' | 'enum') {
    super(`fact pack: unknown ${what}`);
    this.name = 'FactPackError';
  }
}

export interface CostInput {
  /** Whole-life cents, null when the intent has no cost information. */
  readonly cents: number | null;
  readonly hasUnpriced: boolean;
  /** The U5 enum value when cents is null. */
  readonly noInfoReason: string | null;
}

export interface TraceInput {
  /** The U9 trace state enum, null when none is known. */
  readonly state: string | null;
  readonly frMet: number | null;
  readonly frTotal: number | null;
  readonly brokenCount: number;
}

export interface ValueInput {
  /** Leverage values are added only for a completed intent (BR331.4). */
  readonly leverage: number | null;
  readonly humanHours: number | null;
  readonly totalHours: number | null;
  /** The available assurance percentages (0-100). */
  readonly assurancePcts: readonly number[];
}

/** One intent of an intent scope (every time value recomputed at asOfHour by the service). */
export interface IntentPackInput {
  /** toStatusGroup of the status: in-progress, complete, archived or other. */
  readonly statusGroup: string;
  readonly currentStage: string | null;
  readonly doneStages: number | null;
  readonly totalStages: number | null;
  readonly elapsedHours: number;
  readonly waitHours: number;
  /** Hours the open run of the current stage has been running, null when none is open. */
  readonly stageDwellHours: number | null;
  readonly humanDecisions: number;
  readonly aiReviews: number;
  readonly changesRequested: number;
  readonly cost: CostInput;
  /** Any harness of the intent's project is older than the newest (null: unknown). */
  readonly versionOlder: boolean | null;
  readonly unresolvedLinks: number | null;
  readonly trace: TraceInput;
  readonly value: ValueInput | null;
}

/** One in-flight intent row of a space scope. */
export interface SpaceIntentRowInput {
  readonly label: string;
  readonly statusGroup: string;
  readonly currentStage: string | null;
  readonly waitHours: number;
  readonly stageDwellHours: number | null;
  readonly cost: CostInput;
}

/** The totals of a space scope. */
export interface SpacePackInput {
  readonly inProgress: number;
  readonly complete: number;
  readonly elapsedHours: number;
  readonly waitHours: number;
  readonly humanDecisions: number;
  readonly aiReviews: number;
  readonly changesRequested: number;
  readonly totalCents: number;
  readonly hasUnpriced: boolean;
  readonly traceStates: readonly { readonly state: string; readonly count: number }[];
  readonly unresolvedLinks: number | null;
  /** In-flight intents, the longest wait first (at most 15). */
  readonly rows: readonly SpaceIntentRowInput[];
}

/** One anomaly of the scope: kind, severity and the evidence values that are not time. */
export interface AnomalyPackInput {
  readonly kind: string;
  readonly severity: string;
  readonly target: { readonly kind: FactSubjectKind; readonly label: string };
  readonly evidence: readonly { readonly value: number; readonly unit: FactUnit }[];
}

/** U34: optional to the U33 input (the U33 tests give neither). */
interface PrivacyInput {
  /** BR344.1, BR346.1: the scope's human decisions by person and the name indexes. */
  readonly people?: PeopleInput;
  /** BR349.1: the earliest lastGoodAt of the scope project's stale sources (absent: fresh). */
  readonly staleAsOf?: string;
}

export type FactPackInput =
  | (PrivacyInput & {
      readonly scope: { readonly kind: 'intent'; readonly label: string };
      readonly asOfHour: string;
      readonly intent: IntentPackInput;
      readonly anomalies: readonly AnomalyPackInput[];
    })
  | (PrivacyInput & {
      readonly scope: { readonly kind: 'space'; readonly label: string };
      readonly asOfHour: string;
      readonly space: SpacePackInput;
      readonly anomalies: readonly AnomalyPackInput[];
    });

const NO_ONE: ReadonlySet<string> = new Set();

/** BR331.6 / BR342 (no known names): the cleaned name text, 120 code points at most. */
export function cleanLabel(text: string): string {
  return renderLabel(labelSegments(text, [], NO_ONE), new Map());
}

type Draft = Omit<Fact, 'id'>;
type Subject = Fact['subject'];

function draft(
  kind: FactKind,
  subject: Subject,
  value: number | boolean | string,
  unit: FactUnit,
  source: FactSource,
): Draft {
  if (!SOURCE_SET.has(source)) throw new FactPackError('source');
  if (typeof value === 'string' && !ENUM_VALUE.test(value)) throw new FactPackError('enum');
  // The raw label stays until nameTableOf closes it after the limit (U34, BR342.1 step 6).
  // U43 (BR438.1, BR438.2): a glossary source adds its term id; any other source adds nothing.
  const termId = termOf(source);
  return {
    kind,
    subject: { kind: subject.kind, label: subject.label },
    value,
    unit,
    source,
    stale: false,
    ...(termId === undefined ? {} : { termId }),
  };
}

const wholeHours = (hours: number): number => Math.max(0, Math.floor(hours));

function costFacts(subject: Subject, cost: CostInput, centsSource: FactSource): Draft[] {
  const out: Draft[] = [];
  if (cost.cents !== null) out.push(draft('cost', subject, cost.cents, 'cents', centsSource));
  else if (cost.noInfoReason !== null) {
    out.push(draft('cost', subject, cost.noInfoReason, 'enum', 'u5.ledger.noInfoReason'));
  }
  out.push(draft('cost', subject, cost.hasUnpriced, 'none', 'u5.ledger.hasUnpriced'));
  return out;
}

function dwellFact(stage: string | null, hours: number | null): Draft[] {
  if (stage === null || hours === null) return [];
  return [
    draft(
      'elapsed',
      { kind: 'stage', label: stage },
      wholeHours(hours),
      'hours',
      'u4.timeline.stageDwellHours',
    ),
  ];
}

function decisionFacts(
  subject: Subject,
  d: { humanDecisions: number; aiReviews: number; changesRequested: number },
): Draft[] {
  return [
    draft('decisions', subject, d.humanDecisions, 'count', 'u4.events.humanDecisions'),
    draft('decisions', subject, d.aiReviews, 'count', 'u4.events.aiReviews'),
    draft('decisions', subject, d.changesRequested, 'count', 'u4.events.changesRequested'),
  ];
}

function traceFacts(subject: Subject, trace: TraceInput): Draft[] {
  const out: Draft[] = [];
  if (trace.state !== null) {
    out.push(draft('trace', subject, trace.state, 'enum', 'u9.trace.state'));
  }
  if (trace.frMet !== null) {
    out.push(draft('trace', subject, trace.frMet, 'count', 'u9.trace.frMet'));
  }
  if (trace.frTotal !== null) {
    out.push(draft('trace', subject, trace.frTotal, 'count', 'u9.trace.frTotal'));
  }
  out.push(draft('trace', subject, trace.brokenCount, 'count', 'u9.trace.brokenCount'));
  return out;
}

function valueFacts(subject: Subject, value: ValueInput | null): Draft[] {
  if (value === null) return [];
  const out: Draft[] = [];
  if (value.leverage !== null) {
    out.push(draft('value', subject, value.leverage, 'multiplier', 'u10.value.leverage'));
  }
  if (value.humanHours !== null) {
    out.push(draft('value', subject, value.humanHours, 'hours', 'u10.value.humanHours'));
  }
  if (value.totalHours !== null) {
    out.push(draft('value', subject, value.totalHours, 'hours', 'u10.value.totalHours'));
  }
  for (const pct of value.assurancePcts) {
    out.push(draft('value', subject, pct, 'pct', 'u10.value.assurancePct'));
  }
  return out;
}

/** BR331.3: one anomaly is one group (kind, severity, its non-time evidence values). */
function anomalyGroup(a: AnomalyPackInput): Draft[] {
  const out = [
    draft('anomaly', a.target, a.kind, 'enum', 'u11.anomaly.kind'),
    draft('anomaly', a.target, a.severity, 'enum', 'u11.anomaly.severity'),
  ];
  for (const e of a.evidence) {
    if (e.unit === 'hours' || e.unit === 'days') continue;
    out.push(draft('anomaly', a.target, e.value, e.unit, 'u11.anomaly.evidence'));
  }
  return out;
}

function intentTotals(label: string, i: IntentPackInput): Draft[] {
  const subject: Subject = { kind: 'intent', label };
  const out: Draft[] = [
    draft('intent-status', subject, i.statusGroup, 'enum', 'u3.directory.status'),
  ];
  if (i.doneStages !== null) {
    out.push(draft('stage-progress', subject, i.doneStages, 'count', 'u3.progress'));
  }
  if (i.totalStages !== null) {
    out.push(draft('stage-progress', subject, i.totalStages, 'count', 'u3.progress'));
  }
  out.push(
    draft('elapsed', subject, wholeHours(i.elapsedHours), 'hours', 'u4.aggregate.elapsedHours'),
  );
  out.push(draft('wait', subject, wholeHours(i.waitHours), 'hours', 'u4.aggregate.waitHours'));
  out.push(...dwellFact(i.currentStage, i.stageDwellHours));
  out.push(...decisionFacts(subject, i));
  out.push(...costFacts(subject, i.cost, 'u5.ledger.intentCents'));
  if (i.versionOlder !== null) {
    out.push(draft('governance', subject, i.versionOlder, 'none', 'u6.version.isOlder'));
  }
  if (i.unresolvedLinks !== null) {
    out.push(
      draft('governance', subject, i.unresolvedLinks, 'count', 'u6.documents.unresolvedLinks'),
    );
  }
  out.push(...traceFacts(subject, i.trace));
  out.push(...valueFacts(subject, i.value));
  return out;
}

function spaceTotals(label: string, s: SpacePackInput): Draft[] {
  const subject: Subject = { kind: 'space', label };
  const out: Draft[] = [
    draft('intent-status', subject, s.inProgress, 'count', 'u3.directory.status'),
    draft('intent-status', subject, s.complete, 'count', 'u3.directory.status'),
    draft('elapsed', subject, wholeHours(s.elapsedHours), 'hours', 'u4.aggregate.elapsedHours'),
    draft('wait', subject, wholeHours(s.waitHours), 'hours', 'u4.aggregate.waitHours'),
    ...decisionFacts(subject, s),
    draft('cost', subject, s.totalCents, 'cents', 'u5.ledger.spaceTotalCents'),
    draft('cost', subject, s.hasUnpriced, 'none', 'u5.ledger.hasUnpriced'),
  ];
  // The state name rides in the subject label (C55 has no name field): "<space>:<state>".
  for (const t of s.traceStates) {
    out.push(
      draft(
        'trace',
        { kind: 'space', label: `${label}:${t.state}` },
        t.count,
        'count',
        'u9.trace.state',
      ),
    );
  }
  if (s.unresolvedLinks !== null) {
    out.push(
      draft('governance', subject, s.unresolvedLinks, 'count', 'u6.documents.unresolvedLinks'),
    );
  }
  return out;
}

function rowGroup(row: SpaceIntentRowInput): Draft[] {
  const subject: Subject = { kind: 'intent', label: row.label };
  return [
    draft('intent-status', subject, row.statusGroup, 'enum', 'u3.directory.status'),
    draft('wait', subject, wholeHours(row.waitHours), 'hours', 'u4.aggregate.waitHours'),
    ...dwellFact(row.currentStage, row.stageDwellHours),
    ...costFacts(subject, row.cost, 'u5.ledger.intentCents').slice(0, 1),
  ];
}

/**
 * BR331.3: keeps the layers in order (anomalies, totals, rows) and drops from the back until
 * the count fits. A row or an anomaly goes whole; totals go fact by fact (one group each).
 */
export function limitLayers(layers: readonly (readonly Draft[])[][], limit: number): Draft[] {
  const groups = layers.map((layer) => [...layer]);
  let count = groups.reduce((n, layer) => n + layer.reduce((m, g) => m + g.length, 0), 0);
  for (let l = groups.length - 1; l >= 0 && count > limit; l -= 1) {
    const layer = groups[l]!;
    while (layer.length > 0 && count > limit) count -= layer.pop()!.length;
  }
  return groups.flat(2);
}

const KIND_ORDER = new Map<string, number>(FACT_KINDS.map((k, i) => [k, i]));
const SUBJECT_ORDER = new Map<string, number>(FACT_SUBJECT_KINDS.map((k, i) => [k, i]));
const textCompare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const valueText = (v: Draft['value']): string => `${typeof v}:${String(v)}`;

/** BR331.5: the deterministic fact order. */
export function compareDrafts(a: Draft, b: Draft): number {
  return (
    KIND_ORDER.get(a.kind)! - KIND_ORDER.get(b.kind)! ||
    SUBJECT_ORDER.get(a.subject.kind)! - SUBJECT_ORDER.get(b.subject.kind)! ||
    textCompare(a.subject.label, b.subject.label) ||
    textCompare(a.source, b.source) ||
    textCompare(valueText(a.value), valueText(b.value))
  );
}

/** Key-sorted JSON (no spaces, numbers in the JSON default notation). */
export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => textCompare(a, b));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

const NO_PEOPLE_DIGEST = pseudonymDigest([]);

/**
 * BR331.5 + BR345.1 (U34): the pack hash (asOf left out) over the pack and `people`, the digest
 * of the person keys in pseudonym order - one hash, one mapping. `people` is never in the pack.
 */
export function packHashOf(pack: FactPack, people: string = NO_PEOPLE_DIGEST): string {
  const hashed = {
    schemaVersion: pack.schemaVersion,
    scope: pack.scope,
    stale: pack.stale,
    staleAsOf: pack.staleAsOf,
    facts: pack.facts,
    people,
  };
  return createHash('sha256').update(stableJson(hashed), 'utf8').digest('hex');
}

export interface BuiltPack {
  readonly pack: FactPack;
  readonly packHash: string;
  /** U34 (BR345.2): the pack's pseudonym table - server memory only, never sent or written. */
  readonly pseudonyms: readonly PseudonymEntry[];
  /** U34 (BR345.3, C51): how many pseudonyms the pack has. */
  readonly pseudonymCount: number;
}

/** U34: a draft's label closed by the name table, and the pack's stale flag (BR349.1). */
const closed = (d: Draft, names: NameTable, stale: boolean): Draft => ({
  ...d,
  subject: {
    kind: d.subject.kind,
    label:
      d.subject.kind === 'person' ? names.person(d.subject.label) : names.label(d.subject.label),
  },
  stale,
});

/** C55 the pack of one scope, sorted, numbered and hashed. */
export function buildFactPack(input: FactPackInput): BuiltPack {
  const anomalies = input.anomalies.map(anomalyGroup);
  const kind: BriefingScopeKind = input.scope.kind;
  const persons = personLayer(input.people, kind);
  const drafts =
    'intent' in input
      ? limitLayers(
          [anomalies, intentTotals(input.scope.label, input.intent).map((d) => [d]), persons],
          FACT_LIMITS.intent,
        )
      : limitLayers(
          [
            anomalies,
            spaceTotals(input.scope.label, input.space).map((d) => [d]),
            [...input.space.rows]
              .sort((a, b) => b.waitHours - a.waitHours || textCompare(a.label, b.label))
              .map(rowGroup),
            persons,
          ],
          FACT_LIMITS.space,
        );
  const isPerson = (d: Draft): boolean => d.subject.kind === 'person';
  const names = nameTableOf({
    labels: [input.scope.label, ...drafts.filter((d) => !isPerson(d)).map((d) => d.subject.label)],
    people: input.people,
    keptPersons: new Set(drafts.flatMap((d) => (isPerson(d) ? [d.subject.label] : []))),
  });
  const stale = input.staleAsOf !== undefined;
  const facts: Fact[] = drafts
    .map((d) => closed(d, names, stale))
    .sort(compareDrafts)
    .map((d, i) => ({ id: `f-${i + 1}`, ...d }));
  const pack: FactPack = {
    schemaVersion: FACT_PACK_SCHEMA_VERSION,
    scope: { kind, label: names.label(input.scope.label) },
    asOf: input.asOfHour,
    stale,
    ...(input.staleAsOf === undefined ? {} : { staleAsOf: input.staleAsOf }),
    facts,
  };
  return {
    pack,
    packHash: packHashOf(pack, names.digest),
    pseudonyms: names.entries,
    pseudonymCount: names.entries.length,
  };
}
