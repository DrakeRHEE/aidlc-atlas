// C4 routes (BR16.3-BR16.5, BR16.8, BR18.6, BR18.8, NFR2.16, NFR2.20, NFR2.22, NFR6.26,
// NFR6.27, NFR6.31, NFR9.8) through Fastify inject.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PEOPLE_REQUIRED_FIELDS,
  type DashboardCounts,
  type OrgAssignment,
  type PeopleMapping,
  type PeopleView,
} from '../../../src/shared/contracts/index.ts';
import { call, demoSnapshot, enc, u3App, type U3App } from '../fixtures/app.ts';
import { snapshotOf, workspace } from '../fixtures/snapshot-builder.ts';

const apps: U3App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});
async function demo(options: Parameters<typeof u3App>[0] = {}) {
  const app = await u3App(options);
  apps.push(app);
  return app;
}

const SANDBOX_NAME = 'sandbox';
const mappingOf = async (app: U3App['app']) =>
  (await call(app, 'GET', '/api/v1/people/mapping')).body.data as PeopleMapping;

describe('U3 people and assignment routes', () => {
  it('answers /people with people, unresolved clones, suggestions and the counts (NFR6.31)', async () => {
    const { app } = await demo();
    const res = await call(app, 'GET', '/api/v1/people');
    expect(res.status).toBe(200);
    const data = res.body.data as PeopleView;
    expect(data.people.map((p) => p.displayName)).toEqual([
      'Kim Minji',
      'Lee Jun',
      'Park Seoyeon',
      'park seoyeon',
    ]);
    // U15 (BR114.1): the studio clone is not in the sample mapping table, so it is unresolved.
    expect(data.unresolvedClones.map((c) => c.projectName).sort()).toEqual([
      'billing',
      'orders',
      SANDBOX_NAME,
      'studio',
    ]);
    expect(data.mergeSuggestions).toEqual([
      { normalizedName: 'parkseoyeon', personIds: ['p-2a9e4f7b3d58', 'p-3c5d8e1f6a73'] },
    ]);
    expect(res.body.meta).toMatchObject({
      unresolvedClones: 4,
      unresolvedBots: 0,
      demoMappingBroken: false,
      peoplePage: { page: 1, pageSize: 50, total: 4 },
      unresolvedPage: { page: 1, pageSize: 50, total: 4 },
    });
    const missing = [
      ...data.people.flatMap((p) => PEOPLE_REQUIRED_FIELDS.PersonSummary.filter((f) => !(f in p))),
      ...data.attributions.flatMap((a) =>
        PEOPLE_REQUIRED_FIELDS.CloneAttribution.filter((f) => !(f in a)),
      ),
      ...PEOPLE_REQUIRED_FIELDS.PeopleView.filter((f) => !(f in data)),
    ];
    expect(missing).toEqual([]);
  });

  it('saves the mapping table, refuses bad tables, stale bases and bodies over 2 MB (BR18.6)', async () => {
    const { app, double } = await demo({
      snapshot: snapshotOf([workspace({ sourceId: 'a', remote: 'https://github.com/acme/web' })], {
        dataMode: 'real',
      }),
    });
    const people = [
      { personId: 'p-000000000001', displayName: 'Test Person', emails: ['t@example.com'] },
    ];
    const saved = await call(app, 'PUT', '/api/v1/people/mapping', {
      mapping: { people, cloneLinks: [], botOverrides: [] },
      baseUpdatedAt: null,
    });
    expect(saved.status).toBe(200);
    const updatedAt = (saved.body.data as PeopleMapping).updatedAt;
    expect(updatedAt).not.toBeNull();
    const file = join(double.dataDir, 'people-mapping.json');
    const before = readFileSync(file, 'utf8');
    const bad = await call(app, 'PUT', '/api/v1/people/mapping', {
      mapping: {
        people: [{ ...people[0], emails: ['wrong-address'] }],
        cloneLinks: [],
        botOverrides: [],
      },
      baseUpdatedAt: updatedAt,
    });
    expect(bad.status).toBe(400);
    expect(bad.body.error?.details).toMatchObject({
      fields: [{ field: 'people[0].emails[0]', reason: 'format' }],
    });
    expect(bad.text).not.toContain('wrong-address');
    const stale = await call(app, 'PUT', '/api/v1/people/mapping', {
      mapping: { people, cloneLinks: [], botOverrides: [] },
      baseUpdatedAt: null,
    });
    expect(stale.status).toBe(409);
    expect(stale.body.error).toMatchObject({
      code: 'CONFLICT',
      details: { reason: 'stale-mapping' },
    });
    const huge = JSON.stringify({
      mapping: { people, cloneLinks: [], botOverrides: [], pad: 'x'.repeat(2 * 1024 * 1024) },
      baseUpdatedAt: updatedAt,
    });
    expect((await call(app, 'PUT', '/api/v1/people/mapping', huge)).status).toBe(413);
    expect(readFileSync(file, 'utf8')).toBe(before);
  });

  it('resets the demo mapping with DELETE in demo mode and answers 404 in real mode (BR18.8)', async () => {
    const { app } = await demo();
    const base = await mappingOf(app);
    const changed = await call(app, 'PUT', '/api/v1/people/mapping', {
      mapping: { people: base.people, cloneLinks: [], botOverrides: [] },
      baseUpdatedAt: base.updatedAt,
    });
    expect(changed.status).toBe(200);
    expect((await mappingOf(app)).cloneLinks).toEqual([]);
    const reset = await call(app, 'DELETE', '/api/v1/people/mapping');
    expect(reset.status).toBe(200);
    expect((reset.body.data as PeopleMapping).cloneLinks).toHaveLength(base.cloneLinks.length);
    expect(reset.body.meta).toMatchObject({ isDemoBase: true });
    const real = await demo({ snapshot: await demoSnapshot('real') });
    expect((await call(real.app, 'DELETE', '/api/v1/people/mapping')).status).toBe(404);
  });

  it('assigns, lists and reverts organizations, and the dashboard follows (BR16.3, BR16.4)', async () => {
    const { app } = await demo();
    const dash = async () =>
      (await call(app, 'GET', '/api/v1/dashboard')).body.data as DashboardCounts;
    const sandbox = (await dash()).orgs.find((o) => o.isUnassigned)!;
    expect(sandbox.projectCount).toBe(1);
    const projects = (await call(app, 'GET', `/api/v1/orgs/${enc('unassigned')}/projects`)).body
      .data as Array<{ projectKey: string }>;
    const key = projects[0]!.projectKey;
    const put = await call(app, 'PUT', '/api/v1/org-assignments', {
      projectKey: key,
      orgName: 'Sandbox Team',
    });
    expect(put.status).toBe(200);
    expect(put.body.data).toMatchObject({
      orgKey: 'admin/sandbox-team',
      orgName: 'Sandbox Team',
      inSnapshot: true,
    });
    expect((await dash()).unassignedProjectCount).toBe(0);
    const list = (await call(app, 'GET', '/api/v1/org-assignments')).body.data as OrgAssignment[];
    expect(list).toEqual([expect.objectContaining({ projectKey: key, inSnapshot: true })]);
    expect(
      (
        await call(app, 'PUT', '/api/v1/org-assignments', {
          projectKey: 'path:/nope',
          orgName: 'X',
        })
      ).status,
    ).toBe(404);
    expect((await call(app, 'PUT', '/api/v1/org-assignments', { projectKey: key })).status).toBe(
      400,
    );
    expect((await call(app, 'DELETE', `/api/v1/org-assignments/${enc(key)}`)).status).toBe(204);
    expect((await call(app, 'DELETE', `/api/v1/org-assignments/${enc(key)}`)).status).toBe(404);
    expect((await dash()).unassignedProjectCount).toBe(1);
  });

  it('answers 400 contains-token when an organization name holds a token value (BR6.6)', async () => {
    const token = 'tok-supersecret-0123456789';
    vi.stubEnv('AIDLC_ATLAS_U3_TEST_TOKEN', token);
    try {
      const { app, double } = await demo();
      await double.settings.addSource({
        sourceId: 'git-0000000000aa',
        kind: 'git-hosting',
        location: 'https://git.example.com/demo/r',
        tokenEnvVar: 'AIDLC_ATLAS_U3_TEST_TOKEN',
        registeredAt: '2026-11-01T00:00:00Z',
      });
      const projects = (await call(app, 'GET', `/api/v1/orgs/${enc('unassigned')}/projects`)).body
        .data as Array<{ projectKey: string }>;
      const put = await call(app, 'PUT', '/api/v1/org-assignments', {
        projectKey: projects[0]!.projectKey,
        orgName: `Team ${token}`,
      });
      expect(put.status).toBe(400);
      expect(put.body.error?.details).toMatchObject({
        fields: [{ field: 'orgName', reason: 'contains-token' }],
      });
      expect(put.text).not.toContain(token);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('keeps assignments of projects that left the snapshot and applies them again (NFR6.27)', async () => {
    const { app, store } = await demo();
    const full = store.get();
    const key = full.projects.find((p) => p.name === 'orders')!.projectKey;
    await call(app, 'PUT', '/api/v1/org-assignments', { projectKey: key, orgName: 'Commerce' });
    store.set(
      snapshotOf([workspace({ sourceId: 'x', remote: 'https://github.com/acme/web' })], {
        snapshotId: 'other',
      }),
    );
    const list = (await call(app, 'GET', '/api/v1/org-assignments')).body.data as OrgAssignment[];
    expect(list).toEqual([expect.objectContaining({ projectKey: key, inSnapshot: false })]);
    store.set(full);
    const project = (await call(app, 'GET', `/api/v1/projects/${enc(key)}`)).body.data as {
      orgKey: string;
    };
    expect(project.orgKey).toBe('admin/commerce');
  });

  it('answers 409 to every save while the data mode is being switched (BR16.8)', async () => {
    const { app } = await demo({ settingsMode: 'real' });
    const attempts = [
      await call(app, 'PUT', '/api/v1/people/mapping', {
        mapping: { people: [], cloneLinks: [], botOverrides: [] },
        baseUpdatedAt: null,
      }),
      await call(app, 'DELETE', '/api/v1/people/mapping'),
      await call(app, 'PUT', '/api/v1/org-assignments', { projectKey: 'x', orgName: 'X' }),
      await call(app, 'DELETE', `/api/v1/org-assignments/${enc('x')}`),
    ];
    expect(attempts.map((a) => a.status)).toEqual([409, 409, 409, 409]);
    expect(attempts.map((a) => (a.body.error?.details as { reason: string }).reason)).toEqual(
      Array(4).fill('mode-switching'),
    );
  });

  it('refuses the four state-changing routes from another origin or without one (NFR2.20)', async () => {
    const { app } = await demo();
    const routes: Array<['PUT' | 'DELETE', string, object | undefined]> = [
      ['PUT', '/api/v1/people/mapping', { mapping: {}, baseUpdatedAt: null }],
      ['DELETE', '/api/v1/people/mapping', undefined],
      ['PUT', '/api/v1/org-assignments', { projectKey: 'x', orgName: 'X' }],
      ['DELETE', `/api/v1/org-assignments/${enc('x')}`, undefined],
    ];
    for (const [method, url, body] of routes) {
      expect((await call(app, method, url, body, 'http://evil.example')).status, url).toBe(403);
      expect((await call(app, method, url, body, null)).status, url).toBe(403);
    }
  });

  it('marks people answers as not cacheable (NFR2.22)', async () => {
    const { app } = await demo();
    for (const url of ['/api/v1/people', '/api/v1/people/mapping', '/api/v1/search?q=kim']) {
      const res = await call(app, 'GET', url);
      expect(res.status, url).toBe(200);
      expect(res.headers['cache-control'], url).toBe('no-store');
    }
    expect((await call(app, 'GET', '/api/v1/dashboard')).headers['cache-control']).toBeUndefined();
  });
});
