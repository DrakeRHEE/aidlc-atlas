// U33 roll-back check (BR336.5, NFR6.337, reliability-design.md section 6): today's prepareDataDir
// - what an earlier app version runs at start-up - looks at the top level of the app data folder
// only, so the new `briefings/` folder and its files (a temporary one too) stay as they are:
// neither read nor deleted by an older version. Every value is made up.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BRIEFINGS_DIR, prepareDataDir } from '../../../src/server/app-settings/index.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';

let tmp: TmpDataDir;
beforeEach(() => {
  tmp = makeTmpDataDir();
});
afterEach(() => tmp.cleanup());

describe('U33 roll-back (NFR6.337)', () => {
  it('leaves briefings/ and its files in place when the data folder is prepared', async () => {
    const dir = join(tmp.dataDir, BRIEFINGS_DIR);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const name = `${'c'.repeat(32)}.json`;
    writeFileSync(join(dir, name), '{"version":1}', { mode: 0o600 });
    writeFileSync(join(dir, `${name}.tmp-1-aa`), 'half');
    const prepared = await prepareDataDir(tmp.dataDir, APP_ROOT, memoryLogger().logger);
    expect(prepared.ok).toBe(true);
    expect(readFileSync(join(dir, name), 'utf8')).toBe('{"version":1}');
    expect(existsSync(join(dir, `${name}.tmp-1-aa`))).toBe(true);
  });
});
