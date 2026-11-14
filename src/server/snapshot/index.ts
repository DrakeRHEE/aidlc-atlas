// The read-result snapshot (C9 subset for U1): built once at start-up and frozen, so requests
// read it concurrently without locks (scalability-design.md NFR1.8). Intents are pre-sorted
// (BR4.6) and indexed at four levels (all, org, project, space) for O(1) list selection
// (performance-design.md NFR1.4).
// U15 (BR107.5, BR111.1, BR112.1): plugin folder results are never workspaces; they give
// Snapshot.pluginFolders, no role, no project key and no workspace count, and the unsafe-path
// issues of the plugin reads count as unreadable records.
import { randomUUID } from 'node:crypto';
import { basename } from 'node:path';
import {
  UNASSIGNED_ORG_KEY,
  UNREADABLE_REASONS,
  type DataMode,
  type SourceRole,
  type IntentDetail,
  type OrgSummary,
  type PluginFolderRecord,
  type Meta,
  type ProjectSummary,
  type SourceFailure,
  type SpaceSummary,
  type StaleSource,
} from '../../shared/contracts/index.ts';
import type { FreshnessTable, SourceFreshness } from './freshness.ts';
import type { Directory } from '../u3-hierarchy-people/directory/base.ts';
import {
  isHarnessPluginFile,
  isPluginFolderKind,
  isWorkspaceResult,
  type ReadIssue,
  type ReadOutcome,
  type SourceKind,
  type SourceReadResult,
  type WorkspaceRecord,
} from '../record-reader/index.ts';

export interface SourceSummary {
  readonly sourceId: string;
  readonly kind: SourceKind;
  readonly status: 'ok' | 'failed';
  readonly failureReason: SourceFailure['reason'] | null;
  /** U2 (BR8.6): primary / standby among sources with the same project key; null if failed. */
  readonly role: SourceRole | null;
  readonly projectKey: string | null;
  readonly durationMs: number;
  readonly spaceCount: number;
  readonly intentCount: number;
}

type Lookup<T> = Readonly<Record<string, T>>;

export interface SnapshotIndex {
  readonly orgByKey: Lookup<OrgSummary>;
  readonly projectByKey: Lookup<ProjectSummary>;
  readonly spaceByKey: Lookup<SpaceSummary>;
  readonly intentByKey: Lookup<IntentDetail>;
  readonly projectsByOrg: Lookup<readonly ProjectSummary[]>;
  readonly spacesByProject: Lookup<readonly SpaceSummary[]>;
  readonly intentsByOrg: Lookup<readonly IntentDetail[]>;
  readonly intentsByProject: Lookup<readonly IntentDetail[]>;
  readonly intentsBySpace: Lookup<readonly IntentDetail[]>;
}

export interface Snapshot {
  readonly snapshotId: string;
  /** The mode this snapshot was read in (meta.dataMode, BR7.3). */
  readonly dataMode: DataMode;
  /** UTC ISO 8601: when reading finished (C1 Meta.readAt). */
  readonly readAt: string;
  readonly readStartedAt: string;
  readonly sources: readonly SourceSummary[];
  readonly failedSources: readonly SourceFailure[];
  readonly workspaceCount: number;
  /** Organizations by name, unassigned last. */
  readonly orgs: readonly OrgSummary[];
  readonly projects: readonly ProjectSummary[];
  readonly spaces: readonly SpaceSummary[];
  /** All intents in BR4.6 order. */
  readonly intents: readonly IntentDetail[];
  readonly issues: readonly ReadIssue[];
  /**
   * U2 (C1): issues counted as unreadable records (UNREADABLE_REASONS); U15 (BR111.1) adds the
   * unsafe-path issues of plugin folder sources and of the three .claude plugin files.
   */
  readonly unreadableLines: number;
  /** U2 (C9): workspace records of the primary sources, with audit logs and BR15 data. */
  readonly workspaces: readonly (WorkspaceRecord & { readonly projectKey: string })[];
  /**
   * U15 (C30, BR112.1): one record per active plugin folder source, in sourceId order. Optional
   * in the type (C30 added_optional); buildSnapshot always fills it.
   */
  readonly pluginFolders?: readonly PluginFolderRecord[];
  readonly index: SnapshotIndex;
  /**
   * U31 (BR311.8): some source failed or is still being read (meta.partial). Optional in the
   * type for snapshots built by hand in tests; buildSnapshot always fills it.
   */
  readonly partial?: boolean;
  /** U31 (entities.md SourceFreshness): one row per source with data in this snapshot. */
  readonly freshness?: readonly SourceFreshness[];
  /** U31 (C57): the stale rows as meta.staleSources gives them (empty when none). */
  readonly staleSources?: readonly StaleSource[];
  /**
   * U31 (review Minor 5): the sources still being read that have no data in this snapshot yet
   * (status reading, no row in sources). Server-internal; empty without a status table.
   */
  readonly readingWithoutData?: readonly string[];
}

const collator = new Intl.Collator('ko', { sensitivity: 'base', numeric: true });
const byName = <T extends { name: string }>(a: T, b: T): number =>
  collator.compare(a.name, b.name) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

/** BR4.6: newest start first, missing start last, ties by intentKey ascending. */
export function compareIntents(a: IntentDetail, b: IntentDetail): number {
  if (a.startedAt !== b.startedAt) {
    if (a.startedAt === null) return 1;
    if (b.startedAt === null) return -1;
    return a.startedAt < b.startedAt ? 1 : -1;
  }
  return a.intentKey < b.intentKey ? -1 : a.intentKey > b.intentKey ? 1 : 0;
}

function sortOrgs(orgs: readonly OrgSummary[]): OrgSummary[] {
  return [...orgs].sort((a, b) => {
    if (a.isUnassigned !== b.isUnassigned) return a.isUnassigned ? 1 : -1;
    return byName(a, b);
  });
}

function lookup<T>(items: readonly T[], key: (item: T) => string): Record<string, T> {
  const out: Record<string, T> = Object.create(null) as Record<string, T>;
  for (const item of items) out[key(item)] = item;
  return out;
}

function group<T>(items: readonly T[], key: (item: T) => string): Record<string, T[]> {
  const out: Record<string, T[]> = Object.create(null) as Record<string, T[]>;
  for (const item of items) (out[key(item)] ??= []).push(item);
  return out;
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as object)) deepFreeze(child);
  }
  return value;
}

export interface BuildOptions {
  readonly snapshotId?: string;
  /** projectKey of each ok source, by sourceId. */
  readonly projectKeys?: ReadonlyMap<string, string>;
  /** U2: the mode of the read (default demo). */
  readonly dataMode?: DataMode;
  /** U2: role of each source (BR8.6); sources missing here are primary when ok. */
  readonly roles?: ReadonlyMap<string, SourceRole | null>;
  /**
   * U31 (BR311.8): the status table of this snapshot. A source the table marks failed shows
   * status failed with its reason, even when its last good data is in the outcome.
   */
  readonly freshness?: FreshnessTable;
}

/** The table's reading sources that gave no row to the snapshot's sources (table order). */
function readingWithoutDataOf(
  table: FreshnessTable | undefined,
  sources: readonly SourceSummary[],
): string[] {
  if (table === undefined) return [];
  const shown = new Set(sources.map((s) => s.sourceId));
  const out: string[] = [];
  for (const [sourceId, status] of table.statuses) {
    if (status === 'reading' && !shown.has(sourceId)) out.push(sourceId);
  }
  return out;
}

function roleOf(r: SourceReadResult, options: BuildOptions): SourceRole | null {
  // U15 (reliability-design.md section 2): a plugin folder never gets a role, demo mode too.
  if (isPluginFolderKind(r.source.kind)) return null;
  if (options.roles?.has(r.source.sourceId)) return options.roles.get(r.source.sourceId) ?? null;
  return r.status === 'ok' ? 'primary' : null;
}

function summarizeSources(outcome: ReadOutcome, options: BuildOptions): SourceSummary[] {
  const failed = new Map(
    (options.freshness?.failedSources ?? []).map((f) => [f.sourceId, f.reason] as const),
  );
  return outcome.results.map((r) => {
    const workspace = isWorkspaceResult(r) ? r.workspace : null;
    // U31 (BR311.1): a source whose read failed shows failed even with its last good data.
    const thisRead = failed.get(r.source.sourceId);
    return {
      sourceId: r.source.sourceId,
      kind: r.source.kind,
      status: thisRead !== undefined ? 'failed' : r.status,
      failureReason: thisRead ?? (r.status === 'failed' ? r.failureReason : null),
      role: roleOf(r, options),
      projectKey: isPluginFolderKind(r.source.kind)
        ? null
        : (options.projectKeys?.get(r.source.sourceId) ?? null),
      durationMs: r.durationMs,
      spaceCount: workspace ? workspace.spaces.length : 0,
      intentCount: workspace ? workspace.spaces.reduce((n, s) => n + s.intents.length, 0) : 0,
    };
  });
}

/**
 * U15 (BR112.1, reliability-design.md section 2): the plugin folder records. A failed plugin
 * folder source shows status failed with one folder-unreadable issue (a view built from its
 * failure reason; that issue is never in Snapshot.issues).
 */
function pluginFoldersOf(outcome: ReadOutcome): PluginFolderRecord[] {
  const folders: PluginFolderRecord[] = [];
  for (const r of outcome.results) {
    if (!isPluginFolderKind(r.source.kind)) continue;
    if (r.status === 'ok' && r.resultKind === 'plugin-folder') {
      folders.push(r.folder);
      continue;
    }
    folders.push({
      sourceId: r.source.sourceId,
      label: basename(r.source.location),
      sample: r.source.kind === 'demo-plugin-folder',
      status: 'failed',
      plugins: [],
      issues: [{ file: '.', reason: 'folder-unreadable' }],
    });
  }
  return folders.sort((a, b) => (a.sourceId < b.sourceId ? -1 : a.sourceId > b.sourceId ? 1 : 0));
}

/**
 * BR111.1: UNREADABLE_REASONS issues, plus the unsafe-path issues of plugin folder sources and
 * of the exact .claude plugin files. unsafe-path is not in UNREADABLE_REASONS, so no issue is
 * counted twice; other unsafe-path issues keep today's rule (not counted).
 */
function countUnreadable(issues: readonly ReadIssue[], outcome: ReadOutcome): number {
  const pluginSources = new Set(
    outcome.results.filter((r) => isPluginFolderKind(r.source.kind)).map((r) => r.source.sourceId),
  );
  const isPluginIssue = (i: ReadIssue): boolean =>
    pluginSources.has(i.sourceId) || isHarnessPluginFile(i.filePath);
  return issues.filter(
    (i) =>
      UNREADABLE_REASONS.includes(i.reason) || (i.reason === 'unsafe-path' && isPluginIssue(i)),
  ).length;
}

/** Builds and freezes the snapshot from a read outcome and its directory. */
export function buildSnapshot(
  outcome: ReadOutcome,
  directory: Directory,
  options: BuildOptions = {},
): Snapshot {
  const sources = summarizeSources(outcome, options);
  const orgs = sortOrgs(directory.orgs);
  const projects = [...directory.projects].sort(byName);
  const spaces = [...directory.spaces].sort(byName);
  const intents = [...directory.intents].sort(compareIntents);
  const issues = [...outcome.results.flatMap((r) => r.issues), ...directory.issues];
  // One workspace per project key: the primary source's (BR8.6; demo duplicates, BR2.4).
  const seenKeys = new Set<string>();
  const workspaces = outcome.results.flatMap((r) => {
    const key = options.projectKeys?.get(r.source.sourceId);
    const role = sources.find((s) => s.sourceId === r.source.sourceId)?.role;
    if (!isWorkspaceResult(r) || key === undefined || role !== 'primary' || seenKeys.has(key))
      return [];
    seenKeys.add(key);
    return [{ ...r.workspace, projectKey: key }];
  });
  const table = options.freshness;
  const failedSources: readonly SourceFailure[] =
    table?.failedSources ??
    sources
      .filter((s) => s.status === 'failed' && s.failureReason !== null)
      .map((s) => ({ sourceId: s.sourceId, reason: s.failureReason as SourceFailure['reason'] }));
  const snapshot: Snapshot = {
    snapshotId: options.snapshotId ?? randomUUID(),
    dataMode: options.dataMode ?? 'demo',
    readAt: outcome.readFinishedAt,
    readStartedAt: outcome.readStartedAt,
    sources,
    failedSources,
    // U31: every workspace whose data is in the snapshot (a stale one too).
    workspaceCount: outcome.results.filter(isWorkspaceResult).length,
    orgs,
    projects,
    spaces,
    intents,
    issues,
    unreadableLines: countUnreadable(issues, outcome),
    workspaces,
    pluginFolders: pluginFoldersOf(outcome),
    index: {
      orgByKey: lookup(orgs, (o) => o.orgKey),
      projectByKey: lookup(projects, (p) => p.projectKey),
      spaceByKey: lookup(spaces, (s) => s.spaceKey),
      intentByKey: lookup(intents, (i) => i.intentKey),
      projectsByOrg: group(projects, (p) => p.orgKey),
      spacesByProject: group(spaces, (s) => s.projectKey),
      intentsByOrg: group(intents, (i) => i.orgKey),
      intentsByProject: group(intents, (i) => i.projectKey),
      intentsBySpace: group(intents, (i) => i.spaceKey),
    },
    // U31 (BR311.8): without a status table every ok source is fresh as of this read.
    partial: table?.partial ?? failedSources.length > 0,
    freshness:
      table?.freshness ??
      sources
        .filter((s) => s.status === 'ok')
        .map((s) => ({
          sourceId: s.sourceId,
          stale: false,
          lastGoodAt: outcome.readFinishedAt,
          cause: 'fresh' as const,
        })),
    staleSources: table?.staleSources ?? [],
    readingWithoutData: readingWithoutDataOf(table, sources),
  };
  return deepFreeze(snapshot);
}

/**
 * U31 (BR317.1, C57): the meta of every /api/v1 answer, made in this one place. partial is the
 * snapshot's (BR311.8); staleSources is there only when some source shows its last good data,
 * so an answer without stale sources is exactly the earlier shape.
 */
export function metaOf(snapshot: Snapshot): Meta {
  const stale = snapshot.staleSources ?? [];
  return {
    dataMode: snapshot.dataMode,
    snapshotId: snapshot.snapshotId,
    readAt: snapshot.readAt,
    partial: snapshot.partial ?? snapshot.failedSources.length > 0,
    failedSources: snapshot.failedSources,
    ...(stale.length > 0 ? { staleSources: stale } : {}),
  };
}

export interface IntentFilter {
  readonly orgKey?: string | undefined;
  readonly projectKey?: string | undefined;
  readonly spaceKey?: string | undefined;
}

const own = <T>(table: Lookup<T>, key: string): T | undefined =>
  Object.hasOwn(table, key) ? table[key] : undefined;

/**
 * Intents matching every given key, in BR4.6 order. Starts from the narrowest index and
 * filters by the remaining keys; unknown keys yield an empty list (not an error).
 */
export function selectIntents(snapshot: Snapshot, filter: IntentFilter): readonly IntentDetail[] {
  const { orgKey, projectKey, spaceKey } = filter;
  const { index } = snapshot;
  let base: readonly IntentDetail[];
  if (spaceKey !== undefined) base = own(index.intentsBySpace, spaceKey) ?? [];
  else if (projectKey !== undefined) base = own(index.intentsByProject, projectKey) ?? [];
  else if (orgKey !== undefined) base = own(index.intentsByOrg, orgKey) ?? [];
  else return snapshot.intents;
  return base.filter(
    (i) =>
      (orgKey === undefined || i.orgKey === orgKey) &&
      (projectKey === undefined || i.projectKey === projectKey),
  );
}

export const lookupKey = own;

/** Holds the current snapshot. U2's re-read manager is the only one that swaps it (BR10.5). */
export interface SnapshotStore {
  get(): Snapshot;
}

export function createSnapshotStore(snapshot: Snapshot): SnapshotStore {
  return { get: () => snapshot };
}

/**
 * NFR1.11: when nothing changed, the previous snapshot's data and indexes are reused; only a
 * new snapshotId and the read times are set.
 */
export function restampSnapshot(
  previous: Snapshot,
  outcome: ReadOutcome,
  snapshotId: string = randomUUID(),
): Snapshot {
  return Object.freeze({
    ...previous,
    snapshotId,
    readAt: outcome.readFinishedAt,
    readStartedAt: outcome.readStartedAt,
  });
}

/** BR10.5: the empty snapshot of a mode whose read failed (its failed sources included). */
export function emptySnapshot(
  dataMode: DataMode,
  times: { readStartedAt: string; readFinishedAt: string },
  failedSources: readonly SourceFailure[] = [],
): Snapshot {
  const outcome: ReadOutcome = { ...times, results: [] };
  const base = buildSnapshot(
    outcome,
    { orgs: [], projects: [], spaces: [], intents: [], issues: [] },
    { dataMode },
  );
  return Object.freeze({ ...base, failedSources, partial: failedSources.length > 0 });
}

export { UNASSIGNED_ORG_KEY };
// U30 (C58, BR301.1): the one same-snapshot retry loop of the server doors.
export { RETRY, withStableSnapshot, type AttemptResult, type RetryPolicy } from './stable.ts';
// U31 (BR311.8, BR316): the status table and the freshness rows.
export {
  freshnessTableOf,
  staleAsOfBySource,
  staleSourcesOf,
  type FreshnessInput,
  type FreshnessTable,
  type ShownStatus,
  type SourceFreshness,
  type SourceReadState,
} from './freshness.ts';
