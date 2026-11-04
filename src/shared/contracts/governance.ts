// C7 governance shapes (contract-summary.md C7 with the U6 functional-design additions,
// functional-spec.md section 4): the plugin catalog, the plugin status table (rows of
// projects, columns of catalog entries, one short line per harness inside each cell), the
// AI-DLC versions and the reference documents. Shared by the server and the web UI.
import type { Meta } from './common.ts';

/** The harnesses a catalog entry can name (BR44.1). Claude Code is the only one judged. */
export const HARNESSES = ['claude', 'kiro', 'codex', 'cursor', 'opencode', 'copilot'] as const;
export type KnownHarness = (typeof HARNESSES)[number];
/** A harness of a project: a known one, or 'unknown' when it has no harness folder. */
export type HarnessName = KnownHarness | 'unknown' | (string & {});

/** Product names shown next to a state ('● 켜짐 (Claude Code)'); never translated. */
export const HARNESS_LABELS: Readonly<Record<KnownHarness, string>> = {
  claude: 'Claude Code',
  kiro: 'Kiro',
  codex: 'Codex',
  cursor: 'Cursor',
  opencode: 'opencode',
  copilot: 'GitHub Copilot',
};

export const isKnownHarness = (value: string): value is KnownHarness =>
  (HARNESSES as readonly string[]).includes(value);

// BR44.1 limits (the U6 functional design lowered description, docLink and plugin ids).
export const MAX_CATALOG_NAME_LENGTH = 100;
export const MAX_CATALOG_TOOL_LENGTH = 100;
export const MAX_CATALOG_DESCRIPTION_LENGTH = 500;
export const MAX_CATALOG_DOC_LINK_LENGTH = 500;
export const MAX_PLUGIN_ID_LENGTH = 100;
export const MAX_CATALOG_ENTRIES = 500;
/** NFR1.52: the plugin status table is paged by 50 projects. */
export const PLUGIN_STATUS_PAGE_SIZE = 50;

/** One catalog entry as saved and answered (C7 CatalogEntry with the U6 additions). */
export interface CatalogEntry {
  /** 'cat-' + 12 lower-case letters or digits, made by the server; never changes. */
  readonly catalogId: string;
  readonly name: string;
  readonly tool: string;
  /** Every known harness; a key missing in the input is false. */
  readonly harnessAvailability: Readonly<Record<KnownHarness, boolean>>;
  /** Plugin id per harness (for example claude -> 'jira-sync@company'); empty ids are left out. */
  readonly pluginIds: Readonly<Partial<Record<KnownHarness, string>>>;
  readonly description: string | null;
  /** http: or https: only (BR44.1). */
  readonly docLink: string | null;
  /** UTC ISO 8601, set by the server at every save of the entry. */
  readonly updatedAt: string;
}

/** The request entry of POST /catalog and PUT /catalog/{id}; checked field by field (BR44.1). */
export interface CatalogEntryInput {
  readonly name: string;
  readonly tool: string;
  readonly harnessAvailability?: Readonly<Partial<Record<KnownHarness, boolean>>>;
  readonly pluginIds?: Readonly<Partial<Record<KnownHarness, string>>>;
  readonly description?: string | null;
  readonly docLink?: string | null;
}

export interface SaveCatalogRequest {
  readonly entry: CatalogEntryInput;
  /** updatedAt of the catalog the screen read; null before the first save (BR44.3). */
  readonly baseUpdatedAt: string | null;
}

/** GET /catalog data (BR44.2). */
export interface CatalogView {
  readonly entries: readonly CatalogEntry[];
  /** The section's last save; null when nothing is saved yet (demo: the demo base). */
  readonly updatedAt: string | null;
  /** Demo mode showing the repository's demo catalog because nothing is saved yet. */
  readonly isDemoBase: boolean;
}

/** Extra meta of GET /catalog (NFR6.56, NFR6.49). */
export interface CatalogMetaExtra {
  /** Entries left out because they failed the BR44.1 checks when read. */
  readonly droppedEntries: number;
  /** demo/plugin-catalog.json could not be read (demo mode only). */
  readonly demoBaseBroken: boolean;
}

/** details.fields[].reason of a U6 400 answer (fixed words, never the value sent). */
export type CatalogFieldReason =
  | 'required'
  | 'type'
  | 'too-long'
  | 'not-http-url'
  | 'has-credentials'
  | 'not-ascii'
  | 'control-char'
  | 'unknown-harness'
  | 'duplicate'
  | 'too-many'
  | 'contains-token';

/** details.reason of a U6 409 answer (BR44.3) and of the demo-reset 400. */
export type CatalogConflictReason = 'stale-catalog' | 'mode-switching';
export const NOT_DEMO_MODE = 'not-demo-mode';

/** PluginCell.state (R-05 plus not-offered, Q4 A). */
export type PluginState =
  'enabled' | 'installed-disabled' | 'not-applied' | 'unknown' | 'not-offered';
export const PLUGIN_STATES: readonly PluginState[] = [
  'enabled',
  'installed-disabled',
  'not-applied',
  'unknown',
  'not-offered',
];
/** Position of each state in PLUGIN_STATES (the server's per-cell state code). */
export const PLUGIN_STATE_INDEX: Readonly<Record<PluginState, number>> = {
  enabled: 0,
  'installed-disabled': 1,
  'not-applied': 2,
  unknown: 3,
  'not-offered': 4,
};

/** Why a line is unknown (BR46.2). */
export type UnknownReason =
  'no-harness-folder' | 'settings-unreadable' | 'unknown-harness' | 'harness-unsupported';
export const UNKNOWN_REASONS: readonly UnknownReason[] = [
  'no-harness-folder',
  'settings-unreadable',
  'unknown-harness',
  'harness-unsupported',
];

export type MatchedBy = 'id' | 'name';

/** One full cell line (GET /plugin-status/cell): project x catalog entry x harness. */
export interface PluginCell {
  readonly projectKey: string;
  readonly catalogId: string;
  readonly harness: HarnessName;
  readonly state: PluginState;
  /** Only for enabled and installed-disabled. */
  readonly matchedBy: MatchedBy | null;
  /** The matched settings key as written (for example jira-sync@company). */
  readonly pluginKey: string | null;
  /** Local sources only (true / false); null for Git hosting sources (BR46.3). */
  readonly installedHere: boolean | null;
  /** Only for unknown. */
  readonly reason: UnknownReason | null;
  /** Workspace-relative file that could not be read (settings-unreadable). */
  readonly reasonFile: string | null;
  /** Another clone's settings differ from the representative clone's (BR46.0). */
  readonly clonesDiffer: boolean;
}

/**
 * Short state and reason codes of a cell line (NFR1.52 answer size: about 60 bytes a line in
 * the worst case, so a page of 50,000 lines stays under 4 MB).
 */
export const STATE_CODES: Readonly<Record<PluginState, string>> = {
  enabled: 'e',
  'installed-disabled': 'd',
  'not-applied': 'n',
  unknown: 'u',
  'not-offered': 'x',
};
export const REASON_CODES: Readonly<Record<UnknownReason, string>> = {
  'no-harness-folder': 'nf',
  'settings-unreadable': 'su',
  'unknown-harness': 'uh',
  'harness-unsupported': 'hu',
};

/** One short cell line of GET /plugin-status (functional-spec.md section 4). */
export interface PluginCellLine {
  /** Harness. */
  readonly h: string;
  /** State code (STATE_CODES). */
  readonly s: string;
  /** Reason code (REASON_CODES), unknown lines only. */
  readonly r?: string;
  /** Reason file (settings-unreadable only). */
  readonly f?: string;
  /** Installed on this computer (local sources only). */
  readonly i?: boolean;
  /** Present (true) when clones differ. */
  readonly d?: true;
}

/** BR51.1 count of one project ('플러그인 켜짐 n/m'), added by U6 to each status row. */
export interface PluginRowSummary {
  /** Entries enabled in any harness of the project (n). */
  readonly enabled: number;
  /** Entries some harness of the project is offered (m). */
  readonly offered: number;
  /** Set when no harness of the project can be judged (no '0/0', BR51.1). */
  readonly unknownReason: UnknownReason | null;
}

export interface PluginStatusRow {
  readonly projectKey: string;
  /** U3 project name. */
  readonly label: string;
  readonly orgKey: string;
  /** Added by U6: U3 organization display name (rows are ordered by it). */
  readonly orgName: string;
  /** Cells in the order of `entries`; each cell holds one line per harness. */
  readonly cells: readonly (readonly PluginCellLine[])[];
  /** Added by U6 (BR51.1). */
  readonly summary: PluginRowSummary;
}

/** GET /plugin-status data. */
export interface PluginStatusPage {
  /** Columns: catalog entries by name. */
  readonly entries: readonly { readonly catalogId: string; readonly name: string }[];
  readonly rows: readonly PluginStatusRow[];
}

export interface PluginStatusMetaExtra {
  readonly page: { readonly page: number; readonly pageSize: number; readonly totalRows: number };
  /** Unknown lines by reason over the whole table (NFR6.56). */
  readonly unknownByReason: Readonly<Record<UnknownReason, number>>;
}

export type PluginStatusMeta = Omit<Meta, 'page'> & PluginStatusMetaExtra;

/** Current AI-DLC version of a project x harness (C19 Must, BR48.1-BR48.2). */
export interface HarnessVersion {
  readonly projectKey: string;
  readonly harness: HarnessName;
  readonly harnessDir: string;
  /** null = '버전 정보 없음'. */
  readonly frameworkVersion: string | null;
  /** The stamp file could not be read. */
  readonly stampUnreadable: boolean;
  readonly clonesDiffer: boolean;
  /** Lower than the highest comparable version of the same harness. */
  readonly isOlder: boolean;
  /** The highest comparable version of the same harness, if any. */
  readonly newestVersion: string | null;
}

/** A project of a version group (added by U6 for the expanded row, BR48.3). */
export interface VersionGroupProject {
  readonly projectKey: string;
  readonly label: string;
  readonly orgName: string;
  readonly isOlder: boolean;
}

/** One row of GET /versions/summary (BR48.3). */
export interface VersionGroup {
  /** 'unknown' for projects without a harness folder. */
  readonly harness: HarnessName;
  readonly frameworkVersion: string | null;
  readonly projectCount: number;
  readonly projectKeys: readonly string[];
  /** Added by U6: the group's projects with names, for the expanded row. */
  readonly projects: readonly VersionGroupProject[];
  /** Added by U6: the group's version is lower than the harness's newest. */
  readonly isOlder: boolean;
  readonly newestVersion: string | null;
}

export type VersionBasis = 'history' | 'history-after-start' | 'current-only' | 'none';

/** GET /intents/{intentKey}/version item, one per harness (C19 Should, BR49.1). */
export interface IntentVersionEstimate {
  readonly intentKey: string;
  readonly harness: HarnessName;
  readonly versionAtStart: string | null;
  readonly versionAtEnd: string | null;
  readonly isEstimate: true;
  readonly basis: VersionBasis;
}

export interface LinkedIntent {
  readonly intentKey: string;
  readonly label: string;
}

/** One document of a space's document catalog (C7 with the U6 additions, BR50.1). */
export interface ReferenceDocument {
  readonly documentId: string;
  readonly spaceKey: string;
  /** Added by U6: names for the 'registered space' column (BR50.3). */
  readonly spaceName: string;
  readonly projectKey: string;
  readonly projectName: string;
  readonly title: string;
  /** File extension, '' when none. */
  readonly kind: string;
  readonly scope: 'space' | 'intents';
  readonly linkedIntents: readonly LinkedIntent[];
  readonly unresolvedLinks: number;
  /** UTC ISO 8601. */
  readonly lastSyncedAt: string | null;
}

/** NFR9.8: fields every item of a C7 answer carries. */
export const GOVERNANCE_REQUIRED_FIELDS = {
  CatalogEntry: [
    'catalogId',
    'name',
    'tool',
    'harnessAvailability',
    'pluginIds',
    'description',
    'docLink',
    'updatedAt',
  ],
  CatalogView: ['entries', 'updatedAt', 'isDemoBase'],
  CatalogMetaExtra: ['droppedEntries', 'demoBaseBroken'],
  PluginStatusPage: ['entries', 'rows'],
  PluginStatusRow: ['projectKey', 'label', 'orgKey', 'orgName', 'cells', 'summary'],
  PluginStatusMetaExtra: ['page', 'unknownByReason'],
  PluginCell: [
    'projectKey',
    'catalogId',
    'harness',
    'state',
    'matchedBy',
    'pluginKey',
    'installedHere',
    'reason',
    'reasonFile',
    'clonesDiffer',
  ],
  HarnessVersion: [
    'projectKey',
    'harness',
    'harnessDir',
    'frameworkVersion',
    'stampUnreadable',
    'clonesDiffer',
    'isOlder',
    'newestVersion',
  ],
  VersionGroup: [
    'harness',
    'frameworkVersion',
    'projectCount',
    'projectKeys',
    'projects',
    'isOlder',
    'newestVersion',
  ],
  IntentVersionEstimate: [
    'intentKey',
    'harness',
    'versionAtStart',
    'versionAtEnd',
    'isEstimate',
    'basis',
  ],
  ReferenceDocument: [
    'documentId',
    'spaceKey',
    'spaceName',
    'projectKey',
    'projectName',
    'title',
    'kind',
    'scope',
    'linkedIntents',
    'unresolvedLinks',
    'lastSyncedAt',
  ],
} as const satisfies {
  CatalogEntry: readonly (keyof CatalogEntry)[];
  CatalogView: readonly (keyof CatalogView)[];
  CatalogMetaExtra: readonly (keyof CatalogMetaExtra)[];
  PluginStatusPage: readonly (keyof PluginStatusPage)[];
  PluginStatusRow: readonly (keyof PluginStatusRow)[];
  PluginStatusMetaExtra: readonly (keyof PluginStatusMetaExtra)[];
  PluginCell: readonly (keyof PluginCell)[];
  HarnessVersion: readonly (keyof HarnessVersion)[];
  VersionGroup: readonly (keyof VersionGroup)[];
  IntentVersionEstimate: readonly (keyof IntentVersionEstimate)[];
  ReferenceDocument: readonly (keyof ReferenceDocument)[];
};
