// U31 roll-back check (security-design.md section 4, reliability-design.md R10): today's
// prepareDataDir - what an earlier app version runs at start-up - cleans only the top-level
// `*.json.tmp-*` files of the app data folder, so the new `read-cache/` folder and the
// `large-files.json` section stay as they are: neither read nor deleted by an older version.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { prepareDataDir, readCacheFileName } from '../../../src/server/app-settings/index.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';

let tmp: TmpDataDir;
beforeEach(() => {
  tmp = makeTmpDataDir();
});
afterEach(() => tmp.cleanup());

describe('U31 roll-back (R10)', () => {
  it('leaves read-cache/ and large-files.json in place when the data folder is prepared', async () => {
    const cacheDir = join(tmp.dataDir, 'read-cache');
    mkdirSync(cacheDir, { recursive: true, mode: 0o700 });
    const cacheFile = join(cacheDir, readCacheFileName('local-000000000001'));
    writeFileSync(cacheFile, '{"version":1}', { mode: 0o600 });
    writeFileSync(join(cacheDir, `${readCacheFileName('local-000000000001')}.tmp-1-aa`), 'x');
    const allowances = join(tmp.dataDir, 'large-files.json');
    writeFileSync(allowances, '{"schemaVersion":1,"allowances":[]}', { mode: 0o600 });
    writeFileSync(join(tmp.dataDir, 'settings.json.tmp-9-bb'), 'half');
    const prepared = await prepareDataDir(tmp.dataDir, APP_ROOT, memoryLogger().logger);
    expect(prepared.ok).toBe(true);
    expect(readFileSync(cacheFile, 'utf8')).toBe('{"version":1}');
    expect(existsSync(join(cacheDir, `${readCacheFileName('local-000000000001')}.tmp-1-aa`))).toBe(
      true,
    );
    expect(readFileSync(allowances, 'utf8')).toContain('allowances');
    expect(existsSync(join(tmp.dataDir, 'settings.json.tmp-9-bb'))).toBe(false);
  });
});
