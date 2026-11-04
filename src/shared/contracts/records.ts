// C9 record shapes added by U2 (contract-summary.md C9, U2 entities.md). The record reader
// (U2) fills them; later units (U3-U8) interpret `fields` and the harness data.

/** One audit log entry (C9 AuditEntry). Field values are kept exactly as written. */
export interface AuditEntry {
  /** sourceId + ':' + workspace-relative file path + '#' + entry number (from 1). */
  readonly recordId: string;
  /** The audit file name without `.md` (C14). */
  readonly cloneId: string;
  /** Stage field, else the Stage of the nearest earlier STAGE_STARTED in the same file. */
  readonly stage: string | null;
  /** UTC ISO 8601. */
  readonly timestamp: string;
  readonly event: string;
  readonly fields: Readonly<Record<string, string>>;
  /** Line number (from 1) of the entry's `## ` heading. */
  readonly line: number;
}

export interface CommitAuthor {
  readonly name: string;
  readonly email: string;
}

/** Why a first-commit author is unknown (BR12.5, NFR2.15). */
export type GitLookupReason =
  'no-git' | 'shallow' | 'worktree' | 'not-committed' | 'git-timeout' | 'git-unreadable';

export interface AuditFile {
  /** Workspace-relative POSIX path. */
  readonly file: string;
  readonly cloneId: string;
  readonly firstCommitAuthor: CommitAuthor | null;
  /** Added by U2: why firstCommitAuthor is null (absent when it is known). */
  readonly authorUnknownReason?: GitLookupReason;
}

export interface ReviewCopy {
  readonly stage: string;
  readonly unit: string | null;
  readonly path: string;
}

export interface StageOutputFile {
  readonly stage: string;
  readonly unit: string | null;
  readonly path: string;
  readonly name: string;
}

/**
 * Added by U4 (C9 stageChecklist with mode and phase, BR34.2): one '- [<mark>] <stage> —
 * <EXECUTE|SKIP>' line of the state file's Stage Progress, in file order.
 */
export interface StageChecklistItem {
  readonly stage: string;
  /** The mark character as written: x, -, ?, R, S, ' ' or an unknown one. */
  readonly mark: string;
  /** EXECUTE or SKIP as written; null when the line has none. */
  readonly mode: string | null;
  /** Lower-case phase of the '### <PHASE> PHASE' group; null before any group. */
  readonly phase: string | null;
}

/** Added by U4 (C9 IntentRecord.codeChanges, BR34.3): writes of one unit's source manifest. */
export interface CodeChangeCount {
  readonly unit: string;
  readonly writes: number;
}

export type RuleFile = 'org' | 'team' | 'project' | 'phase';

export interface RuleLine {
  readonly file: RuleFile;
  readonly phase: string | null;
  readonly heading: string;
  readonly text: string;
  /** YYYY-MM-DD from a '(learned YYYY-MM-DD)' mark. */
  readonly learnedAt: string | null;
}

export interface CatalogDocument {
  readonly documentId: string;
  readonly title: string;
  readonly kind: string;
  /** Intent UUIDs from related_intent_ids; null means the whole space. */
  readonly linkedIntentUuids: readonly string[] | null;
  readonly lastSyncedAt: string | null;
}

export interface StampValue {
  readonly frameworkVersion: string;
  readonly distribution: string;
}

export interface StampHistoryEntry {
  readonly commit: string;
  /** UTC ISO 8601. */
  readonly committedAt: string;
  readonly frameworkVersion: string;
}

export interface HarnessRecord {
  readonly harness: string;
  readonly harnessDir: string;
  readonly stamp: StampValue | null;
  readonly stampHistory: readonly StampHistoryEntry[];
  readonly enabledPlugins: readonly string[];
  /**
   * Added by U6 (C9, BR52.1): keys written as false in the `enabledPlugins` object. Optional so
   * records built by earlier code and tests stay valid; the reader always fills it.
   */
  readonly disabledPlugins?: readonly string[];
  readonly selectedPlugins: readonly string[];
  /** Plugins installed on this computer; only for local sources (BR15.5). */
  readonly installedHere: readonly string[] | null;
}
