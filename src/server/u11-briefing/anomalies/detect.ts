// U32 AnomalyDetector (C48; functional-design rules.md BR321.1-BR329.1; security-design.md SC-4).
// Pure: no clock, no file system, no network. The service gathers the values from the earlier
// units' doors into one AnomalyInput (the whole organization) and calls detectAnomalies once;
// the scopes are filtered from that one sorted list afterwards (scope.ts, BR322.2).
//   - Every threshold and severity bound is in the one table ANOMALY_RULES (Q2 A).
//   - Time kinds measure up to the reference instant `asOf` only (BR323.1): a time after it
//     counts as zero. Comparisons use the raw milliseconds, cents and counts; only the output
//     evidence is rounded (BR323.3).
//   - One run gives at most one time kind (BR324.1): an open run waiting for approval is
//     decision-pending, any other open run is stage-dwell, a finished run is human-wait.
//   - The id is the first 16 hex characters of SHA-256(kind|target kind|target key|origin key)
//     (BR323.2); two equal ids throw (the uniqueness invariant).
//   - Targets are space, intent or stage only (DetectedTarget): a person target cannot be built.
import { createHash } from 'node:crypto';
import {
  ANOMALY_KINDS,
  ANOMALY_SEVERITIES,
  dispositionKind,
  type Anomaly,
  type AnomalyEvidence,
  type AnomalyKind,
  type AnomalyOrigin,
  type AnomalySeverity,
} from '../../../shared/contracts/index.ts';

/** Q2 A: the thresholds and severity bounds of the eight kinds. */
export const ANOMALY_RULES = {
  stageDwell: { mediumDays: 3, highDays: 7 },
  humanWait: { lowHours: 24, mediumHours: 72 },
  changeRequests: { medium: 2, high: 3 },
  costSpike: { minIntents: 3, medium: 2, high: 4 },
  traceBreak: { low: 1, medium: 10 },
  unnamedApproval: { low: 1 },
  openFinding: { low: 1 },
  decisionPending: { mediumHours: 24, highHours: 72 },
} as const;

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

/** A closed human wait of a run (the decision that ended it is recorded). */
export interface WaitFacts {
  readonly start: string;
  readonly end: string;
}

/** One stage (or unit) run of an in-flight intent (entities.md RunFacts). */
export interface RunFacts {
  readonly stage: string;
  readonly unit: string | null;
  readonly startedAt: string | null;
  /** null = an open run. */
  readonly completedAt: string | null;
  readonly awaitingApproval: boolean;
  readonly awaitingSince: string | null;
  readonly closedWaits: readonly WaitFacts[];
}

/** The R count of one stage (or unit). */
export interface StageCount {
  readonly stage: string;
  readonly unit: string | null;
  readonly count: number;
}

/**
 * One recorded finding disposition of an approval event (BR321.7). `status` null = the
 * approval kept only the raw text (dispositionsRaw), so nothing is classified.
 */
export interface FindingFacts {
  readonly stage: string;
  readonly unit: string | null;
  readonly findingId: string;
  readonly status: string | null;
  readonly severity: string | null;
  readonly occurredAt: string;
  readonly eventId: string;
}

/** One in-flight intent (completed and archived intents never come in, BR322.1). */
export interface IntentFacts {
  readonly intentKey: string;
  readonly spaceKey: string;
  readonly label: string;
  /** The intent's state file inside its source (the approval-gate origin, BR321.8). */
  readonly stateLocation: string;
  readonly runs: readonly RunFacts[];
  readonly changeRequests: readonly StageCount[];
  /** Human approvals (A) without a named person (personBasis unresolved). */
  readonly unnamedApprovals: number;
  readonly findings: readonly FindingFacts[];
  /** null = no cost information (never zero). */
  readonly costCents: number | null;
  readonly costHasUnpriced: boolean;
  /** null = no trace records (never zero). */
  readonly brokenTraceLinks: number | null;
  /**
   * U31 (BR316.1, BR316.2): when the intent's source is stale, the instant its data stands for
   * (the source's lastGoodAt). Absent for a fresh source.
   */
  readonly staleAsOf?: string;
}

export interface DecisionRowFacts {
  readonly rowKey: string;
  readonly title: string;
  readonly location: string;
}

export interface SpaceFacts {
  readonly spaceKey: string;
  readonly label: string;
  readonly decisionRows: readonly DecisionRowFacts[];
  /** U31 (BR316.2): the stale source's lastGoodAt; absent for a fresh source. */
  readonly staleAsOf?: string;
}

export interface AnomalyInput {
  /** UTC ISO 8601 reference instant (BR323.1). */
  readonly asOf: string;
  readonly intents: readonly IntentFacts[];
  readonly spaces: readonly SpaceFacts[];
}

/** SC-4: the only target kinds this unit builds. */
export interface DetectedTarget {
  readonly kind: 'space' | 'intent' | 'stage';
  readonly key: string;
  readonly label: string;
  readonly intentKey?: string;
}

export interface DetectedAnomaly extends Anomaly {
  readonly target: DetectedTarget;
}

/** BR323.2: two judgements gave one id. The message names the kind only. */
export class AnomalyIdCollisionError extends Error {
  constructor(kind: AnomalyKind) {
    super(`two anomalies of kind ${kind} share one id`);
    this.name = 'AnomalyIdCollisionError';
  }
}

const round2 = (value: number): number => Math.round(value * 100) / 100;
const msOf = (iso: string | null): number | null => {
  if (iso === null) return null;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
};
const enc = encodeURIComponent;

/** BR323.2: the deterministic id. */
export function anomalyIdOf(kind: AnomalyKind, target: DetectedTarget, originKey: string): string {
  const text = `${kind}|${target.kind}|${target.key}|${originKey}`;
  return createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 16);
}

/** BR329.1: the stage target of an intent's stage (and unit). */
function stageTarget(intent: IntentFacts, stage: string, unit: string | null): DetectedTarget {
  const key = `${intent.intentKey}#${stage}${unit !== null ? `@${unit}` : ''}`;
  const label = `${intent.label} / ${stage}${unit !== null ? ` (${unit})` : ''}`;
  return { kind: 'stage', key, label, intentKey: intent.intentKey };
}

const intentTarget = (intent: IntentFacts): DetectedTarget => ({
  kind: 'intent',
  key: intent.intentKey,
  label: intent.label,
});

/** BR327.2: the in-app detail path (every piece encoded). */
function intentPath(intentKey: string, tab: string, stage?: string, unit?: string | null) {
  let path = `/intents/${enc(intentKey)}?tab=${tab}`;
  if (stage !== undefined) path += `&stage=${enc(stage)}`;
  if (unit !== undefined && unit !== null) path += `&unit=${enc(unit)}`;
  return path;
}

interface Draft {
  readonly kind: AnomalyKind;
  readonly severity: AnomalySeverity;
  readonly target: DetectedTarget;
  readonly evidence: readonly AnomalyEvidence[];
  readonly detailPath: string;
  readonly origin?: AnomalyOrigin;
  readonly originKey: string;
  /** U31 (BR316.2): set for a draft from a stale source. */
  readonly staleAsOf?: string;
}

/** U31 (BR316.2): the drafts of a stale target carry its source's lastGoodAt. */
const markStale = (drafts: readonly Draft[], staleAsOf: string | undefined): Draft[] =>
  staleAsOf === undefined ? [...drafts] : drafts.map((d) => ({ ...d, staleAsOf }));

/** The latest run of each target key, among the given runs (BR321.1, BR321.8). */
function latestByTarget(
  intent: IntentFacts,
  runs: readonly RunFacts[],
  since: (run: RunFacts) => number,
): Array<{ run: RunFacts; target: DetectedTarget }> {
  const picked = new Map<string, { run: RunFacts; target: DetectedTarget; at: number }>();
  for (const run of runs) {
    const target = stageTarget(intent, run.stage, run.unit);
    const at = since(run);
    const held = picked.get(target.key);
    if (held === undefined || at > held.at) picked.set(target.key, { run, target, at });
  }
  return [...picked.values()];
}

/** BR321.1: open runs not waiting for approval, at least three days in their stage. */
function stageDwell(intent: IntentFacts, open: readonly RunFacts[], asOf: number): Draft[] {
  const rule = ANOMALY_RULES.stageDwell;
  const out: Draft[] = [];
  const withStart = open.filter((r) => msOf(r.startedAt) !== null);
  for (const { run, target } of latestByTarget(intent, withStart, (r) => msOf(r.startedAt)!)) {
    const dwell = Math.max(0, asOf - msOf(run.startedAt)!);
    if (dwell < rule.mediumDays * DAY_MS) continue;
    out.push({
      kind: 'stage-dwell',
      severity: dwell >= rule.highDays * DAY_MS ? 'high' : 'medium',
      target,
      evidence: [
        {
          name: 'dwellDays',
          value: round2(dwell / DAY_MS),
          unit: 'days',
          threshold: rule.mediumDays,
        },
      ],
      detailPath: intentPath(intent.intentKey, 'timeline', run.stage, run.unit),
      originKey: '',
    });
  }
  return out;
}

/** BR321.8: every open run waiting for approval, whatever the time (low at least). */
function decisionPendingGates(
  intent: IntentFacts,
  waiting: readonly RunFacts[],
  asOf: number,
): Draft[] {
  const rule = ANOMALY_RULES.decisionPending;
  const sinceOf = (r: RunFacts): number => msOf(r.awaitingSince) ?? msOf(r.startedAt) ?? 0;
  return latestByTarget(intent, waiting, sinceOf).map(({ run, target }) => {
    const since = msOf(run.awaitingSince) ?? msOf(run.startedAt);
    const wait = since === null ? 0 : Math.max(0, asOf - since);
    const severity: AnomalySeverity =
      wait >= rule.highHours * HOUR_MS
        ? 'high'
        : wait >= rule.mediumHours * HOUR_MS
          ? 'medium'
          : 'low';
    return {
      kind: 'decision-pending',
      severity,
      target,
      evidence: [
        {
          name: 'waitHours',
          value: round2(wait / HOUR_MS),
          unit: 'hours',
          threshold: rule.mediumHours,
        },
      ],
      detailPath: intentPath(intent.intentKey, 'timeline', run.stage, run.unit),
      origin: { kind: 'approval-gate', location: intent.stateLocation },
      originKey: 'gate',
    };
  });
}

/** The closed waits of a run, each cut at asOf, in milliseconds. */
const waitsOf = (run: RunFacts, asOf: number): number[] =>
  run.closedWaits.map((w) => {
    const start = msOf(w.start);
    const end = msOf(w.end);
    if (start === null || end === null) return 0;
    return Math.max(0, Math.min(end, asOf) - start);
  });

/** BR321.2: finished runs whose longest closed wait is a day or more (one per target key). */
function humanWait(intent: IntentFacts, finished: readonly RunFacts[], asOf: number): Draft[] {
  const rule = ANOMALY_RULES.humanWait;
  const low = rule.lowHours * HOUR_MS;
  const byTarget = new Map<
    string,
    { run: RunFacts; target: DetectedTarget; max: number; long: number }
  >();
  for (const run of finished) {
    const target = stageTarget(intent, run.stage, run.unit);
    const waits = waitsOf(run, asOf);
    const max = Math.max(0, ...waits);
    const long = waits.filter((w) => w >= low).length;
    const held = byTarget.get(target.key);
    const total = (held?.long ?? 0) + long;
    if (held === undefined || max > held.max)
      byTarget.set(target.key, { run, target, max, long: total });
    else byTarget.set(target.key, { ...held, long: total });
  }
  const out: Draft[] = [];
  for (const { run, target, max, long } of byTarget.values()) {
    if (max < low) continue;
    out.push({
      kind: 'human-wait',
      severity: max >= rule.mediumHours * HOUR_MS ? 'medium' : 'low',
      target,
      evidence: [
        {
          name: 'waitHours',
          value: round2(max / HOUR_MS),
          unit: 'hours',
          threshold: rule.lowHours,
        },
        { name: 'longWaits', value: long, unit: 'count' },
      ],
      detailPath: intentPath(intent.intentKey, 'timeline', run.stage, run.unit),
      originKey: '',
    });
  }
  return out;
}

/** BR324.1: each run gives one time kind at most, by its state. */
function timeKinds(intent: IntentFacts, asOf: number): Draft[] {
  const open = intent.runs.filter((r) => r.completedAt === null);
  const finished = intent.runs.filter((r) => r.completedAt !== null);
  return [
    ...stageDwell(
      intent,
      open.filter((r) => !r.awaitingApproval),
      asOf,
    ),
    ...decisionPendingGates(
      intent,
      open.filter((r) => r.awaitingApproval),
      asOf,
    ),
    ...humanWait(intent, finished, asOf),
  ];
}

/** BR321.3: two or more change requests in one stage (unit). */
function repeatedChangeRequests(intent: IntentFacts): Draft[] {
  const rule = ANOMALY_RULES.changeRequests;
  const counts = new Map<string, { stage: string; unit: string | null; count: number }>();
  for (const c of intent.changeRequests) {
    const key = `${c.stage}@${c.unit ?? ''}`;
    const held = counts.get(key);
    counts.set(key, { stage: c.stage, unit: c.unit, count: (held?.count ?? 0) + c.count });
  }
  const out: Draft[] = [];
  for (const { stage, unit, count } of counts.values()) {
    if (count < rule.medium) continue;
    out.push({
      kind: 'repeated-change-request',
      severity: count >= rule.high ? 'high' : 'medium',
      target: stageTarget(intent, stage, unit),
      evidence: [{ name: 'changeRequests', value: count, unit: 'count', threshold: rule.medium }],
      detailPath: intentPath(intent.intentKey, 'decisions', stage),
      originKey: '',
    });
  }
  return out;
}

/** The integer median of sorted cents (an even count takes the floor of the middle two). */
export function medianCents(sorted: readonly number[]): number {
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid]!;
  return Math.floor((sorted[mid - 1]! + sorted[mid]!) / 2);
}

/** BR321.4: in-flight intents whose cost is at least twice their space's median. */
function costSpikes(intents: readonly IntentFacts[]): Draft[] {
  const rule = ANOMALY_RULES.costSpike;
  const bySpace = new Map<string, IntentFacts[]>();
  for (const i of intents) {
    if (i.costCents === null || i.costHasUnpriced) continue;
    const members = bySpace.get(i.spaceKey);
    if (members === undefined) bySpace.set(i.spaceKey, [i]);
    else members.push(i);
  }
  const out: Draft[] = [];
  for (const members of bySpace.values()) {
    if (members.length < rule.minIntents) continue;
    const median = medianCents(members.map((m) => m.costCents!).sort((a, b) => a - b));
    if (median === 0) continue;
    for (const intent of members) {
      const cents = intent.costCents!;
      if (cents < rule.medium * median) continue;
      out.push({
        kind: 'cost-spike',
        severity: cents >= rule.high * median ? 'high' : 'medium',
        target: intentTarget(intent),
        evidence: [
          { name: 'costCents', value: cents, unit: 'cents' },
          { name: 'spaceMedianCents', value: median, unit: 'cents' },
          {
            name: 'ratio',
            value: round2(cents / median),
            unit: 'multiplier',
            threshold: rule.medium,
          },
        ],
        detailPath: intentPath(intent.intentKey, 'summary'),
        originKey: '',
        ...(intent.staleAsOf !== undefined ? { staleAsOf: intent.staleAsOf } : {}),
      });
    }
  }
  return out;
}

/** BR321.5: broken trace links of an intent that has trace records. */
function traceBreak(intent: IntentFacts): Draft[] {
  const rule = ANOMALY_RULES.traceBreak;
  const broken = intent.brokenTraceLinks;
  if (broken === null || broken < rule.low) return [];
  return [
    {
      kind: 'trace-break',
      severity: broken >= rule.medium ? 'medium' : 'low',
      target: intentTarget(intent),
      evidence: [{ name: 'brokenLinks', value: broken, unit: 'count', threshold: rule.low }],
      detailPath: intentPath(intent.intentKey, 'trace'),
      originKey: '',
    },
  ];
}

/** BR321.6: human approvals without a named approver (one line per intent). */
function unnamedApproval(intent: IntentFacts): Draft[] {
  const rule = ANOMALY_RULES.unnamedApproval;
  if (intent.unnamedApprovals < rule.low) return [];
  return [
    {
      kind: 'unnamed-approval',
      severity: 'medium',
      target: intentTarget(intent),
      evidence: [
        {
          name: 'unnamedApprovals',
          value: intent.unnamedApprovals,
          unit: 'count',
          threshold: rule.low,
        },
      ],
      detailPath: intentPath(intent.intentKey, 'decisions'),
      originKey: '',
    },
  ];
}

/** BR321.7: the findings whose latest disposition is fix-requested or unclassified. */
export function openFindingsOf(findings: readonly FindingFacts[]): FindingFacts[] {
  const ordered = [...findings].sort((a, b) =>
    a.occurredAt !== b.occurredAt
      ? a.occurredAt < b.occurredAt
        ? -1
        : 1
      : a.eventId < b.eventId
        ? -1
        : a.eventId > b.eventId
          ? 1
          : 0,
  );
  const latest = new Map<string, FindingFacts>();
  for (const f of ordered) latest.set(`${f.stage}\u0000${f.unit ?? ''}\u0000${f.findingId}`, f);
  return [...latest.values()].filter((f) => {
    const kind = f.status === null ? null : dispositionKind(f.status);
    return kind === null || kind === 'fix-requested';
  });
}

function findingSeverity(open: readonly FindingFacts[]): AnomalySeverity {
  const levels = new Set(open.map((f) => (f.severity ?? '').trim().toLowerCase()));
  if (levels.has('critical')) return 'high';
  if (levels.has('major')) return 'medium';
  return 'low';
}

/** BR321.7: one line per intent with open findings. */
function openFinding(intent: IntentFacts): Draft[] {
  const open = openFindingsOf(intent.findings);
  if (open.length < ANOMALY_RULES.openFinding.low) return [];
  return [
    {
      kind: 'open-finding',
      severity: findingSeverity(open),
      target: intentTarget(intent),
      evidence: [
        {
          name: 'openFindings',
          value: open.length,
          unit: 'count',
          threshold: ANOMALY_RULES.openFinding.low,
        },
      ],
      detailPath: intentPath(intent.intentKey, 'decisions'),
      originKey: '',
    },
  ];
}

/** BR321.9: every "결정 필요" row of a space's deferred backlog. */
function decisionRows(space: SpaceFacts): Draft[] {
  return space.decisionRows.map((row) => ({
    kind: 'decision-pending',
    severity: 'medium',
    target: { kind: 'space', key: space.spaceKey, label: row.title },
    evidence: [{ name: 'decisionRows', value: 1, unit: 'count' }],
    detailPath: `/spaces/${enc(space.spaceKey)}`,
    origin: { kind: 'deferred-backlog', location: row.location },
    originKey: row.rowKey,
  }));
}

const SEVERITY_RANK = new Map<string, number>(ANOMALY_SEVERITIES.map((s, i) => [s, i]));
const KIND_RANK = new Map<string, number>(ANOMALY_KINDS.map((k, i) => [k, i]));
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** BR323.3: severity, kind (enum order), target key (code units), then id. */
export function compareAnomalies(a: Anomaly, b: Anomaly): number {
  return (
    (SEVERITY_RANK.get(a.severity) ?? 99) - (SEVERITY_RANK.get(b.severity) ?? 99) ||
    (KIND_RANK.get(a.kind) ?? 99) - (KIND_RANK.get(b.kind) ?? 99) ||
    byText(a.target.key, b.target.key) ||
    byText(a.anomalyId, b.anomalyId)
  );
}

function finish(draft: Draft): DetectedAnomaly {
  return {
    anomalyId: anomalyIdOf(draft.kind, draft.target, draft.originKey),
    kind: draft.kind,
    severity: draft.severity,
    target: draft.target,
    evidence: draft.evidence,
    detailPath: draft.detailPath,
    ...(draft.origin ? { origin: draft.origin } : {}),
    // U31 (BR316.2, C57): from a stale source - stale, with the instant its data stands for.
    stale: draft.staleAsOf !== undefined,
    ...(draft.staleAsOf !== undefined ? { staleAsOf: draft.staleAsOf } : {}),
  };
}

/**
 * U31 (BR316.1): the reference instant of one intent - the earlier of the whole list's instant
 * and its stale source's lastGoodAt, so a failed read never makes a wait look longer.
 */
function asOfOf(intent: IntentFacts, asOf: number): number {
  if (intent.staleAsOf === undefined) return asOf;
  const lastGood = msOf(intent.staleAsOf);
  return lastGood === null ? asOf : Math.min(asOf, lastGood);
}

/** The whole organization's anomalies, sorted (BR323.3); throws on an id collision. */
export function detectAnomalies(input: AnomalyInput): DetectedAnomaly[] {
  const asOf = msOf(input.asOf) ?? 0;
  const drafts: Draft[] = [];
  for (const intent of input.intents) {
    const own = [
      ...timeKinds(intent, asOfOf(intent, asOf)),
      ...repeatedChangeRequests(intent),
      ...traceBreak(intent),
      ...unnamedApproval(intent),
      ...openFinding(intent),
    ];
    drafts.push(...markStale(own, intent.staleAsOf));
  }
  drafts.push(...costSpikes(input.intents));
  for (const space of input.spaces) drafts.push(...markStale(decisionRows(space), space.staleAsOf));
  const list = drafts.map(finish).sort(compareAnomalies);
  const ids = new Set<string>();
  for (const a of list) {
    if (ids.has(a.anomalyId)) throw new AnomalyIdCollisionError(a.kind);
    ids.add(a.anomalyId);
  }
  return list;
}
