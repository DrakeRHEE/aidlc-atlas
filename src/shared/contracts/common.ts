// C1 common response, error and read-status shapes (contract-summary.md C1).
// Shared by the server and the web UI; no runtime dependencies.

export type DataMode = 'demo' | 'real';

export type ErrorCode =
  'NOT_FOUND' | 'INVALID_INPUT' | 'READ_IN_PROGRESS' | 'CONFLICT' | 'FORBIDDEN_ORIGIN' | 'INTERNAL';

export type SourceFailureReason =
  | 'folder-missing'
  | 'no-aidlc-records'
  | 'auth-failed'
  | 'timeout'
  | 'unsupported-format'
  | 'read-error';

export interface SourceFailure {
  readonly sourceId: string;
  readonly reason: SourceFailureReason;
  readonly message?: string;
}

export interface Page {
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
}

export interface Meta {
  readonly dataMode: DataMode;
  readonly snapshotId: string;
  /** UTC ISO 8601. */
  readonly readAt: string;
  readonly partial: boolean;
  readonly failedSources: readonly SourceFailure[];
  readonly page?: Page;
}

export interface Envelope<T> {
  readonly data: T;
  readonly meta: Meta;
}

export interface ApiError {
  readonly error: {
    readonly code: ErrorCode;
    readonly message: string;
    readonly details?: Readonly<Record<string, unknown>>;
  };
}

export type ReadState = 'idle' | 'reading' | 'failed';

export interface ReadStatus {
  readonly state: ReadState;
  readonly lastStartedAt: string;
  readonly lastSuccessAt: string | null;
  readonly lastFailureAt: string | null;
  readonly autoIntervalMinutes: number;
  /** ReadIssues of the current snapshot with reason broken-line, unsupported-format or unreadable-file. */
  readonly unreadableLines: number;
  /**
   * Added by U2 (C1): the data mode saved in settings. When it differs from meta.dataMode
   * (the snapshot's mode) the screen shows "switching" (reading) or "switch failed" (failed).
   */
  readonly settingsDataMode: DataMode;
}

/**
 * ReadIssue reasons counted as "unreadable records" (C1 unreadableLines, BR13.1). U9 (C15,
 * NFR7.31) adds the trace read reasons. U15 (BR111.1, NFR7.151): the snapshot's re-read now
 * gives too-large, invalid-json and too-many-files too (plugin manifests, compose stamps and the
 * stage graph); the snapshot also counts unsafe-path issues of the plugin reads on top of this
 * list.
 */
export const UNREADABLE_REASONS: readonly string[] = [
  'broken-line',
  'unsupported-format',
  'unreadable-file',
  'too-large',
  'invalid-json',
  'matrix-row-shape',
  'too-many-files',
];

export interface Health {
  readonly ok: true;
  readonly appVersion: string;
}

export const API_PREFIX = '/api/v1';
export const PAGE_SIZE = 20;
/**
 * Maximum decoded length of a key path parameter and of a key query value (U1
 * security-design.md; raised to 4096 by U3 NFR2.16, still inside maxParamLength 20000).
 */
export const MAX_KEY_LENGTH = 4096;
