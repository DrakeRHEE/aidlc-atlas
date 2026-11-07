// U15 plugin folder registration (BR107.1-BR107.5, NFR2.153; security-design.md section 3):
// today's local path checks without the aidlc/spaces one, the plugin- id, a saved
// registration that survives reopening the sources section, and no role or Git sync.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MAX_LOCATION_LENGTH } from '../../../src/shared/contracts/index.ts';
import { openAppSettings } from '../../../src/server/app-settings/index.ts';
import {
  activeSources,
  assignRoles,
  sourceIdFor,
  validateRegistration,
} from '../../../src/server/source-registry/register.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { removeDir, tempDir } from '../fixtures/plugins.ts';

let tmp: string;
let folder: string;
beforeEach(() => {
  tmp = tempDir();
  folder = join(tmp, 'aidlc-plugin');
  mkdirSync(folder);
});
afterEach(() => removeDir(tmp));

const expectedId = (location: string): string =>
  `plugin-${createHash('sha256').update(`plugin-folder\n${location}`).digest('hex').slice(0, 12)}`;

describe('plugin-folder registration checks (BR107.1, BR107.2)', () => {
  it('accepts an existing folder without aidlc/spaces and stores its real path and a plugin- id', async () => {
    const link = join(tmp, 'plugins-link');
    symlinkSync(folder, link);
    const checked = await validateRegistration({ kind: 'plugin-folder', location: link });
    expect(checked).toEqual({
      ok: true,
      registration: {
        sourceId: expectedId(folder),
        kind: 'plugin-folder',
        location: folder,
        tokenEnvVar: null,
      },
    });
  });

  it('refuses a relative path, a NUL and a value over 2,048 characters as invalid-path', async () => {
    for (const location of [
      'relative/plugins',
      `${folder}\0x`,
      `/${'a'.repeat(MAX_LOCATION_LENGTH)}`,
    ]) {
      expect(await validateRegistration({ kind: 'plugin-folder', location })).toEqual({
        ok: false,
        reason: 'invalid-path',
        fields: [{ field: 'location', reason: 'invalid-path' }],
      });
    }
  });

  it('refuses a missing folder and a file as not-found (never no-aidlc-records)', async () => {
    const file = join(tmp, 'a-file');
    writeFileSync(file, 'x');
    for (const location of [join(tmp, 'missing'), file]) {
      const checked = await validateRegistration({ kind: 'plugin-folder', location });
      expect(checked).toMatchObject({ ok: false, reason: 'not-found' });
    }
  });

  it('refuses a non-empty token variable and treats an empty one as none', async () => {
    expect(
      await validateRegistration({
        kind: 'plugin-folder',
        location: folder,
        tokenEnvVar: 'AIDLC_ATLAS_TOKEN',
      }),
    ).toEqual({
      ok: false,
      reason: 'invalid-token-var',
      fields: [{ field: 'tokenEnvVar', reason: 'invalid-token-var' }],
    });
    expect(
      await validateRegistration({ kind: 'plugin-folder', location: folder, tokenEnvVar: '' }),
    ).toMatchObject({ ok: true, registration: { tokenEnvVar: null } });
  });

  it('still asks a local folder for aidlc/spaces (today rule unchanged)', async () => {
    expect(await validateRegistration({ kind: 'local', location: folder })).toMatchObject({
      ok: false,
      reason: 'no-aidlc-records',
    });
  });
});

describe('ids, saving, roles and reading place (BR107.3-BR107.5)', () => {
  it('gives each kind its own prefix from one table', () => {
    expect(sourceIdFor('plugin-folder', '/x')).toMatch(/^plugin-[0-9a-f]{12}$/);
    expect(sourceIdFor('local', '/x')).toMatch(/^local-[0-9a-f]{12}$/);
    expect(sourceIdFor('git-hosting', 'https://example.com/a')).toMatch(/^git-[0-9a-f]{12}$/);
    expect(sourceIdFor('plugin-folder', '/x')).not.toBe(
      sourceIdFor('local', '/x').replace('local', 'plugin'),
    );
    expect(sourceIdFor('plugin-folder', '/x')).toBe(sourceIdFor('plugin-folder', '/x'));
  });

  it('keeps a saved plugin folder registration after the sources section is opened again', async () => {
    const dataDir = join(tmp, 'data');
    mkdirSync(dataDir, { mode: 0o700 });
    const log = memoryLogger();
    const first = await openAppSettings({ dataDir, logger: log.logger });
    const checked = await validateRegistration({ kind: 'plugin-folder', location: folder });
    if (!checked.ok) throw new Error('expected ok');
    const reg = { ...checked.registration, registeredAt: '2026-11-07T00:00:00.000Z' };
    expect((await first.addSource(reg)).created).toBe(true);
    expect((await first.addSource(reg)).created).toBe(false);
    const again = await openAppSettings({ dataDir, logger: log.logger });
    expect(again.listSources()).toEqual([reg]);
    expect(again.recovered()).toEqual([]);
    expect(JSON.parse(readFileSync(join(dataDir, 'sources.json'), 'utf8')).sources[0].kind).toBe(
      'plugin-folder',
    );
    // A later local registration and a removal keep working (the section is not broken).
    expect(await again.removeSource(reg.sourceId)).toBe(true);
    expect(again.listSources()).toEqual([]);
  });

  it('never gives a plugin folder a role and reads it in place, not from a clone', () => {
    const roles = assignRoles([
      { sourceId: 'plugin-aaaaaaaaaaaa', kind: 'plugin-folder', projectKey: 'k', ok: true },
      { sourceId: 'demo:plugins', kind: 'demo-plugin-folder', projectKey: null, ok: true },
      { sourceId: 'local-bbbbbbbbbbbb', kind: 'local', projectKey: 'k', ok: true },
    ]);
    expect([...roles]).toEqual([['local-bbbbbbbbbbbb', 'primary']]);
    const inputs = activeSources(
      'real',
      [],
      [
        {
          sourceId: 'plugin-aaaaaaaaaaaa',
          kind: 'plugin-folder',
          location: folder,
          registeredAt: '2026-11-07T00:00:00.000Z',
        },
        {
          sourceId: 'git-cccccccccccc',
          kind: 'git-hosting',
          location: 'https://example.com/a',
          registeredAt: '2026-11-07T00:00:00.000Z',
        },
      ],
      (id) => `/clones/${id}`,
    );
    expect(inputs.map((i) => [i.kind, i.location])).toEqual([
      ['plugin-folder', folder],
      ['git-hosting', '/clones/git-cccccccccccc'],
    ]);
  });
});
