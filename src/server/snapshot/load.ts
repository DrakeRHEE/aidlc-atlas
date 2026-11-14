// Read -> project keys -> roles -> hierarchy -> snapshot (W1 steps 4-5, W7 steps 4-7).
// U31 (BR311.1, BR311.5, BR311.8): snapshotFromTable builds the snapshot from every source's
// last good result and its state in this read (the re-read manager's SourceResult table), so a
// source that failed or is still being read keeps its last good data, marked stale.
import type { DataMode, SourceFailureReason, SourceRole } from '../../shared/contracts/index.ts';
import { buildBaseDirectory, type KeyedWorkspace } from '../u3-hierarchy-people/directory/base.ts';
import {
  isPluginFolderKind,
  isWorkspaceResult,
  readSources,
  type ReadOptions,
  type ReadOutcome,
  type SourceInput,
  type SourceReadResult,
} from '../record-reader/index.ts';
import { projectKeyFor } from '../source-registry/normalize.ts';
import { assignRoles, type RoleCandidate } from '../source-registry/register.ts';
import { freshnessTableOf, type FreshnessTable, type SourceReadState } from './freshness.ts';
import { buildSnapshot, type Snapshot } from './index.ts';

export interface LoadResult {
  readonly snapshot: Snapshot;
  readonly outcome: ReadOutcome;
  /** U2: role of every source (BR8.6). */
  readonly roles: ReadonlyMap<string, SourceRole | null>;
  readonly projectKeys: ReadonlyMap<string, string>;
}

export interface SnapshotBuildOptions {
  readonly snapshotId?: string;
  readonly dataMode?: DataMode;
}

function projectKeysOf(outcome: ReadOutcome): Map<string, string> {
  // U15 (BR107.5): only workspace results get project keys and roles; plugin folder results
  // are left out of projectKeyFor and assignRoles.
  const projectKeys = new Map<string, string>();
  for (const result of outcome.results) {
    if (!isWorkspaceResult(result)) continue;
    projectKeys.set(
      result.source.sourceId,
      projectKeyFor(result.workspace.remote, result.workspace.realRootPath),
    );
  }
  return projectKeys;
}

function candidatesOf(
  outcome: ReadOutcome,
  projectKeys: ReadonlyMap<string, string>,
): RoleCandidate[] {
  return outcome.results
    .filter((r) => !isPluginFolderKind(r.source.kind))
    .map((r) => ({
      sourceId: r.source.sourceId,
      kind: r.source.kind,
      registeredAt: r.source.registeredAt,
      projectKey: projectKeys.get(r.source.sourceId) ?? null,
      ok: r.status === 'ok',
    }));
}

/**
 * U31 (BR311.5): a source read to the end this time comes before a stale one of the same
 * project; among fresh ones, or among stale ones, the role rule is unchanged.
 */
function freshFirstRoles(
  candidates: readonly RoleCandidate[],
  fresh: (sourceId: string) => boolean,
): Map<string, SourceRole | null> {
  const first = assignRoles(candidates.filter((c) => fresh(c.sourceId)));
  const taken = new Set(
    candidates
      .filter((c) => first.get(c.sourceId) === 'primary' && c.projectKey !== null)
      .map((c) => c.projectKey),
  );
  const rest = assignRoles(candidates.filter((c) => !fresh(c.sourceId)));
  const roles = new Map(first);
  for (const c of candidates) {
    if (fresh(c.sourceId)) continue;
    const role = rest.get(c.sourceId) ?? null;
    roles.set(c.sourceId, role === 'primary' && taken.has(c.projectKey) ? 'standby' : role);
  }
  return roles;
}

function snapshotOf(
  outcome: ReadOutcome,
  options: SnapshotBuildOptions,
  roles: ReadonlyMap<string, SourceRole | null>,
  projectKeys: ReadonlyMap<string, string>,
  freshness?: FreshnessTable,
): Snapshot {
  const mode = options.dataMode ?? 'demo';
  const keyed: KeyedWorkspace[] = [];
  for (const result of outcome.results) {
    if (!isWorkspaceResult(result)) continue;
    if (mode === 'real' && roles.get(result.source.sourceId) !== 'primary') continue;
    keyed.push({
      projectKey: projectKeys.get(result.source.sourceId)!,
      workspace: result.workspace,
    });
  }
  return buildSnapshot(outcome, buildBaseDirectory(keyed), {
    projectKeys,
    dataMode: mode,
    ...(mode === 'real' ? { roles } : {}),
    ...(options.snapshotId !== undefined ? { snapshotId: options.snapshotId } : {}),
    ...(freshness ? { freshness } : {}),
  });
}

/** Builds a snapshot from an outcome. In real mode only primary sources give records (BR8.6). */
export function snapshotFromOutcome(
  outcome: ReadOutcome,
  options: SnapshotBuildOptions = {},
): Omit<LoadResult, 'outcome'> {
  const projectKeys = projectKeysOf(outcome);
  const roles =
    (options.dataMode ?? 'demo') === 'real'
      ? assignRoles(candidatesOf(outcome, projectKeys))
      : new Map<string, SourceRole | null>();
  const snapshot = snapshotOf(outcome, options, roles, projectKeys);
  return { snapshot, roles, projectKeys };
}

/** U31: one row of the SourceResult table with the source's state in this read. */
export interface TableEntry {
  readonly source: SourceInput;
  readonly read: SourceReadState;
  /** Why this read failed (read failed only). */
  readonly failureReason?: SourceFailureReason | null;
  /** The source's last good (ok) result, or null when it was never read to the end. */
  readonly result: SourceReadResult | null;
  /** When that result was read to the end (UTC ISO 8601). */
  readonly lastGoodAt: string | null;
}

export interface TableBuildOptions extends SnapshotBuildOptions {
  readonly readStartedAt: string;
  readonly readFinishedAt: string;
}

/**
 * U31 (BR311.1, BR311.2, BR311.8): the snapshot of the whole table. A source with a last good
 * result gives that data (stale unless read this time); a failed source without one shows only
 * as failed; a source still being read without one is left out (status reading, partial true).
 */
export function snapshotFromTable(
  entries: readonly TableEntry[],
  options: TableBuildOptions,
): Omit<LoadResult, 'outcome'> & { readonly table: FreshnessTable } {
  const results: SourceReadResult[] = [];
  for (const entry of entries) {
    if (entry.result !== null && entry.result.status === 'ok') results.push(entry.result);
    else if (entry.read === 'failed') {
      results.push({
        source: entry.source,
        status: 'failed',
        failureReason: entry.failureReason ?? 'read-error',
        issues: [],
        durationMs: 0,
      });
    }
  }
  const table = freshnessTableOf(
    entries.map((e) => ({
      sourceId: e.source.sourceId,
      read: e.read,
      failureReason: e.failureReason ?? null,
      lastGoodAt: e.result?.status === 'ok' ? e.lastGoodAt : null,
    })),
  );
  const outcome: ReadOutcome = {
    readStartedAt: options.readStartedAt,
    readFinishedAt: options.readFinishedAt,
    results,
  };
  const projectKeys = projectKeysOf(outcome);
  const fresh = new Set(entries.filter((e) => e.read === 'ok').map((e) => e.source.sourceId));
  const roles =
    (options.dataMode ?? 'demo') === 'real'
      ? freshFirstRoles(candidatesOf(outcome, projectKeys), (id) => fresh.has(id))
      : new Map<string, SourceRole | null>();
  const snapshot = snapshotOf(outcome, options, roles, projectKeys, table);
  return { snapshot, roles, projectKeys, table };
}

export async function loadSnapshot(
  sources: readonly SourceInput[],
  options: ReadOptions & SnapshotBuildOptions = {},
): Promise<LoadResult> {
  const outcome = await readSources(sources, options);
  return { ...snapshotFromOutcome(outcome, options), outcome };
}
