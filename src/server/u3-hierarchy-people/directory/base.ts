// Base organization -> project -> team -> intent hierarchy of the snapshot (OrgDirectory,
// BR2.4-BR2.7, BR5.6). Moved here from U1's src/server/org-directory/build.ts (BR24.1); the
// behaviour is unchanged, only displayName and kind (added to C2 by U3) are filled.
// Pure: takes the reader's workspaces with their SourceRegistry project keys. U3's own
// hierarchy (assignments, repos.json bundles, name suffixes) is built on top in build.ts.
import {
  UNASSIGNED_ORG_KEY,
  type Harness,
  type IntentDetail,
  type OrgSummary,
  type ProjectSummary,
  type SpaceSummary,
} from '../../../shared/contracts/index.ts';
import type { ReadIssue, WorkspaceRecord } from '../../record-reader/index.ts';
import { PATH_KEY_PREFIX } from '../../source-registry/normalize.ts';

export interface KeyedWorkspace {
  readonly projectKey: string;
  readonly workspace: WorkspaceRecord;
}

export interface Directory {
  readonly orgs: OrgSummary[];
  readonly projects: ProjectSummary[];
  readonly spaces: SpaceSummary[];
  readonly intents: IntentDetail[];
  /** duplicate-project issues found while merging (BR2.4). */
  readonly issues: ReadIssue[];
}

/** Display name of the unassigned group (BR16.6; the UI shows its own translated label). */
export const UNASSIGNED_DISPLAY_NAME = '미분류';

const HARNESS_BY_DIR: Readonly<Record<string, Harness>> = {
  '.claude': 'claude',
  '.kiro': 'kiro',
  '.codex': 'codex',
  '.cursor': 'cursor',
  '.aidlc': 'opencode',
};

/** BR2.7: harnesses of a project and the harness its intents get. */
export function harnessesOf(harnessDirs: readonly string[]): {
  project: Harness[];
  intent: Harness;
} {
  const found = harnessDirs.map((d) => HARNESS_BY_DIR[d]).filter((h): h is Harness => !!h);
  const unique = [...new Set(found)];
  return {
    project: unique.length > 0 ? unique : ['unknown'],
    intent: unique.length === 1 && unique[0] ? unique[0] : 'unknown',
  };
}

/** BR2.5: organization from a project key; keys need host/owner/repo to have an owner. */
export function orgOf(projectKey: string): { orgKey: string; host: string | null; name: string } {
  const segments = projectKey.startsWith(PATH_KEY_PREFIX) ? [] : projectKey.split('/');
  const [host, owner] = segments;
  if (segments.length < 3 || !host || !owner) {
    return { orgKey: UNASSIGNED_ORG_KEY, host: null, name: UNASSIGNED_ORG_KEY };
  }
  return { orgKey: `${host.toLowerCase()}/${owner.toLowerCase()}`, host, name: owner };
}

/** BR2.6: marker displayName, then the remote's last path segment, then the folder name. */
export function projectNameOf(projectKey: string, workspace: WorkspaceRecord): string {
  if (workspace.markerDisplayName) return workspace.markerDisplayName;
  if (!projectKey.startsWith(PATH_KEY_PREFIX)) {
    const last = projectKey.split('/').pop();
    if (last) return last;
  }
  return workspace.folderName;
}

/** C2 key of a team: the project key and the space folder name (BR2.4). */
export const spaceKeyOf = (projectKey: string, spaceName: string): string =>
  `${projectKey}/${spaceName}`;

/**
 * C2 IntentSummary.intentKey: the team key and the record folder name. U14 (C29) builds its
 * progress lookup with the same function, so the two keys can never drift apart.
 */
export const intentKeyOf = (projectKey: string, spaceName: string, dirName: string): string =>
  `${spaceKeyOf(projectKey, spaceName)}/${dirName}`;

function addProject(dir: Directory, keyed: KeyedWorkspace, orgs: Map<string, OrgSummary>): void {
  const { projectKey, workspace } = keyed;
  const org = orgOf(projectKey);
  const name = projectNameOf(projectKey, workspace);
  const harness = harnessesOf(workspace.harnessDirs);
  let projectIntents = 0;
  for (const space of workspace.spaces) {
    const spaceKey = spaceKeyOf(projectKey, space.name);
    for (const record of space.intents) {
      dir.intents.push({
        intentKey: intentKeyOf(projectKey, space.name, record.dirName),
        spaceKey,
        projectKey,
        orgKey: org.orgKey,
        orgName: org.name,
        projectName: name,
        spaceName: space.name,
        label: record.slug,
        scope: record.scope ?? record.stateScope ?? '',
        status: record.status,
        currentStage: record.currentStage,
        startedAt: record.startedAt,
        harness: harness.intent,
        phaseProgress: record.phaseProgress ?? {},
      });
    }
    projectIntents += space.intents.length;
    dir.spaces.push({
      spaceKey,
      projectKey,
      projectName: name,
      name: space.name,
      intentCount: space.intents.length,
      orgKey: org.orgKey,
    });
  }
  dir.projects.push({
    projectKey,
    name,
    orgKey: org.orgKey,
    orgSource: 'auto',
    harnesses: harness.project,
    spaceCount: workspace.spaces.length,
    intentCount: projectIntents,
  });
  const isUnassigned = org.orgKey === UNASSIGNED_ORG_KEY;
  const existing = orgs.get(org.orgKey) ?? {
    orgKey: org.orgKey,
    name: org.name,
    host: org.host,
    isUnassigned,
    projectCount: 0,
    intentCount: 0,
    displayName: isUnassigned ? UNASSIGNED_DISPLAY_NAME : org.name,
    kind: isUnassigned ? 'unassigned' : 'auto',
  };
  orgs.set(org.orgKey, {
    ...existing,
    projectCount: existing.projectCount + 1,
    intentCount: existing.intentCount + projectIntents,
  });
}

/**
 * Builds the hierarchy in source order. A project key seen before is skipped with a
 * duplicate-project issue, so nothing is counted twice (BR2.4). Counts include every
 * status, so the per-organization sums (unassigned included) equal the total (BR5.6).
 */
export function buildBaseDirectory(workspaces: readonly KeyedWorkspace[]): Directory {
  const dir: Directory = { orgs: [], projects: [], spaces: [], intents: [], issues: [] };
  const orgs = new Map<string, OrgSummary>();
  const seen = new Set<string>();
  for (const keyed of workspaces) {
    if (seen.has(keyed.projectKey)) {
      dir.issues.push({
        sourceId: keyed.workspace.sourceId,
        filePath: '.',
        line: null,
        reason: 'duplicate-project',
      });
      continue;
    }
    seen.add(keyed.projectKey);
    addProject(dir, keyed, orgs);
  }
  dir.orgs.push(...orgs.values());
  return dir;
}
