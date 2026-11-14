// Record reader data types (entities.md: DataSource, WorkspaceRecord, SpaceRecord,
// IntentRecord, ReadIssue). Re-exported through index.ts; other modules use only those.

import type {
  AuditEntry,
  AuditFile,
  CatalogDocument,
  CodeChangeCount,
  HarnessRecord,
  PluginFolderRecord,
  ReviewCopy,
  RuleLine,
  StageChecklistItem,
  StageOutputFile,
} from '../../shared/contracts/index.ts';

export type {
  AuditEntry,
  AuditFile,
  CatalogDocument,
  CodeChangeCount,
  HarnessRecord,
  PluginFolderRecord,
  ReviewCopy,
  RuleLine,
  StageChecklistItem,
  StageOutputFile,
};

/**
 * demo-* sources are the fixed demo data (U1); local and git-hosting are registered (U2).
 * U15 (BR107, BR113.1): plugin-folder is a registered plugin folder, demo-plugin-folder the
 * sample one (demo:plugins). Neither is a workspace.
 */
export type SourceKind =
  'demo-fixture' | 'demo-self' | 'local' | 'git-hosting' | 'plugin-folder' | 'demo-plugin-folder';

/** U15 (BR107.5): true for the two plugin folder kinds, which are never read as workspaces. */
export const isPluginFolderKind = (kind: SourceKind): boolean =>
  kind === 'plugin-folder' || kind === 'demo-plugin-folder';

/** One place to read AI-DLC records from (DataSource without the derived fields). */
export interface SourceInput {
  readonly sourceId: string;
  readonly kind: SourceKind;
  /**
   * Absolute path of the folder to read: resolved from the app root for demo sources (BR3.1),
   * the registered folder for local sources, the clone under repos/ for Git hosting sources.
   */
  readonly location: string;
  /** U2: when the source was registered (orders standby sources, BR8.6). */
  readonly registeredAt?: string;
}

/** C3 failureReason values; auth-failed comes from Git hosting sync (U2). */
export type SourceFailureReason =
  | 'folder-missing'
  | 'no-aidlc-records'
  | 'auth-failed'
  | 'timeout'
  | 'unsupported-format'
  | 'read-error';

export type ReadIssueReason =
  | 'broken-line'
  | 'unreadable-file'
  | 'unsupported-format'
  | 'invalid-marker'
  | 'unsafe-path'
  | 'duplicate-project'
  | 'duplicate-intent'
  // U9 (C18): reasons of the per-intent trace read (readIntentTrace).
  | 'too-large'
  | 'invalid-json'
  | 'matrix-row-shape'
  | 'too-many-files';

export interface ReadIssue {
  readonly sourceId: string;
  /** Relative to the workspace root, POSIX separators. */
  readonly filePath: string;
  readonly line: number | null;
  readonly reason: ReadIssueReason;
}

export type PhaseStatus = 'Pending' | 'Active' | 'Verified' | 'Skipped';
export type StateStatus = 'ok' | 'missing' | 'unsupported' | 'unreadable';
export type RemoteSource = 'marker' | 'git' | 'none';

export interface IntentRecord {
  readonly dirName: string;
  readonly uuid: string | null;
  readonly slug: string;
  /** From intents.json; null when the entry has none. */
  readonly scope: string | null;
  /** intents.json status value, unchanged. */
  readonly status: string;
  readonly stateStatus: StateStatus;
  readonly stateVersion: number | null;
  /** UTC ISO 8601. */
  readonly startedAt: string | null;
  readonly currentStage: string | null;
  readonly phaseProgress: Readonly<Record<string, PhaseStatus>> | null;
  /** The state file's Scope field, used when intents.json has no scope. */
  readonly stateScope: string | null;
  // U2 additions (C9). Optional so records built by earlier code and tests stay valid;
  // the reader always fills them.
  /** All audit entries of the intent, BR9.6 order. */
  readonly auditEntries?: readonly AuditEntry[];
  readonly auditFiles?: readonly AuditFile[];
  readonly reviewCopies?: readonly ReviewCopy[];
  readonly stageOutputs?: readonly StageOutputFile[];
  // U4 additions (C9, BR34.2, BR34.3); optional for the same reason.
  /** Stage Progress lines of the state file in file order. */
  readonly stageChecklist?: readonly StageChecklistItem[];
  /** Writes of each construction unit's code-generation/source-manifest.json that was read. */
  readonly codeChanges?: readonly CodeChangeCount[];
}

export interface SpaceRecord {
  readonly name: string;
  readonly intentsListPresent: boolean;
  readonly intents: readonly IntentRecord[];
  /** U2 (C9, BR15.3): rule lines of the space's memory files. */
  readonly rules?: readonly RuleLine[];
  /** U2 (C9, BR15.4): documents of the space's DocumentKB index. */
  readonly documents?: readonly CatalogDocument[];
  /**
   * U32 (C60, BR325.1-BR325.2): the "결정 필요" rows of the space's
   * knowledge/aidlc-shared/deferred-backlog.md. Absent when the file is missing, unreadable or
   * holds no such row. Optional so earlier records stay valid.
   */
  readonly decisionRows?: readonly DecisionRow[];
}

/** U32 (C60): one "결정 필요" row - its title and where it is, never the note cells. */
export interface DecisionRow {
  /** sourceId:path#title (+ ~2, ~3 for a repeated title); no line number (BR329.1). */
  readonly rowKey: string;
  /** The cleaned item cell after "결정 필요", at most 120 characters (BR325.2). */
  readonly title: string;
  /** path#line inside the source (1-based line, for the screen only). */
  readonly location: string;
}

export interface WorkspaceRecord {
  readonly sourceId: string;
  readonly rootPath: string;
  /** rootPath with symbolic links resolved (used for the path: project key, BR2.3). */
  readonly realRootPath: string;
  /** Original remote with user info already removed (BR2.8). */
  readonly remote: string | null;
  readonly remoteSource: RemoteSource;
  readonly markerDisplayName: string | null;
  readonly folderName: string;
  readonly harnessDirs: readonly string[];
  readonly spaces: readonly SpaceRecord[];
  /** U2 (C9, BR12.6, BR15.5): one record per harness folder. */
  readonly harnesses?: readonly HarnessRecord[];
  /**
   * U3 (C9, BR17.1): repository addresses of a repos.json bundle, in repos.json order, with
   * user info removed and not normalized; repositories without an address are left out.
   * Empty when the workspace has no repos.json. Optional so earlier records stay valid.
   */
  readonly repositories?: readonly string[];
}

/**
 * U15 (reliability-design.md section 2): a plugin folder source has its own success branch
 * with `resultKind: 'plugin-folder'` and no workspace. The workspace branch may carry
 * `resultKind: 'workspace'`; without it a result is a workspace (earlier fixtures stay valid).
 * Failures keep the one failed branch.
 */
export type SourceReadResult =
  | {
      readonly source: SourceInput;
      readonly status: 'ok';
      readonly resultKind?: 'workspace';
      readonly workspace: WorkspaceRecord;
      readonly issues: readonly ReadIssue[];
      readonly durationMs: number;
    }
  | {
      readonly source: SourceInput;
      readonly status: 'ok';
      readonly resultKind: 'plugin-folder';
      readonly folder: PluginFolderRecord;
      readonly issues: readonly ReadIssue[];
      readonly durationMs: number;
    }
  | {
      readonly source: SourceInput;
      readonly status: 'failed';
      readonly failureReason: SourceFailureReason;
      readonly issues: readonly ReadIssue[];
      readonly durationMs: number;
    };

/** A successful workspace read (the earlier `status: 'ok'` shape). */
export type WorkspaceReadResult = Extract<SourceReadResult, { workspace: WorkspaceRecord }>;
/** U15: a successful plugin folder read. */
export type PluginFolderReadResult = Extract<SourceReadResult, { resultKind: 'plugin-folder' }>;

/** U15: narrows to a successful workspace read (status ok and not a plugin folder). */
export const isWorkspaceResult = (r: SourceReadResult): r is WorkspaceReadResult =>
  r.status === 'ok' && r.resultKind !== 'plugin-folder';

export interface ReadOutcome {
  /** UTC ISO 8601. */
  readonly readStartedAt: string;
  readonly readFinishedAt: string;
  /** Same order as the sources passed in. */
  readonly results: readonly SourceReadResult[];
  /** U2: cursors and Git history caches to pass to the next read (BR10, BR12.5). */
  readonly state?: ReaderState;
  /** U2: how files were handled (NFR6.16 `files`). */
  readonly fileStats?: FileStats;
}

export interface FileStats {
  /** Cursor reused, file not opened (BR10.2, BR15.6). */
  reused: number;
  /** Audit file read on from its last position (BR10.3). */
  appended: number;
  /** Read from the start (new, changed or rewritten). */
  full: number;
}

/**
 * Reader state kept in memory between reads (never saved). Opaque to other modules; pass
 * the `state` of one outcome to the next read.
 */
export interface ReaderState {
  readonly cursors: ReadonlyMap<string, unknown>;
  readonly git: ReadonlyMap<string, unknown>;
}

/**
 * U31 (BR312.5, BR315.2): the reader state of one source - its file cursors (ids start with
 * `${sourceId}:`) and its Git history cache. The re-read manager keeps one per source.
 */
export interface SourceReaderState {
  readonly cursors: ReadonlyMap<string, unknown>;
  readonly git?: unknown;
}

/** Minimal logger surface the reader needs (pino-compatible). */
export interface ReaderLogger {
  error(obj: object, msg: string): void;
}
