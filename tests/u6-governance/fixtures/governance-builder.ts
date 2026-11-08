// Small hand-made snapshots for the U6 rule, API and cache tests (unit-test-instructions.md:
// rule tests get snapshot objects and project lists; no files). Built with the real U1/U2
// snapshot builder, so the fixtures follow the real Snapshot shape and break when it changes.
import type {
  DataMode,
  HarnessRecord,
  PluginFolderRecord,
} from '../../../src/shared/contracts/index.ts';
import type {
  IntentRecord,
  ReadIssue,
  ReadOutcome,
  SourceKind,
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
import type { ProjectListing } from '../../../src/server/u3-hierarchy-people/directory.ts';
import {
  intentRecord,
  spaceRecord,
  workspaceRecord,
} from '../../u1-walking-skeleton/server/helpers/records.ts';

export { intentRecord, spaceRecord };

const HARNESS_OF: Readonly<Record<string, string>> = {
  '.claude': 'claude',
  '.kiro': 'kiro',
  '.codex': 'codex',
  '.cursor': 'cursor',
  '.aidlc': 'opencode',
};

/** One harness record as the U2 reader gives it (all plugin lists empty unless given). */
export function harness(dir: string, overrides: Partial<HarnessRecord> = {}): HarnessRecord {
  return {
    harness: HARNESS_OF[dir] ?? 'unknown',
    harnessDir: dir,
    stamp: null,
    stampHistory: [],
    enabledPlugins: [],
    disabledPlugins: [],
    selectedPlugins: [],
    installedHere: null,
    ...overrides,
  };
}

export const stamp = (frameworkVersion: string) => ({ frameworkVersion, distribution: 'claude' });

export interface ProjectSpec {
  /** Repository name; the project key is github.com/<org>/<name>. */
  readonly name: string;
  readonly org?: string;
  /** Made-up source id; default local-<org>-<name>. */
  readonly sourceId?: string;
  readonly kind?: SourceKind;
  /** Default: one .claude record with nothing in it. */
  readonly harnesses?: readonly HarnessRecord[];
  readonly spaces?: readonly SpaceRecord[];
  /** Issues of this source (filePath relative to the workspace). */
  readonly issues?: ReadonlyArray<Pick<ReadIssue, 'filePath' | 'reason'>>;
}

export const projectKeyOf = (p: Pick<ProjectSpec, 'name' | 'org'>): string =>
  `github.com/${p.org ?? 'demo-sample'}/${p.name}`;

export const sourceIdOf = (p: ProjectSpec): string =>
  p.sourceId ?? `local-${p.org ?? 'demo-sample'}-${p.name}`;

export function workspaceOf(p: ProjectSpec): WorkspaceRecord {
  const harnesses = p.harnesses ?? [harness('.claude')];
  return workspaceRecord({
    sourceId: sourceIdOf(p),
    remote: `https://github.com/${p.org ?? 'demo-sample'}/${p.name}`,
    remoteSource: 'marker',
    harnessDirs: harnesses.map((h) => h.harnessDir),
    harnesses,
    spaces: p.spaces ? [...p.spaces] : [spaceRecord('default')],
  });
}

/** A frozen snapshot of the given projects, as the U2 loader would build it. */
export function governanceSnapshot(
  projects: readonly ProjectSpec[],
  options: {
    snapshotId?: string;
    dataMode?: DataMode;
    /** U16: plugin folder sources of this read (snapshot.pluginFolders). */
    pluginFolders?: readonly PluginFolderRecord[];
  } = {},
): Snapshot {
  const results: SourceReadResult[] = projects.map((p) => {
    const ws = workspaceOf(p);
    return {
      source: { sourceId: ws.sourceId, kind: p.kind ?? 'local', location: ws.rootPath },
      status: 'ok',
      workspace: ws,
      issues: (p.issues ?? []).map((i) => ({ ...i, sourceId: ws.sourceId, line: null })),
      durationMs: 1,
    };
  });
  for (const folder of options.pluginFolders ?? []) {
    results.push({
      source: {
        sourceId: folder.sourceId,
        kind: folder.sample ? 'demo-plugin-folder' : 'plugin-folder',
        location: `/work/plugins/${folder.label}`,
      },
      status: 'ok',
      resultKind: 'plugin-folder',
      folder,
      issues: [],
      durationMs: 1,
    });
  }
  const outcome: ReadOutcome = {
    readStartedAt: '2026-11-01T00:00:00.000Z',
    readFinishedAt: '2026-11-01T00:00:01.000Z',
    results,
  };
  const projectKeys = new Map<string, string>();
  const keyed: KeyedWorkspace[] = [];
  for (const r of results) {
    if (r.status !== 'ok' || r.resultKind === 'plugin-folder') continue;
    const key = projectKeyFor(r.workspace.remote, r.workspace.realRootPath);
    projectKeys.set(r.source.sourceId, key);
    keyed.push({ projectKey: key, workspace: r.workspace });
  }
  return buildSnapshot(outcome, buildBaseDirectory(keyed), {
    snapshotId: options.snapshotId ?? 'snap-u6',
    dataMode: options.dataMode ?? 'demo',
    projectKeys,
  });
}

/**
 * C11 listProjects() of a snapshot without organization assignments (what U3 gives): one
 * listing per project, its sources with their kind.
 */
export function listingsOf(snapshot: Snapshot): ProjectListing[] {
  return snapshot.projects.map((p) => {
    const org = snapshot.index.orgByKey[p.orgKey];
    return {
      projectKey: p.projectKey,
      label: p.name,
      orgKey: p.orgKey,
      orgName: org?.displayName ?? p.orgKey,
      sources: snapshot.sources
        .filter((s) => s.projectKey === p.projectKey)
        .map((s) => ({
          sourceId: s.sourceId,
          kind: s.kind === 'local' || s.kind === 'git-hosting' ? s.kind : 'demo',
        })),
    };
  });
}

/** An intent record with a uuid and audit times (for the version estimate and documents). */
export function intent(
  slug: string,
  overrides: Partial<IntentRecord> & { uuid?: string } = {},
): IntentRecord {
  return intentRecord({ slug, dirName: `261001-${slug}`, ...overrides });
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
