// U3 hierarchy (W11; BR16.1, BR16.2, BR16.6, BR16.7, BR17.1, BR17.2, AC2.2.3, AC2.3.1-AC2.3.4,
// AC2.4.2, AC2.5.2, NFR6.28, NFR6.30). Pure function over snapshot objects.
import { describe, expect, it } from 'vitest';
import { loadSnapshot } from '../../../src/server/snapshot/load.ts';
import type { StoredAssignment } from '../../../src/server/u3-hierarchy-people/directory/assignments.ts';
import { buildDirectory } from '../../../src/server/u3-hierarchy-people/directory/build.ts';
import { listDemoSources } from '../../../src/server/u1-walking-skeleton/demo-sources.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeRandom } from '../fixtures/synth-directory.ts';
import { intentRecord, snapshotOf, spaceRecord, workspace } from '../fixtures/snapshot-builder.ts';

const assigned = (
  projectKey: string,
  orgKey: string,
  orgName: string,
  n = 0,
): StoredAssignment => ({
  projectKey,
  orgKey,
  orgName,
  assignedAt: `2026-11-01T00:00:0${n}.000Z`,
});

const withIntents = (n: number, prefix: string) => [
  spaceRecord(
    'default',
    Array.from({ length: n }, (_, i) => intentRecord({ slug: `${prefix}-${i}` })),
  ),
];

describe('U3 hierarchy', () => {
  it('maps a project to the Git organization of its remote and keeps the U1 demo hierarchy (AC2.3.1)', async () => {
    const dir = buildDirectory(
      snapshotOf([workspace({ sourceId: 'a', remote: 'https://github.com/Acme/web.git' })]),
      [],
    );
    expect(dir.projects[0]).toMatchObject({
      orgKey: 'github.com/acme',
      orgSource: 'auto',
      autoOrgKey: 'github.com/acme',
      unassignedReason: null,
      repositories: ['github.com/Acme/web'],
    });
    expect(dir.orgs[0]).toMatchObject({ name: 'Acme', kind: 'auto', displayName: 'Acme' });
    const sources = await listDemoSources(APP_ROOT, { includeSelf: false });
    const demo = buildDirectory((await loadSnapshot(sources)).snapshot, []);
    // U15 (BR114.1): the studio workspace (demo-platform) adds 1 project, 1 team, 1 intent.
    expect(demo.orgs.map((o) => [o.orgKey, o.name, o.projectCount, o.intentCount])).toEqual([
      ['github.com/demo-data', 'demo-data', 1, 3],
      ['github.com/demo-platform', 'demo-platform', 3, 6],
      ['unassigned', 'unassigned', 1, 1],
    ]);
    expect(demo.counts).toMatchObject({
      orgCount: 2,
      projectCount: 5,
      spaceCount: 7,
      intentCount: 10,
    });
  });

  it('leaves projects unassigned without a remote or across Git organizations, with the reason (AC2.3.2)', () => {
    const dir = buildDirectory(
      snapshotOf([
        workspace({ sourceId: 'none', folderName: 'loose' }),
        workspace({
          sourceId: 'mixed',
          remote: 'https://github.com/acme/root',
          repositories: ['https://github.com/acme/web', 'https://gitlab.com/other/api'],
        }),
        workspace({
          sourceId: 'partial',
          remote: 'https://github.com/acme/tools',
          repositories: ['not a remote', 'https://github.com/acme/tools'],
        }),
      ]),
      [],
    );
    const byName = new Map(dir.projects.map((p) => [p.name, p]));
    expect(byName.get('loose')).toMatchObject({
      orgKey: 'unassigned',
      unassignedReason: 'no-remote',
      repositories: [],
    });
    expect(byName.get('root')).toMatchObject({
      orgKey: 'unassigned',
      unassignedReason: 'mixed-orgs',
    });
    expect(byName.get('tools')).toMatchObject({
      orgKey: 'github.com/acme',
      unassignedReason: null,
    });
    expect(dir.counts.unassignedProjectCount).toBe(2);
    expect(dir.orgs.at(-1)).toMatchObject({
      isUnassigned: true,
      projectCount: 2,
      displayName: '미분류',
    });
  });

  it('shows the two repositories of a repos.json bundle on one project keyed by its root (AC2.4.2)', () => {
    const dir = buildDirectory(
      snapshotOf([
        workspace({
          sourceId: 'bundle',
          remote: 'https://github.com/acme/platform',
          repositories: ['https://github.com/acme/web.git', 'git@github.com:acme/api.git'],
          spaces: withIntents(2, 'b'),
        }),
      ]),
      [],
    );
    expect(dir.projects).toHaveLength(1);
    expect(dir.projects[0]).toMatchObject({
      projectKey: 'github.com/acme/platform',
      orgKey: 'github.com/acme',
      repositories: ['github.com/acme/web', 'github.com/acme/api'],
    });
  });

  it('lets an assignment win over the automatic organization and reverts to it (AC2.3.3)', () => {
    const snapshot = snapshotOf([
      workspace({
        sourceId: 'a',
        remote: 'https://github.com/acme/web',
        spaces: withIntents(2, 'a'),
      }),
      workspace({ sourceId: 'loose', folderName: 'loose', spaces: withIntents(1, 'l') }),
    ]);
    const loose = snapshot.projects.find((p) => p.name === 'loose')!.projectKey;
    const dir = buildDirectory(snapshot, [
      assigned(loose, 'admin/platform', 'Platform'),
      assigned('github.com/acme/web', 'admin/platform', 'Platform', 1),
      assigned('path:/gone', 'admin/old', 'Old'),
    ]);
    expect(dir.orgs.map((o) => [o.orgKey, o.kind, o.projectCount, o.intentCount])).toEqual([
      ['admin/platform', 'admin', 2, 3],
    ]);
    expect(dir.projectByKey.get('github.com/acme/web')).toMatchObject({
      orgSource: 'admin',
      autoOrgKey: 'github.com/acme',
    });
    expect(dir.counts.unassignedProjectCount).toBe(0);
    expect(dir.intents.every((i) => i.detail.orgKey === 'admin/platform')).toBe(true);
    const reverted = buildDirectory(snapshot, []);
    expect(reverted.orgs.map((o) => o.orgKey)).toEqual(['github.com/acme', 'unassigned']);
    expect(reverted.projectByKey.get('github.com/acme/web')?.orgSource).toBe('auto');
  });

  it('keeps same-name organizations apart and names them as BR16.6 says (AC2.3.4)', () => {
    const snapshot = snapshotOf([
      workspace({ sourceId: 'a', remote: 'https://github.com/acme/one' }),
      workspace({ sourceId: 'b', remote: 'https://gitlab.com/acme/two' }),
      workspace({ sourceId: 'c', remote: 'https://github.com/platform/three' }),
      workspace({ sourceId: 'd', folderName: 'four' }),
      workspace({ sourceId: 'e', remote: 'https://github.com/orders/five' }),
    ]);
    const four = snapshot.projects.find((p) => p.name === 'four')!.projectKey;
    const dir = buildDirectory(snapshot, [assigned(four, 'admin/platform', 'Platform')]);
    expect(Object.fromEntries(dir.orgs.map((o) => [o.orgKey, o.displayName]))).toEqual({
      'github.com/acme': 'acme (github.com)',
      'gitlab.com/acme': 'acme (gitlab.com)',
      'github.com/platform': 'platform (github.com)',
      'admin/platform': 'Platform (관리자)',
      'github.com/orders': 'orders',
    });
  });

  it('keeps teams with the same name in different projects apart (AC2.5.2)', () => {
    const dir = buildDirectory(
      snapshotOf([
        workspace({
          sourceId: 'a',
          remote: 'https://github.com/acme/web',
          spaces: withIntents(1, 'w'),
        }),
        workspace({
          sourceId: 'b',
          remote: 'https://github.com/acme/api',
          spaces: withIntents(2, 'p'),
        }),
      ]),
      [],
    );
    const teams = dir.spaces.filter((s) => s.name === 'default');
    expect(teams.map((s) => [s.spaceKey, s.projectName, s.intentCount])).toEqual([
      ['github.com/acme/web/default', 'web', 1],
      ['github.com/acme/api/default', 'api', 2],
    ]);
    expect(dir.search.space.map((s) => s.context)).toEqual(['acme › web', 'acme › api']);
  });

  it('adds organization totals up to the overall totals in 300 random setups (AC2.2.3, NFR6.28)', () => {
    const random = makeRandom(77);
    for (let round = 0; round < 300; round += 1) {
      const owners = Math.floor(random() * 21);
      const count = 1 + Math.floor(random() * 12);
      const workspaces = Array.from({ length: count }, (_, p) => {
        const roll = random();
        const owner = `o${Math.floor(random() * Math.max(owners, 1))}`;
        return workspace({
          sourceId: `r${round}-${p}`,
          folderName: `f${round}-${p}`,
          remote:
            roll < 0.15 || owners === 0
              ? null
              : `https://${roll < 0.3 ? 'gitlab.com' : 'github.com'}/${owner}/p${p}`,
          spaces: withIntents(Math.floor(random() * 4), `i${p}`),
        });
      });
      const snapshot = snapshotOf(workspaces);
      const assignments = snapshot.projects
        .filter(() => random() < 0.3)
        .map((p, n) =>
          assigned(
            p.projectKey,
            `admin/${random() < 0.5 ? 'a' : 'B'}`,
            random() < 0.5 ? 'a' : 'B',
            n % 10,
          ),
        );
      const dir = buildDirectory(snapshot, assignments);
      expect(dir.invariant.ok, `round ${round}`).toBe(true);
      expect(dir.orgs.reduce((n, o) => n + o.intentCount, 0)).toBe(dir.intents.length);
      expect(dir.orgs.reduce((n, o) => n + o.projectCount, 0)).toBe(dir.projects.length);
    }
  });

  it('logs one directory-invariant-failed line with counts only when totals do not add up (NFR6.30)', () => {
    const snapshot = snapshotOf([
      workspace({
        sourceId: 'a',
        remote: 'https://github.com/acme/web',
        spaces: withIntents(1, 'x'),
      }),
    ]);
    const ghost = { ...snapshot.intents[0]!, intentKey: 'ghost/default/x', projectKey: 'ghost' };
    const broken = { ...snapshot, intents: [...snapshot.intents, ghost] };
    const log = memoryLogger();
    const dir = buildDirectory(broken, [], { logger: log.logger });
    expect(dir.invariant).toEqual({
      ok: false,
      intents: 2,
      intentSum: 1,
      projects: 1,
      projectSum: 1,
    });
    const lines = log.lines().filter((l) => l.event === 'directory-invariant-failed');
    expect(lines).toEqual([
      expect.objectContaining({ level: 50, intents: 2, intentSum: 1, projects: 1, projectSum: 1 }),
    ]);
    expect(log.text()).not.toContain('github.com/acme');
  });
});
