// Organization hierarchy (BR2.4-BR2.7, BR5.6, base for AC2.2.3).
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { toStatusGroup } from '../../../src/shared/contracts/index.ts';
import {
  buildBaseDirectory as buildDirectory,
  harnessesOf,
  orgOf,
} from '../../../src/server/u3-hierarchy-people/directory/base.ts';
import { loadSnapshot } from '../../../src/server/snapshot/load.ts';
import { listDemoSources } from '../../../src/server/u1-walking-skeleton/demo-sources.ts';
import { APP_ROOT, DEMO_ROOT } from './helpers/demo.ts';
import { intentRecord, spaceRecord, workspaceRecord } from './helpers/records.ts';

async function demoSnapshot() {
  const sources = await listDemoSources(APP_ROOT, { includeSelf: false });
  return (await loadSnapshot(sources)).snapshot;
}

describe('org directory', () => {
  // U15 (BR114.1): the studio workspace (demo-platform) adds 1 project, 1 team and 1 intent.
  it('maps the demo data to 2 organizations plus unassigned, 5 projects and 7 teams', async () => {
    const snapshot = await demoSnapshot();
    expect(snapshot.orgs.map((o) => [o.orgKey, o.name, o.projectCount, o.intentCount])).toEqual([
      ['github.com/demo-data', 'demo-data', 1, 3],
      ['github.com/demo-platform', 'demo-platform', 3, 6],
      ['unassigned', 'unassigned', 1, 1],
    ]);
    expect(snapshot.projects.map((p) => p.projectKey)).toEqual([
      'github.com/demo-platform/billing',
      'github.com/demo-data/insights',
      'github.com/demo-platform/orders',
      `path:${realpathSync(join(DEMO_ROOT, 'sandbox'))}`,
      'github.com/demo-platform/studio',
    ]);
    expect(snapshot.spaces).toHaveLength(7);
  });

  it('makes the per-organization sums, unassigned included, equal the totals', async () => {
    const snapshot = await demoSnapshot();
    const sum = (key: 'projectCount' | 'intentCount') =>
      snapshot.orgs.reduce((n, o) => n + o[key], 0);
    expect(sum('intentCount')).toBe(snapshot.intents.length);
    expect(sum('intentCount')).toBe(10); // U15: + the studio intent
    expect(sum('projectCount')).toBe(snapshot.projects.length);
  });

  it('keeps organizations with the same owner on different hosts apart', () => {
    const dir = buildDirectory([
      { projectKey: 'github.com/Acme/web', workspace: workspaceRecord({ sourceId: 'a' }) },
      { projectKey: 'gitlab.example.test/acme/web', workspace: workspaceRecord({ sourceId: 'b' }) },
      { projectKey: 'github.com/acme/api', workspace: workspaceRecord({ sourceId: 'c' }) },
    ]);
    expect(dir.orgs.map((o) => [o.orgKey, o.host, o.projectCount])).toEqual([
      ['github.com/acme', 'github.com', 2],
      ['gitlab.example.test/acme', 'gitlab.example.test', 1],
    ]);
    expect(orgOf('github.com/only-owner')).toMatchObject({ orgKey: 'unassigned' });
  });

  it('keeps the first of two workspaces with the same key and reports duplicate-project', () => {
    const first = workspaceRecord({
      sourceId: 'demo:first',
      spaces: [spaceRecord('default', [intentRecord({ slug: 'one' })])],
    });
    const second = workspaceRecord({
      sourceId: 'demo:second',
      spaces: [spaceRecord('default', [intentRecord({ slug: 'two' })])],
    });
    const dir = buildDirectory([
      { projectKey: 'github.com/demo-team/app', workspace: first },
      { projectKey: 'github.com/demo-team/app', workspace: second },
    ]);
    expect(dir.projects).toHaveLength(1);
    expect(dir.intents.map((i) => i.label)).toEqual(['one']);
    expect(dir.orgs[0]?.intentCount).toBe(1);
    expect(dir.issues).toEqual([
      { sourceId: 'demo:second', filePath: '.', line: null, reason: 'duplicate-project' },
    ]);
  });

  it('names projects by marker displayName, then repository name, then folder name', () => {
    const dir = buildDirectory([
      {
        projectKey: 'github.com/demo-team/marked',
        workspace: workspaceRecord({ sourceId: 'a', markerDisplayName: 'Shown Name' }),
      },
      {
        projectKey: 'github.com/demo-team/repo-name',
        workspace: workspaceRecord({ sourceId: 'b' }),
      },
      {
        projectKey: 'path:/work/folder',
        workspace: workspaceRecord({ sourceId: 'c', folderName: 'folder-name' }),
      },
    ]);
    expect(dir.projects.map((p) => p.name)).toEqual(['Shown Name', 'repo-name', 'folder-name']);
    expect(dir.projects[2]?.orgKey).toBe('unassigned');
  });

  it('groups statuses after trimming and lower-casing, and counts every status', () => {
    expect(['in-flight', ' Complete ', 'ARCHIVED', 'paused', ''].map(toStatusGroup)).toEqual([
      'in-progress',
      'complete',
      'archived',
      'other',
      'other',
    ]);
    const dir = buildDirectory([
      {
        projectKey: 'github.com/demo-team/app',
        workspace: workspaceRecord({
          sourceId: 'a',
          spaces: [
            spaceRecord(
              'default',
              ['in-flight', 'complete', 'archived', 'paused'].map((status, i) =>
                intentRecord({ slug: `s${i}`, status }),
              ),
            ),
          ],
        }),
      },
    ]);
    expect(dir.orgs[0]?.intentCount).toBe(4);
    expect(dir.spaces[0]?.intentCount).toBe(4);
    expect(dir.intents.map((i) => i.status)).toEqual([
      'in-flight',
      'complete',
      'archived',
      'paused',
    ]);
  });

  it('derives harnesses from the harness folders at the workspace root', () => {
    expect(harnessesOf(['.claude'])).toEqual({ project: ['claude'], intent: 'claude' });
    expect(harnessesOf(['.claude', '.kiro', '.aidlc'])).toEqual({
      project: ['claude', 'kiro', 'opencode'],
      intent: 'unknown',
    });
    expect(harnessesOf([])).toEqual({ project: ['unknown'], intent: 'unknown' });
    expect(harnessesOf(['.codex', '.cursor']).project).toEqual(['codex', 'cursor']);
  });
});
