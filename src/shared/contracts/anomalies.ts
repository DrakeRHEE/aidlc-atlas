// C48 anomaly list (U32; contract-summary.md C48, functional-design entities.md, rules.md
// BR321-BR329). A new contract file: the existing contract files and their *_REQUIRED_FIELDS
// lists are untouched (NFR5.321). `counts` is the one optional field U32 adds to the C48 data
// (BR326.1). Shared by the server and the web UI; no runtime dependencies.
// The answer goes to the local screen only (127.0.0.1); nothing here is sent outside. There is
// no person field: a person target kind stays in the enum (removing it would break C48), but
// the server never builds one (security-design.md SC-4).

/** The eight kinds in their enum order (the sort order of BR323.3). */
export const ANOMALY_KINDS = [
  'stage-dwell',
  'human-wait',
  'repeated-change-request',
  'cost-spike',
  'trace-break',
  'unnamed-approval',
  'open-finding',
  'decision-pending',
] as const;
export type AnomalyKind = (typeof ANOMALY_KINDS)[number];

/** The severities, highest first (the sort order of BR323.3). */
export const ANOMALY_SEVERITIES = ['high', 'medium', 'low'] as const;
export type AnomalySeverity = (typeof ANOMALY_SEVERITIES)[number];

/** C48 target kinds as written in the contract (`person` is never produced, SC-4). */
export const ANOMALY_TARGET_KINDS = ['space', 'intent', 'stage', 'person'] as const;
export type AnomalyTargetKind = (typeof ANOMALY_TARGET_KINDS)[number];

export interface AnomalyTarget {
  readonly kind: AnomalyTargetKind;
  /** intentKey, intentKey#stage(@unit) or spaceKey (BR329.1). */
  readonly key: string;
  /** For the screen: the intent label, the space name or the deferred-backlog row title. */
  readonly label: string;
  /** The intent of a stage target. */
  readonly intentKey?: string;
}

/** The C48 evidence units. */
export const ANOMALY_EVIDENCE_UNITS = [
  'hours',
  'days',
  'cents',
  'count',
  'pct',
  'ratio',
  'multiplier',
] as const;
export type AnomalyEvidenceUnit = (typeof ANOMALY_EVIDENCE_UNITS)[number];

/** One number the judgement used (AC1.1.3); rounded only here, in the output (BR323.3). */
export interface AnomalyEvidence {
  /** A message key piece, e.g. waitHours. */
  readonly name: string;
  readonly value: number;
  readonly unit: AnomalyEvidenceUnit;
  readonly threshold?: number;
}

export type AnomalyOriginKind = 'approval-gate' | 'deferred-backlog';

/** decision-pending only: where the pending decision is recorded. */
export interface AnomalyOrigin {
  readonly kind: AnomalyOriginKind;
  /** A path inside the source (deferred-backlog: path#line). */
  readonly location: string;
}

export interface Anomaly {
  /** 16 hex characters, deterministic from the input (BR323.2, AC1.5.1). */
  readonly anomalyId: string;
  readonly kind: AnomalyKind;
  readonly severity: AnomalySeverity;
  readonly target: AnomalyTarget;
  readonly evidence: readonly AnomalyEvidence[];
  /** An in-app path (BR327.2). */
  readonly detailPath: string;
  readonly origin?: AnomalyOrigin;
  /** Always false in U32; U31 (C57) fills it. */
  readonly stale: boolean;
  readonly staleAsOf?: string;
}

export type AnomalyScopeKind = 'org' | 'space' | 'intent';

export interface AnomalyScopeRef {
  readonly kind: AnomalyScopeKind;
  /** Absent for the organization scope. */
  readonly key?: string;
  readonly label?: string;
}

/** The C48 read state: "0 found" and "could not read" are different (AC1.2.3, BR322.3). */
export const ANOMALY_READ_STATES = ['complete', 'partial', 'unreadable'] as const;
export type AnomalyReadState = (typeof ANOMALY_READ_STATES)[number];

/** BR326.1: the count line's numbers (all items, before the answer limit). */
export interface AnomalyCounts {
  readonly high: number;
  readonly medium: number;
  readonly low: number;
}

/** C48 data. `items` holds at most ANSWER_ITEMS_LIMIT rows; `total` and `counts` are whole. */
export interface AnomalyList {
  readonly scope: AnomalyScopeRef;
  readonly items: readonly Anomaly[];
  readonly total: number;
  readonly counts?: AnomalyCounts;
  readonly readState: AnomalyReadState;
}

/** U43 (C49, BR431.1, BR432.1): the three numbers of a team status card. */
export interface SpaceStatusCounts {
  readonly inProgress: number;
  readonly completed: number;
  /** In-progress intents with a medium or high approval wait or stage dwell (at most inProgress). */
  readonly blocked: number;
}

/** U43 (C49): one space of GET /api/v1/anomalies/spaces. */
export interface SpaceStatus {
  readonly spaceKey: string;
  readonly label: string;
  readonly counts: SpaceStatusCounts;
  /** The space's first anomaly in the C48 order (BR433.1), null when there is none. */
  readonly top: Anomaly | null;
  /** A source of the space's project is shown with its last good data (BR435.3). */
  readonly stale: boolean;
}

/** U43 (C49) data: every space, the most urgent first (BR434.1). */
export interface SpaceStatusList {
  readonly items: readonly SpaceStatus[];
}

/** performance-design.md section 4: rows one answer carries (the highest first). */
export const ANSWER_ITEMS_LIMIT = 500;

/** Field names the contract requires (contract tests; NFR5.321). */
export const ANOMALY_REQUIRED_FIELDS = {
  AnomalyList: ['scope', 'items', 'total', 'readState'],
  Anomaly: ['anomalyId', 'kind', 'severity', 'target', 'evidence', 'detailPath', 'stale'],
  AnomalyTarget: ['kind', 'key', 'label'],
  AnomalyEvidence: ['name', 'value', 'unit'],
  AnomalyScopeRef: ['kind'],
} as const satisfies {
  AnomalyList: readonly (keyof AnomalyList)[];
  Anomaly: readonly (keyof Anomaly)[];
  AnomalyTarget: readonly (keyof AnomalyTarget)[];
  AnomalyEvidence: readonly (keyof AnomalyEvidence)[];
  AnomalyScopeRef: readonly (keyof AnomalyScopeRef)[];
};
