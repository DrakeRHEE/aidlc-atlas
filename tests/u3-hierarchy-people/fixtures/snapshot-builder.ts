// Small hand-made snapshots for the U3 hierarchy and people tests (unit-test-instructions.md:
// pure functions get snapshot objects, no files). Built with the real U1/U2 builders, so the
// fixtures follow the real Snapshot shape and break when it changes.
import type { DataMode, GitLookupReason } from '../../../src/shared/contracts/index.ts';
import type {
  AuditFile,
  IntentRecord,
  ReadOutcome,
  SourceReadResult,
  SpaceRecord,
  WorkspaceRecord,
} from '../../../src/server/record-reader/index.ts';
import { buildSnapshot, type Snapshot } from '../../../src/server/snapshot/index.ts';
import { projectKeyFor } from '../../../src/server/source-registry/normalize.ts';
import {
  buildBaseDirectory,
  type KeyedWorkspace,
} from '../../../src/server/u3-hierarchy-people/directory/base.ts';
import {
  intentRecord,
  spaceRecord,
  workspaceRecord,
} from '../../u1-walking-skeleton/server/helpers/records.ts';

export { intentRecord, spaceRecord, workspaceRecord };

/** One audit file of a clone; `author: null` means unknown with `reason`. */
export function auditFile(
  cloneId: string,
  n: number,
  author: { name: string; email: string } | null,
  reason: GitLookupReason = 'no-git',
): AuditFile {
  return {
    file: `aidlc/spaces/default/intents/x/audit/${cloneId}-${n}.md`,
    cloneId,
    firstCommitAuthor: author,
    ...(author ? {} : { authorUnknownReason: reason }),
  };
}

/** An intent with the given audit files. */
export function intentWithFiles(
  slug: string,
  files: readonly AuditFile[],
  overrides: Partial<IntentRecord> = {},
): IntentRecord {
  return intentRecord({ slug, auditFiles: files, ...overrides });
}

export interface WorkspaceSpec {
  readonly sourceId: string;
  readonly remote?: string | null;
  readonly repositories?: readonly string[];
  readonly folderName?: string;
  readonly markerDisplayName?: string | null;
  readonly spaces?: readonly SpaceRecord[];
}

export function workspace(spec: WorkspaceSpec): WorkspaceRecord {
  return workspaceRecord({
    sourceId: spec.sourceId,
    remote: spec.remote ?? null,
    remoteSource: spec.remote ? 'marker' : 'none',
    ...(spec.folderName ? { folderName: spec.folderName } : {}),
    ...(spec.markerDisplayName !== undefined ? { markerDisplayName: spec.markerDisplayName } : {}),
    ...(spec.repositories ? { repositories: spec.repositories } : {}),
    spaces: spec.spaces ? [...spec.spaces] : [spaceRecord('default')],
  });
}

export interface SnapshotOptions {
  readonly snapshotId?: string;
  readonly dataMode?: DataMode;
}

/** A frozen snapshot of the given workspaces, as the U2 loader would build it. */
export function snapshotOf(
  workspaces: readonly WorkspaceRecord[],
  options: SnapshotOptions = {},
): Snapshot {
  const results: SourceReadResult[] = workspaces.map((ws) => ({
    source: { sourceId: ws.sourceId, kind: 'local', location: ws.rootPath },
    status: 'ok',
    workspace: ws,
    issues: [],
    durationMs: 1,
  }));
  const outcome: ReadOutcome = {
    readStartedAt: '2026-11-01T00:00:00.000Z',
    readFinishedAt: '2026-11-01T00:00:01.000Z',
    results,
  };
  const projectKeys = new Map<string, string>();
  const keyed: KeyedWorkspace[] = [];
  for (const ws of workspaces) {
    const projectKey = projectKeyFor(ws.remote, ws.realRootPath);
    projectKeys.set(ws.sourceId, projectKey);
    keyed.push({ projectKey, workspace: ws });
  }
  return buildSnapshot(outcome, buildBaseDirectory(keyed), {
    snapshotId: options.snapshotId ?? 'snap-u3',
    dataMode: options.dataMode ?? 'demo',
    projectKeys,
  });
}

/** A swappable snapshot store (the re-read manager's role in tests). */
export function mutableStore(initial: Snapshot) {
  let current = initial;
  return {
    get: () => current,
    set: (next: Snapshot) => {
      current = next;
    },
  };
}
