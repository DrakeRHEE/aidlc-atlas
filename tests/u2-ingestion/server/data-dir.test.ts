// App data folder (BR6.1, BR6.2, NFR3.1, NFR3.2, NFR4.2, NFR6.20).
import { chmodSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  MESSAGES,
  prepareDataDir,
  resolveDataDir,
} from '../../../src/server/app-settings/data-dir.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../fixtures/tmp-data-dir.ts';

let tmp: TmpDataDir;
beforeEach(() => {
  tmp = makeTmpDataDir();
});
afterEach(() => tmp.cleanup());

const mode = (path: string): number => statSync(path).mode & 0o777;

describe('app data folder', () => {
  it('uses the OS app data location, or an absolute ATLAS_DATA_DIR (BR6.1)', () => {
    const home = '/home/demo';
    expect(resolveDataDir({ env: {}, platform: 'darwin', home })).toEqual({
      ok: true,
      path: '/home/demo/Library/Application Support/aidlc-atlas',
    });
    expect(resolveDataDir({ env: {}, platform: 'linux', home })).toEqual({
      ok: true,
      path: '/home/demo/.config/aidlc-atlas',
    });
    expect(resolveDataDir({ env: { XDG_CONFIG_HOME: '/xdg' }, platform: 'linux', home })).toEqual({
      ok: true,
      path: '/xdg/aidlc-atlas',
    });
    expect(
      resolveDataDir({ env: { ATLAS_DATA_DIR: '/data/atlas' }, platform: 'linux', home }),
    ).toEqual({ ok: true, path: '/data/atlas' });
  });

  it('refuses a relative ATLAS_DATA_DIR (NFR4.2)', async () => {
    expect(
      resolveDataDir({ env: { ATLAS_DATA_DIR: 'data/atlas' }, platform: 'linux', home: '/h' }),
    ).toEqual({ ok: false, message: MESSAGES.relative });
    const log = memoryLogger();
    expect(await prepareDataDir('relative/dir', APP_ROOT, log.logger)).toEqual({
      ok: false,
      message: MESSAGES.relative,
    });
  });

  it('refuses a folder inside the repository, even a missing one, and creates nothing (NFR4.2)', async () => {
    const log = memoryLogger();
    const inside = join(APP_ROOT, 'no-such-parent', 'atlas-data');
    expect(await prepareDataDir(inside, APP_ROOT, log.logger)).toEqual({
      ok: false,
      message: MESSAGES.insideRepo,
    });
    expect(existsSync(join(APP_ROOT, 'no-such-parent'))).toBe(false);
    expect(await prepareDataDir(APP_ROOT, APP_ROOT, log.logger)).toMatchObject({ ok: false });
  });

  it('creates a new folder with mode 700 (NFR3.1)', async () => {
    const log = memoryLogger();
    expect(await prepareDataDir(tmp.dataDir, APP_ROOT, log.logger)).toEqual({
      ok: true,
      path: tmp.dataDir,
    });
    expect(mode(tmp.dataDir)).toBe(0o700);
    expect(log.lines().filter((l) => l.event === 'data-dir-permissions-narrowed')).toEqual([]);
  });

  it('narrows a wider existing mode to 700 with one warn line (NFR6.20)', async () => {
    mkdirSync(tmp.dataDir);
    chmodSync(tmp.dataDir, 0o755);
    const log = memoryLogger();
    await prepareDataDir(tmp.dataDir, APP_ROOT, log.logger);
    expect(mode(tmp.dataDir)).toBe(0o700);
    const warns = log.lines().filter((l) => l.event === 'data-dir-permissions-narrowed');
    expect(warns).toHaveLength(1);
    expect(warns[0]).toMatchObject({ level: 40, from: '755', to: '700' });
  });

  it('removes temporary section files left by an interrupted write (NFR3.2)', async () => {
    mkdirSync(tmp.dataDir, { mode: 0o700 });
    writeFileSync(join(tmp.dataDir, 'settings.json.tmp-123-abcd1234'), '{');
    writeFileSync(join(tmp.dataDir, 'settings.json'), '{"schemaVersion":1}');
    await prepareDataDir(tmp.dataDir, APP_ROOT, memoryLogger().logger);
    expect(existsSync(join(tmp.dataDir, 'settings.json.tmp-123-abcd1234'))).toBe(false);
    expect(existsSync(join(tmp.dataDir, 'settings.json'))).toBe(true);
  });
});
