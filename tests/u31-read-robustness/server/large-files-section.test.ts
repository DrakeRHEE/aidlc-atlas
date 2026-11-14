// U31 large file allowances (BR314.3, security-design.md SC-8, S7): the `large-files` section is
// saved 0600 with schemaVersion 1, survives a restart, goes through the secret guard, loses the
// allowances of a removed source, and a broken file starts empty (renamed, listed as recovered).
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  LARGE_FILES_SECTION,
  openAppSettings,
  SECTION_OWNERS,
  type LargeFileAllowance,
} from '../../../src/server/app-settings/index.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  makeTestToken,
  makeTmpDataDir,
  TEST_TOKEN_VAR,
  type TmpDataDir,
} from '../../u2-ingestion/fixtures/tmp-data-dir.ts';

let tmp: TmpDataDir;
beforeEach(() => {
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
});
afterEach(() => tmp.cleanup());

const allowance = (sourceId: string, relPath: string): LargeFileAllowance => ({
  sourceId,
  relPath,
  size: 70 * 1024 * 1024,
  allowedAt: '2026-11-14T09:00:00.000Z',
});
const open = (env: NodeJS.ProcessEnv = {}) =>
  openAppSettings({ dataDir: tmp.dataDir, logger: memoryLogger().logger, env });

describe('U31 large-files section (BR314.3, SC-8)', () => {
  it('saves an allowance 0600 with schemaVersion 1 and keeps it after a restart', async () => {
    const settings = await open();
    expect(settings.listLargeFiles()).toEqual([]);
    await settings.allowLargeFile(allowance('local-0000000000f1', 'aidlc/a.md'));
    await settings.allowLargeFile(allowance('local-0000000000f1', 'aidlc/a.md'));
    const path = join(tmp.dataDir, `${LARGE_FILES_SECTION}.json`);
    expect(statSync(path).mode & 0o777).toBe(0o600);
    expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual({
      schemaVersion: 1,
      allowances: [allowance('local-0000000000f1', 'aidlc/a.md')],
    });
    expect((await open()).listLargeFiles()).toEqual([
      allowance('local-0000000000f1', 'aidlc/a.md'),
    ]);
    expect(SECTION_OWNERS[LARGE_FILES_SECTION]).toBe('u31-read-robustness');
  });

  it('refuses to save a token value (the secret guard)', async () => {
    const token = makeTestToken();
    const settings = await open({ [TEST_TOKEN_VAR]: token });
    await expect(
      settings.allowLargeFile(allowance('local-0000000000f1', `aidlc/${token}.md`)),
    ).rejects.toMatchObject({ name: 'SecretInSettingsError' });
    expect(settings.listLargeFiles()).toEqual([]);
  });

  it("removes a removed source's allowances only", async () => {
    const settings = await open();
    await settings.allowLargeFile(allowance('local-0000000000f1', 'a.md'));
    await settings.allowLargeFile(allowance('local-0000000000f2', 'b.md'));
    await settings.removeLargeFilesOf('local-0000000000f1');
    expect(settings.listLargeFiles()).toEqual([allowance('local-0000000000f2', 'b.md')]);
    await settings.removeLargeFilesOf('local-0000000000f9');
    expect(settings.listLargeFiles()).toHaveLength(1);
  });

  it('starts empty from a broken file, renamed and listed as recovered; owned by AppSettings', async () => {
    writeFileSync(join(tmp.dataDir, 'large-files.json'), '{"schemaVersion":1,"allowances":[{}]}');
    const settings = await open();
    expect(settings.listLargeFiles()).toEqual([]);
    expect(settings.recovered().map((r) => r.section)).toEqual(['large-files']);
    await expect(settings.readParsedSection(LARGE_FILES_SECTION, () => ({}), {})).rejects.toThrow(
      /through AppSettings/,
    );
  });
});
