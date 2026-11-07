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
  // U15 additions (C30, BR110). Optional so records built by earlier code and tests stay
  // valid; the reader always fills them (empty lists and absent-file outside .claude).
  /** tools/data/plugin-compose-*.json of this harness, by name. */
  readonly composeStamps?: readonly PluginComposeStamp[];
  /** tools/data/harness.json `plugins` selection. */
  readonly pluginSelection?: HarnessPluginSelection;
  /** tools/data/stage-graph.json nodes that carry a `plugin` field. */
  readonly pluginStageNodes?: readonly PluginStageNode[];
  /** Files of this harness that could not be read (also in the snapshot issue list). */
  readonly pluginRecordIssues?: readonly PluginReadIssue[];
}

/**
 * U15 (C30): reason codes of plugin read issues (BR111.2). records-disagree is set by U16 when
 * it compares harness.json with the graph; the reader never gives it.
 */
export type PluginReadIssueReason =
  | 'manifest-invalid-json'
  | 'manifest-missing-field'
  | 'manifest-too-large'
  | 'contribution-invalid'
  | 'symlink-outside-root'
  | 'folder-unreadable'
  | 'compose-invalid'
  | 'graph-invalid'
  | 'harness-invalid'
  | 'records-disagree';

export const PLUGIN_READ_ISSUE_REASONS: readonly PluginReadIssueReason[] = [
  'manifest-invalid-json',
  'manifest-missing-field',
  'manifest-too-large',
  'contribution-invalid',
  'symlink-outside-root',
  'folder-unreadable',
  'compose-invalid',
  'graph-invalid',
  'harness-invalid',
  'records-disagree',
];

/** U15 (C30): one plugin read issue. `file` is relative to its source root, never absolute. */
export interface PluginReadIssue {
  readonly file: string;
  readonly reason: PluginReadIssueReason;
}

/** U15 (C30): one tools/data/plugin-compose-<name>.json (the compose stamp). */
export interface PluginComposeStamp {
  /** Harness-relative path, e.g. tools/data/plugin-compose-prd-doc.json. */
  readonly stampFile: string;
  readonly name: string;
  readonly version: string;
  readonly sourceHash: string;
}

/** U15 (C30, BR110.3): no-key = every composed plugin is on (FR5.3). */
export type HarnessPluginSelectionState = 'absent-file' | 'no-key' | 'list' | 'unreadable';

export interface HarnessPluginSelection {
  readonly state: HarnessPluginSelectionState;
  /** Only when state is list; may be empty. */
  readonly plugins?: readonly string[];
}

/** U15 (C30, BR110.4): one stage-graph.json node that carries a `plugin` field. */
export interface PluginStageNode {
  /** workspace sourceId + '|' + harnessDir + '|' + slug. */
  readonly nodeKey: string;
  readonly slug: string;
  readonly plugin: string;
  readonly name: string;
  readonly phase: string;
  readonly leadAgent: string | null;
  readonly produces: readonly string[];
  readonly scopes: readonly string[];
  /** False only when the node says false. */
  readonly enabled: boolean;
}

/** U15 (C30, BR109.4): contribution keys under aidlc.contributes, in this fixed order. */
export type PluginContributionKey =
  'stages' | 'overlays' | 'agents' | 'scopes' | 'sensors' | 'knowledge' | 'tools' | 'memory';

export const PLUGIN_CONTRIBUTION_KEYS: readonly PluginContributionKey[] = [
  'stages',
  'overlays',
  'agents',
  'scopes',
  'sensors',
  'knowledge',
  'tools',
  'memory',
];

/** U15 (C30): one child folder's .aidlc-plugin/plugin.json and the names read beside it. */
export interface PluginManifestRecord {
  /** Source-relative POSIX path of the child folder. */
  readonly pluginDir: string;
  readonly folderName: string;
  /** Manifest name as written (control characters removed). */
  readonly name: string;
  readonly version: string;
  readonly description: string | null;
  readonly authorName: string | null;
  /** U15 functional design: a list of names (an object manifest gives its key names). */
  readonly dependencies: readonly string[];
  readonly contributionKeys: readonly PluginContributionKey[];
  /** stages/<phase>/*.md: frontmatter slug (else the file name) and the phase folder. */
  readonly addedStages: readonly { readonly slug: string; readonly phase: string }[];
  /** contributions/<phase>/*.md: frontmatter target. */
  readonly overlayTargets: readonly { readonly phase: string; readonly target: string }[];
}

/** U15 (C30): one plugin folder source as read by one re-read. */
export interface PluginFolderRecord {
  readonly sourceId: string;
  /** The folder's base name. */
  readonly label: string;
  readonly sample: boolean;
  /** failed = the folder itself could not be listed (issues then holds folder-unreadable). */
  readonly status: 'ok' | 'failed';
  readonly plugins: readonly PluginManifestRecord[];
  readonly issues: readonly PluginReadIssue[];
}

/** U15 (C30): required field names of each plugin record shape (contract tests). */
export const PLUGIN_RECORD_REQUIRED_FIELDS = {
  PluginFolderRecord: ['sourceId', 'label', 'sample', 'status', 'plugins', 'issues'],
  PluginManifestRecord: [
    'pluginDir',
    'folderName',
    'name',
    'version',
    'contributionKeys',
    'overlayTargets',
  ],
  PluginComposeStamp: ['stampFile', 'name', 'version', 'sourceHash'],
  HarnessPluginSelection: ['state'],
  PluginStageNode: ['slug', 'plugin', 'name', 'phase', 'enabled'],
  PluginReadIssue: ['file', 'reason'],
} as const;
