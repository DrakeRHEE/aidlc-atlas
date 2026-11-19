// U44 fact drafts (nfr-design performance-design.md PD-3, logical-components.md LC-7a; review
// R-01): the draft helpers fact-pack.ts and org-pack.ts share, moved out of fact-pack.ts with their
// names and behaviour (U33 rules.md BR331.2, BR331.3, BR331.5; U43 BR438.1). Pure: no clock, no
// file system, no network (ESLint briefing pure block). fact-pack.ts re-exports what it exported
// before, so its importers see no change. The one new thing is that the totals helper takes its
// subject and, as an option, labels its in-progress and complete counts '<label>:<status>' (U44
// BR442.2: the organization totals; a space pack keeps one plain label for both, as before).
import type { Fact, FactKind, FactSubjectKind, FactUnit } from '../../../shared/contracts/index.ts';
import { termOf } from '../../../shared/glossary/term-of-source.ts';

/** BR331.2: the only source names a fact may carry. */
export const FACT_SOURCES = [
  'u3.directory.status',
  'u3.progress',
  'u4.aggregate.elapsedHours',
  'u4.aggregate.waitHours',
  'u4.timeline.stageDwellHours',
  // U44 (BR442.3): the longest wait of a space's in-progress intents (organization pack).
  'u4.timeline.waitMax',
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
  // U44 (BR442.3): the U43 blocked count of a space (organization pack).
  'u11.spaceStatus.blocked',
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

/** One anomaly of the scope: kind, severity and the evidence values that are not time. */
export interface AnomalyPackInput {
  readonly kind: string;
  readonly severity: string;
  readonly target: { readonly kind: FactSubjectKind; readonly label: string };
  readonly evidence: readonly { readonly value: number; readonly unit: FactUnit }[];
}

/** The totals of a scope (a space's intents, or every intent of the organization). */
export interface TotalsInput {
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
}

export type Draft = Omit<Fact, 'id'>;
export type Subject = Fact['subject'];

export function draft(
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

export const wholeHours = (hours: number): number => Math.max(0, Math.floor(hours));

export function costFacts(subject: Subject, cost: CostInput, centsSource: FactSource): Draft[] {
  const out: Draft[] = [];
  if (cost.cents !== null) out.push(draft('cost', subject, cost.cents, 'cents', centsSource));
  else if (cost.noInfoReason !== null) {
    out.push(draft('cost', subject, cost.noInfoReason, 'enum', 'u5.ledger.noInfoReason'));
  }
  out.push(draft('cost', subject, cost.hasUnpriced, 'none', 'u5.ledger.hasUnpriced'));
  return out;
}

export function decisionFacts(
  subject: Subject,
  d: { humanDecisions: number; aiReviews: number; changesRequested: number },
): Draft[] {
  return [
    draft('decisions', subject, d.humanDecisions, 'count', 'u4.events.humanDecisions'),
    draft('decisions', subject, d.aiReviews, 'count', 'u4.events.aiReviews'),
    draft('decisions', subject, d.changesRequested, 'count', 'u4.events.changesRequested'),
  ];
}

/** BR331.3: one anomaly is one group (kind, severity, its non-time evidence values). */
export function anomalyGroup(a: AnomalyPackInput): Draft[] {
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

/**
 * The totals facts of a subject. The trace state rides in the subject label (C55 has no name
 * field): "<label>:<state>"; U44 (BR442.2) `statusLabels` does the same for the two counts.
 */
export function totalFacts(subject: Subject, t: TotalsInput, statusLabels = false): Draft[] {
  const named = (part: string): Subject => ({
    kind: subject.kind,
    label: `${subject.label}:${part}`,
  });
  const status = (part: string): Subject => (statusLabels ? named(part) : subject);
  const out: Draft[] = [
    draft('intent-status', status('in-progress'), t.inProgress, 'count', 'u3.directory.status'),
    draft('intent-status', status('complete'), t.complete, 'count', 'u3.directory.status'),
    draft('elapsed', subject, wholeHours(t.elapsedHours), 'hours', 'u4.aggregate.elapsedHours'),
    draft('wait', subject, wholeHours(t.waitHours), 'hours', 'u4.aggregate.waitHours'),
    ...decisionFacts(subject, t),
    draft('cost', subject, t.totalCents, 'cents', 'u5.ledger.spaceTotalCents'),
    draft('cost', subject, t.hasUnpriced, 'none', 'u5.ledger.hasUnpriced'),
  ];
  for (const s of t.traceStates) {
    out.push(draft('trace', named(s.state), s.count, 'count', 'u9.trace.state'));
  }
  if (t.unresolvedLinks !== null) {
    out.push(
      draft('governance', subject, t.unresolvedLinks, 'count', 'u6.documents.unresolvedLinks'),
    );
  }
  return out;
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
