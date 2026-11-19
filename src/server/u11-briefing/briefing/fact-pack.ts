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
// U44 (rules.md BR442; performance-design.md PD-3): the draft helpers moved to fact-drafts.ts
// (re-exported here with their names); an org input takes its layers from org-pack.ts, which
// keeps the totals out of the limit and gives the space labels' candidates to the one name table
// built here, then the space summaries with their final labels. This file only calls it.
import { createHash } from 'node:crypto';
import {
  FACT_KINDS,
  FACT_LIMITS,
  FACT_SUBJECT_KINDS,
  type BriefingScopeKind,
  type Fact,
  type FactPack,
} from '../../../shared/contracts/index.ts';
import {
  anomalyGroup,
  costFacts,
  decisionFacts,
  draft,
  limitLayers,
  totalFacts,
  wholeHours,
  type AnomalyPackInput,
  type CostInput,
  type Draft,
  type Subject,
  type TotalsInput,
} from './fact-drafts.ts';
import { orgDraftsOf, type OrgPackInput } from './org-pack.ts';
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

export {
  FACT_SOURCES,
  FactPackError,
  limitLayers,
  type AnomalyPackInput,
  type CostInput,
  type FactSource,
} from './fact-drafts.ts';

/**
 * U34 (BR341.3): 1 -> 2, the pack carries person facts, pseudonyms and the stale fields. U43
 * (BR438.1): 2 -> 3, a fact of a glossary source carries its termId (the hash changes with it).
 * U44 (BR442.7, Q4 A): still 3 - the org scope adds a subject kind and two source values only.
 */
export const FACT_PACK_SCHEMA_VERSION = 3;
export { LABEL_MAX_CODE_POINTS };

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
export interface SpacePackInput extends TotalsInput {
  /** In-flight intents, the longest wait first (at most 15). */
  readonly rows: readonly SpaceIntentRowInput[];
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
    })
  // U44 (BR442.1): the organization - totals, anomalies and space summaries, no person layer.
  | (PrivacyInput & {
      readonly scope: { readonly kind: 'org'; readonly label: string };
      readonly asOfHour: string;
      readonly org: OrgPackInput;
      readonly anomalies: readonly AnomalyPackInput[];
    });

const NO_ONE: ReadonlySet<string> = new Set();

/** BR331.6 / BR342 (no known names): the cleaned name text, 120 code points at most. */
export function cleanLabel(text: string): string {
  return renderLabel(labelSegments(text, [], NO_ONE), new Map());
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

function rowGroup(row: SpaceIntentRowInput): Draft[] {
  const subject: Subject = { kind: 'intent', label: row.label };
  return [
    draft('intent-status', subject, row.statusGroup, 'enum', 'u3.directory.status'),
    draft('wait', subject, wholeHours(row.waitHours), 'hours', 'u4.aggregate.waitHours'),
    ...dwellFact(row.currentStage, row.stageDwellHours),
    ...costFacts(subject, row.cost, 'u5.ledger.intentCents').slice(0, 1),
  ];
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

/** The space scope's layers in their limit order (anomalies, totals, rows, people). */
function spaceDrafts(
  label: string,
  space: SpacePackInput,
  anomalies: Draft[][],
  persons: Draft[][],
): Draft[] {
  const rows = [...space.rows]
    .sort((a, b) => b.waitHours - a.waitHours || textCompare(a.label, b.label))
    .map(rowGroup);
  const totals = totalFacts({ kind: 'space', label }, space).map((d) => [d]);
  return limitLayers([anomalies, totals, rows, persons], FACT_LIMITS.space);
}

/** C55 the pack of one scope, sorted, numbered and hashed. */
export function buildFactPack(input: FactPackInput): BuiltPack {
  const anomalies = input.anomalies.map(anomalyGroup);
  const kind: BriefingScopeKind = input.scope.kind;
  const persons = personLayer(input.people, kind);
  const org = 'org' in input ? orgDraftsOf(input.org, input.anomalies, FACT_LIMITS.org) : null;
  const drafts =
    'intent' in input
      ? limitLayers(
          [anomalies, intentTotals(input.scope.label, input.intent).map((d) => [d]), persons],
          FACT_LIMITS.intent,
        )
      : 'space' in input
        ? spaceDrafts(input.scope.label, input.space, anomalies, persons)
        : org!.drafts;
  const isPerson = (d: Draft): boolean => d.subject.kind === 'person';
  const names = nameTableOf({
    labels: [
      input.scope.label,
      ...drafts.filter((d) => !isPerson(d)).map((d) => d.subject.label),
      ...(org?.candidates ?? []),
    ],
    people: input.people,
    keptPersons: new Set(drafts.flatMap((d) => (isPerson(d) ? [d.subject.label] : []))),
  });
  const stale = input.staleAsOf !== undefined;
  // U44 (PD-3): the space summaries come already closed by the same table (final labels).
  const own = (org?.spaceDrafts((raw) => names.label(raw)) ?? []).map((d) => ({ ...d, stale }));
  const facts: Fact[] = [...drafts.map((d) => closed(d, names, stale)), ...own]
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
