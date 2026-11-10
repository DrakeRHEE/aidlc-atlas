// U9 requirement traceability shapes (contract-summary.md C15 trace view, C16 trace nodes, C17
// trace list; functional-design entities.md TraceNode, CoverageGauge, TraceListRow). Shared by
// the server and the web UI; no runtime dependencies. Record texts travel as plain strings and
// the screens draw them as text only (NFR2.34).

/** C15 TraceNodeView.kind values. */
export const TRACE_NODE_KINDS = [
  'fr',
  'sub-fr',
  'story',
  'component',
  'unit',
  'ac',
  'br',
  'nfr',
  'nfr-detail',
  'verdict',
  'file',
  'group',
] as const;
export type TraceNodeKind = (typeof TRACE_NODE_KINDS)[number];

/** C15 TraceNodeView.status values: chain statuses, then verdict statuses. */
export const TRACE_NODE_STATUSES = [
  'linked',
  'partial',
  'broken',
  'deferred',
  'not-applicable',
  'cannot-judge',
  'in-progress',
  'unknown',
  'unit-not-found',
  'met',
  'not-met',
  'unverified',
] as const;
export type TraceNodeStatus = (typeof TRACE_NODE_STATUSES)[number];

/** C15 TraceReadReason: the ReadIssueReason values a trace read can give (C18). */
export const TRACE_READ_REASONS = [
  'unreadable-file',
  'unsafe-path',
  'broken-line',
  'too-large',
  'invalid-json',
  'matrix-row-shape',
  'too-many-files',
] as const;
export type TraceReadReason = (typeof TRACE_READ_REASONS)[number];

export type TraceFileKind = 'code' | 'test' | 'other';

/**
 * C38 TraceState (U20, FR7.3): the one derived judgement over values the index already holds.
 * C46 (U26, FR6.2): `before-tracing` is an added enum value - a completed intent with trace
 * records but no unit code-generation traceability file. The existing values keep their meaning.
 */
export const TRACE_STATES = ['traced', 'not-yet', 'none', 'before-tracing'] as const;
export type TraceState = (typeof TRACE_STATES)[number];

/** The three end groups of the roots (BR91.5, BR91.10). */
export const TRACE_GROUP_IDS = ['team-targets', 'orphan-nfr-detail', 'unknown-story-ac'] as const;
export type TraceGroupId = (typeof TRACE_GROUP_IDS)[number];

/** Common text limits (contract-summary.md 공통 정의); longer texts are cut, truncated true. */
export const TRACE_TEXT_LIMITS = { label: 500, upstreamId: 200, statusDetail: 300 } as const;

/** Children rule (FR1.4, BR91.10): all up to 200, otherwise pages of 100. */
export const TRACE_CHILDREN_ALL = 200;
export const TRACE_CHILDREN_PAGE = 100;

/** C16 nodePath: at most 512 characters, and this grammar (contract-summary.md C16). */
export const MAX_NODE_PATH_LENGTH = 512;
export const NODE_PATH_REGEX =
  /^(h:[A-Za-z0-9_-]{43}|[a-z-]+:[A-Za-z0-9%._~-]+(@[A-Za-z0-9%._~-]+)?(\/[a-z-]+:[A-Za-z0-9%._~-]+(@[A-Za-z0-9%._~-]+)?)*)$/;
/** The same grammar as a JSON schema pattern (the route's querystring schema). */
export const NODE_PATH_PATTERN = NODE_PATH_REGEX.source;

/** FR gauge (FR1.3): numerator = linked to code or tests, denominator = all - N/A - cannot judge. */
export interface FrGauge {
  readonly numerator: number;
  readonly denominator: number;
  readonly notApplicable: number;
  readonly cannotJudge: number;
  readonly inProgress: number;
  readonly broken: number;
}

/** NFR gauge (FR1.3): numerator = Met rows, denominator = every verdict row read. */
export interface NfrGauge {
  readonly numerator: number;
  readonly denominator: number;
  readonly notMet: number;
  readonly unverified: number;
  readonly notApplicable: number;
  readonly unknown: number;
}

export interface TraceGauges {
  readonly topFr: FrGauge;
  readonly subFr: FrGauge;
  readonly nfr: NfrGauge;
}

export interface TraceRollup {
  readonly numerator: number;
  readonly denominator: number;
}

/** C15 TraceNodeView: one row of the trace tree. */
export interface TraceNodeView {
  readonly nodePath: string;
  readonly kind: TraceNodeKind;
  readonly upstreamId: string | null;
  readonly label: string;
  readonly truncated: boolean;
  readonly status: TraceNodeStatus;
  readonly statusDetail: string | null;
  readonly unitName: string | null;
  readonly fileKind: TraceFileKind | null;
  readonly childCount: number;
  readonly rollup: TraceRollup | null;
  /** Set when children were cut: the offset of the next page (C16), otherwise null. */
  readonly nextOffset: number | null;
  /** C15 roots only: the first level below (one level). */
  readonly children?: readonly TraceNodeView[];
}

export interface TraceReadIssueView {
  /** Relative to the intent record folder. */
  readonly filePath: string;
  readonly line: number | null;
  readonly reason: TraceReadReason;
}

/** C15 data. */
export interface TraceView {
  readonly intentKey: string;
  readonly hasTrace: boolean;
  readonly gauges: TraceGauges;
  /** Added by U9 code generation (BR93.1, BR93.3): distinct broken record links. */
  readonly brokenCount: number;
  readonly readIssueCount: number;
  /** The first 200 issues. */
  readonly readIssues: readonly TraceReadIssueView[];
  readonly readIssuesTruncated: boolean;
  readonly unknownValueCount: number;
  readonly roots: readonly TraceNodeView[];
  /** C38 (U20): optional in the contract; the server always fills it. TRACE_REQUIRED_FIELDS unchanged. */
  readonly traceState?: TraceState;
}

/** C16 data. */
export interface TraceNodesData {
  readonly nodePath: string;
  readonly children: readonly TraceNodeView[];
  readonly total: number;
  readonly nextOffset: number | null;
}

/** C17 data row. Rows without trace records carry no gauges. */
export interface TraceListRow {
  readonly intentKey: string;
  readonly label: string;
  readonly orgName: string | null;
  readonly projectName: string;
  readonly spaceName: string;
  readonly hasTrace: boolean;
  readonly completed: boolean;
  readonly topFr?: FrGauge;
  readonly subFr?: FrGauge;
  readonly nfrMet?: NfrGauge;
  readonly brokenCount: number;
  /** C38 (U20): optional in the contract; the server always fills it. TRACE_LIST_REQUIRED_FIELDS unchanged. */
  readonly traceState?: TraceState;
}

/** The most read issues a C15 answer carries. */
export const MAX_TRACE_READ_ISSUES = 200;

/** Field names in answer order (contract tests, C15 and C16). */
export const TRACE_REQUIRED_FIELDS = {
  TraceView: [
    'intentKey',
    'hasTrace',
    'gauges',
    'brokenCount',
    'readIssueCount',
    'readIssues',
    'readIssuesTruncated',
    'unknownValueCount',
    'roots',
  ],
  TraceNodeView: [
    'nodePath',
    'kind',
    'upstreamId',
    'label',
    'truncated',
    'status',
    'statusDetail',
    'unitName',
    'fileKind',
    'childCount',
    'rollup',
    'nextOffset',
  ],
  FrGauge: ['numerator', 'denominator', 'notApplicable', 'cannotJudge', 'inProgress', 'broken'],
  NfrGauge: ['numerator', 'denominator', 'notMet', 'unverified', 'notApplicable', 'unknown'],
  TraceNodesData: ['nodePath', 'children', 'total', 'nextOffset'],
} as const;

/** C17 row fields that every row has (gauges only with trace records). */
export const TRACE_LIST_REQUIRED_FIELDS = [
  'intentKey',
  'label',
  'orgName',
  'projectName',
  'spaceName',
  'hasTrace',
  'completed',
  'brokenCount',
] as const;

/** True when a nodePath value follows the C16 grammar, length and kinds. */
export function isNodePath(value: string): boolean {
  if (value.length === 0 || value.length > MAX_NODE_PATH_LENGTH) return false;
  if (!NODE_PATH_REGEX.test(value)) return false;
  if (/^h:[A-Za-z0-9_-]{43}$/.test(value)) return true;
  const kinds: readonly string[] = TRACE_NODE_KINDS;
  return value
    .split('/')
    .every((segment) => kinds.includes(segment.slice(0, segment.indexOf(':'))));
}
