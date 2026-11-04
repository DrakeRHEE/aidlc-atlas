// Organization assignments (BR16.3-BR16.5, BR16.8, NFR3.3, NFR3.4, NFR6.24, NFR6.26, AC1.6.3).
// Saving goes through the real U2 AppSettings on a temporary app data folder.
import { createHash } from 'node:crypto';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { nodeWriteOps } from '../../../src/server/app-settings/sections.ts';
import type { OrgSummary } from '../../../src/shared/contracts/index.ts';
import { HttpError } from '../../../src/server/http/errors.ts';
import {
  AssignmentStore,
  validateAssignment,
} from '../../../src/server/u3-hierarchy-people/directory/assignments.ts';
import { openSettingsDouble, type SettingsDouble } from '../fixtures/settings-double.ts';

const doubles: SettingsDouble[] = [];
afterEach(() => {
  for (const d of doubles.splice(0)) d.cleanup();
});

async function setup(options: Parameters<typeof openSettingsDouble>[0] = {}) {
  const double = await openSettingsDouble(options);
  doubles.push(double);
  let tick = 0;
  const store = new AssignmentStore({
    settings: double.settings,
    logger: double.log.logger,
    now: () => new Date(Date.UTC(2026, 10, 1, 0, 0, tick++)),
  });
  return { ...double, store };
}

const org = (orgKey: string, name: string, kind: OrgSummary['kind'] = 'auto'): OrgSummary => ({
  orgKey,
  name,
  host: kind === 'auto' ? (orgKey.split('/')[0] ?? null) : null,
  isUnassigned: kind === 'unassigned',
  projectCount: 1,
  intentCount: 1,
  displayName: name,
  kind,
});

const ORGS = [
  org('github.com/acme', 'acme'),
  org('github.com/platform', 'platform'),
  org('unassigned', 'unassigned', 'unassigned'),
];

const readSection = (dir: string, name: string) =>
  JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8')) as {
    assignments: Array<Record<string, string>>;
  };

async function rejection(promise: Promise<unknown>): Promise<HttpError> {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  if (!(err instanceof HttpError)) throw new Error('expected an HttpError');
  return err;
}

describe('organization assignments', () => {
  it('joins an existing organization by orgKey, ignoring orgName and saving its name', async () => {
    const { store, dataDir } = await setup();
    const saved = await store.assign(
      'real',
      { projectKey: 'path:/work/a', orgKey: 'github.com/acme', orgName: 'Something Else' },
      ORGS,
    );
    expect(saved).toMatchObject({ orgKey: 'github.com/acme', orgName: 'acme' });
    expect(readSection(dataDir, 'org-assignments').assignments).toEqual([
      expect.objectContaining({ projectKey: 'path:/work/a', orgKey: 'github.com/acme' }),
    ]);
    expect(store.peek('real')?.version).toBe(1);
  });

  it('creates an administrator organization admin/<slug> from a new name (NFKC, lower, dashes)', async () => {
    const { store } = await setup();
    const saved = await store.assign(
      'real',
      { projectKey: 'path:/work/a', orgName: '  Ｐlatform   Team ' },
      ORGS,
    );
    expect(saved).toMatchObject({ orgKey: 'admin/platform-team', orgName: 'Ｐlatform   Team' });
    // The automatic github.com/platform is never merged with the administrator one (Q3 A).
    expect(saved.orgKey).not.toBe('github.com/platform');
  });

  it('keeps the first saved name when the same slug is written differently', async () => {
    const { store } = await setup();
    await store.assign('real', { projectKey: 'path:/a', orgName: 'Platform' }, ORGS);
    const second = await store.assign('real', { projectKey: 'path:/b', orgName: 'PLATFORM' }, ORGS);
    expect(second).toMatchObject({ orgKey: 'admin/platform', orgName: 'Platform' });
    expect(
      validateAssignment({ projectKey: 'x', orgName: 'platform' }, ORGS, [
        { projectKey: 'z', orgKey: 'admin/platform', orgName: 'Late', assignedAt: '2026-11-02' },
        { projectKey: 'y', orgKey: 'admin/platform', orgName: 'Early', assignedAt: '2026-11-01' },
      ]),
    ).toEqual({ ok: true, orgKey: 'admin/platform', orgName: 'Early' });
  });

  it("rejects 'unassigned', unknown organizations, bad names and empty requests with 400", async () => {
    const { store, dataDir } = await setup();
    for (const request of [
      { projectKey: 'path:/a', orgKey: 'unassigned' },
      { projectKey: 'path:/a', orgKey: 'github.com/nobody' },
    ]) {
      const err = await rejection(store.assign('real', request, ORGS));
      expect(err.statusCode).toBe(400);
      expect(err.details).toEqual({ fields: [{ field: 'orgKey', reason: 'unknown-org' }] });
    }
    expect(validateAssignment({ projectKey: 'a' }, ORGS, [])).toEqual({
      ok: false,
      field: 'orgKey',
      reason: 'required',
    });
    expect(validateAssignment({ projectKey: 'a', orgName: ' ' }, ORGS, [])).toMatchObject({
      field: 'orgName',
      reason: 'length',
    });
    expect(
      validateAssignment({ projectKey: 'a', orgName: 'x'.repeat(101) }, ORGS, []),
    ).toMatchObject({ field: 'orgName', reason: 'length' });
    expect(validateAssignment({ projectKey: 'a', orgName: 'bad\u0007' }, ORGS, [])).toMatchObject({
      field: 'orgName',
      reason: 'format',
    });
    expect(() => readFileSync(join(dataDir, 'org-assignments.json'))).toThrow();
  });

  it('reverts an assignment, and answers 404 when there is none', async () => {
    const { store, dataDir } = await setup();
    await store.assign('real', { projectKey: 'path:/a', orgKey: 'github.com/acme' }, ORGS);
    await store.remove('real', 'path:/a');
    expect(readSection(dataDir, 'org-assignments').assignments).toEqual([]);
    expect(store.peek('real')?.assignments).toEqual([]);
    const err = await rejection(store.remove('real', 'path:/a'));
    expect(err.statusCode).toBe(404);
    expect(store.peek('real')?.version).toBe(2);
  });

  it('keeps both assignments when two projects are assigned at the same time (NFR6.26)', async () => {
    const { store, dataDir } = await setup();
    await Promise.all([
      store.assign('real', { projectKey: 'path:/a', orgKey: 'github.com/acme' }, ORGS),
      store.assign('real', { projectKey: 'path:/b', orgName: 'Data Team' }, ORGS),
      store.assign('real', { projectKey: 'path:/c', orgKey: 'github.com/platform' }, ORGS),
    ]);
    const keys = readSection(dataDir, 'org-assignments').assignments.map((a) => a.projectKey);
    expect(keys.sort()).toEqual(['path:/a', 'path:/b', 'path:/c']);
    expect(store.peek('real')?.byProject.size).toBe(3);
  });

  it('saves demo assignments in the demo section only; the real one stays the same (NFR3.4)', async () => {
    const { store, dataDir } = await setup();
    await store.assign('real', { projectKey: 'path:/a', orgKey: 'github.com/acme' }, ORGS);
    const hash = () =>
      createHash('sha256')
        .update(readFileSync(join(dataDir, 'org-assignments.json')))
        .digest('hex');
    const before = hash();
    await store.assign('demo', { projectKey: 'path:/a', orgName: 'Demo Org' }, ORGS);
    await store.remove('demo', 'path:/a');
    await store.assign('demo', { projectKey: 'path:/b', orgName: 'Demo Org' }, ORGS);
    expect(hash()).toBe(before);
    expect(readSection(dataDir, 'org-assignments-demo').assignments).toHaveLength(1);
    expect(store.peek('real')?.byProject.get('path:/a')?.orgKey).toBe('github.com/acme');
  });

  it('writes under ATLAS_DATA_DIR with mode 600, keeps the old file on failure, recovers broken files', async () => {
    const failing = { ...nodeWriteOps, rename: nodeWriteOps.rename };
    let fail = false;
    failing.rename = async (from, to) => {
      if (fail) throw new Error('disk full (simulated)');
      return nodeWriteOps.rename(from, to);
    };
    const { store, dataDir, settings } = await setup({ ops: failing });
    await store.assign('real', { projectKey: 'path:/a', orgKey: 'github.com/acme' }, ORGS);
    const file = join(dataDir, 'org-assignments.json');
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(file.startsWith(dataDir)).toBe(true);
    const before = readFileSync(file, 'utf8');
    fail = true;
    await expect(
      store.assign('real', { projectKey: 'path:/b', orgKey: 'github.com/acme' }, ORGS),
    ).rejects.toThrow('disk full');
    expect(readFileSync(file, 'utf8')).toBe(before);
    expect(store.peek('real')?.version).toBe(1);

    fail = false;
    writeFileSync(
      join(dataDir, 'org-assignments-demo.json'),
      '{"schemaVersion":1,"assignments":7}',
    );
    await store.ensure('demo');
    expect(store.peek('demo')?.assignments).toEqual([]);
    expect(settings.recovered().map((r) => r.section)).toContain('org-assignments-demo');
  });
});
