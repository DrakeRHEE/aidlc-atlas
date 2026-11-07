// Read -> project keys -> roles -> hierarchy -> snapshot (W1 steps 4-5, W7 steps 4-7).
import type { DataMode, SourceRole } from '../../shared/contracts/index.ts';
import { buildBaseDirectory, type KeyedWorkspace } from '../u3-hierarchy-people/directory/base.ts';
import {
  isPluginFolderKind,
  isWorkspaceResult,
  readSources,
  type ReadOptions,
  type ReadOutcome,
  type SourceInput,
} from '../record-reader/index.ts';
import { projectKeyFor } from '../source-registry/normalize.ts';
import { assignRoles } from '../source-registry/register.ts';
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

/** Builds a snapshot from an outcome. In real mode only primary sources give records (BR8.6). */
export function snapshotFromOutcome(
  outcome: ReadOutcome,
  options: SnapshotBuildOptions = {},
): Omit<LoadResult, 'outcome'> {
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
  const mode = options.dataMode ?? 'demo';
  const roles =
    mode === 'real'
      ? assignRoles(
          outcome.results
            .filter((r) => !isPluginFolderKind(r.source.kind))
            .map((r) => ({
              sourceId: r.source.sourceId,
              kind: r.source.kind,
              registeredAt: r.source.registeredAt,
              projectKey: projectKeys.get(r.source.sourceId) ?? null,
              ok: r.status === 'ok',
            })),
        )
      : new Map<string, SourceRole | null>();
  const keyed: KeyedWorkspace[] = [];
  for (const result of outcome.results) {
    if (!isWorkspaceResult(result)) continue;
    if (mode === 'real' && roles.get(result.source.sourceId) !== 'primary') continue;
    keyed.push({
      projectKey: projectKeys.get(result.source.sourceId)!,
      workspace: result.workspace,
    });
  }
  const snapshot = buildSnapshot(outcome, buildBaseDirectory(keyed), {
    projectKeys,
    dataMode: mode,
    ...(mode === 'real' ? { roles } : {}),
    ...(options.snapshotId !== undefined ? { snapshotId: options.snapshotId } : {}),
  });
  return { snapshot, roles, projectKeys };
}

export async function loadSnapshot(
  sources: readonly SourceInput[],
  options: ReadOptions & SnapshotBuildOptions = {},
): Promise<LoadResult> {
  const outcome = await readSources(sources, options);
  return { ...snapshotFromOutcome(outcome, options), outcome };
}
