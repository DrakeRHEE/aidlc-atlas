// Per-test app data folders (unit-test-instructions.md: every test passes ATLAS_DATA_DIR as
// its own temporary folder, so the real app data folder of this computer is never touched).
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface TmpDataDir {
  /** Parent temporary folder (removed by cleanup). */
  readonly base: string;
  /** The app data folder path; it does not exist until the app creates it. */
  readonly dataDir: string;
  readonly env: Record<string, string>;
  cleanup(): void;
}

export function makeTmpDataDir(prefix = 'atlas-data-'): TmpDataDir {
  const base = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  const dataDir = join(base, 'app-data');
  return {
    base,
    dataDir,
    env: { ATLAS_DATA_DIR: dataDir, ATLAS_DEMO_SELF: 'off' },
    cleanup: () => rmSync(base, { recursive: true, force: true }),
  };
}

/** A fake token value created inside the test (unit-test-instructions.md). */
export const TEST_TOKEN_VAR = 'AIDLC_ATLAS_TEST_TOKEN';
export const makeTestToken = (): string =>
  `tok_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}SECRET`;
