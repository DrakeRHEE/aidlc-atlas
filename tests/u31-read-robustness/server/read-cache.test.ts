// U31 read cache files (BR315.1, BR315.4, BR315.5; security-design.md SC-3 - SC-6, S2 - S5) in a
// temporary app data folder per test: 0700 folder and 0600 files named by the source id hash, an
// atomic write that keeps the earlier file when it fails, isCurrent() false dropping the write,
// sweep of left-over temporary and orphan files (other names and links untouched), a wide folder
// narrowed, a linked folder switching the cache off, and load / remove / clear.
import { createHash } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createReadCacheStore,
  readCacheFileName,
  READ_CACHE_DIR,
} from '../../../src/server/app-settings/index.ts';
import { nodeWriteOps } from '../../../src/server/app-settings/sections.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';

const A = 'local-0000000000e1';
const B = 'local-0000000000e2';
let tmp: TmpDataDir;
let log: MemoryLog;
let dir: string;

beforeEach(() => {
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
  log = memoryLogger();
  dir = join(tmp.dataDir, READ_CACHE_DIR);
});
afterEach(() => tmp.cleanup());

const store = (extra: Partial<Parameters<typeof createReadCacheStore>[0]> = {}) =>
  createReadCacheStore({ dataDir: tmp.dataDir, logger: log.logger, ...extra });
const mode = (path: string): number => statSync(path).mode & 0o777;

describe('U31 read cache store (BR315.1, SC-3)', () => {
  it('names a file by the first 16 hex of the SHA-256 of the source id', () => {
    const hash = createHash('sha256').update(A).digest('hex').slice(0, 16);
    expect(readCacheFileName(A)).toBe(`${hash}.json`);
    expect(readCacheFileName(A)).toMatch(/^[0-9a-f]{16}\.json$/);
    expect(readCacheFileName(B)).not.toBe(readCacheFileName(A));
  });

  it('writes a 0600 file in a 0700 folder, touching nothing before the first use', async () => {
    const cache = store();
    expect(existsSync(dir)).toBe(false);
    expect(await cache.write(A, '{"a":1}', () => true)).toBe('written');
    expect(mode(dir)).toBe(0o700);
    expect(mode(join(dir, readCacheFileName(A)))).toBe(0o600);
    expect(await cache.load(A)).toEqual({ kind: 'text', text: '{"a":1}', bytes: 7 });
    expect(await cache.load(B)).toEqual({ kind: 'none' });
  });

  it('keeps the earlier file and leaves no temporary file when a write fails', async () => {
    const cache = store();
    await cache.write(A, 'first', () => true);
    const failing = store({
      ops: {
        ...nodeWriteOps,
        rename: async () => {
          throw Object.assign(new Error('disk full (simulated)'), { code: 'ENOSPC' });
        },
      },
    });
    await expect(failing.write(A, 'second', () => true)).rejects.toThrow('disk full');
    expect(readFileSync(join(dir, readCacheFileName(A)), 'utf8')).toBe('first');
    expect(readdirSync(dir)).toEqual([readCacheFileName(A)]);
  });

  it('drops the write when isCurrent() is false right before the rename', async () => {
    const cache = store();
    let asked = 0;
    const result = await cache.write(A, 'late', () => {
      asked += 1;
      return false;
    });
    expect(result).toBe('dropped');
    expect(asked).toBe(1);
    expect(readdirSync(dir)).toEqual([]);
  });

  it('sweeps left-over temporary files and orphans, leaving other names and links alone', async () => {
    const cache = store();
    await cache.write(A, 'keep', () => true);
    await cache.write(B, 'orphan', () => true);
    const temp = `${readCacheFileName(A)}.tmp-123-abcd`;
    writeFileSync(join(dir, temp), 'half');
    writeFileSync(join(dir, 'notes.txt'), 'mine');
    const outside = join(tmp.base, 'outside.json');
    writeFileSync(outside, 'outside');
    const linkName = readCacheFileName('local-0000000000e3');
    symlinkSync(outside, join(dir, linkName));
    expect(await cache.sweep([A])).toEqual({ temp: 1, orphan: 1 });
    expect(readdirSync(dir).sort()).toEqual([readCacheFileName(A), linkName, 'notes.txt'].sort());
    expect(readFileSync(outside, 'utf8')).toBe('outside');
  });

  it('narrows a wider folder to 0700 with a warn line', async () => {
    mkdirSync(dir, { mode: 0o755 });
    chmodSync(dir, 0o755);
    await store().prepare();
    expect(mode(dir)).toBe(0o700);
    expect(log.lines().some((l) => l.event === 'read-cache-dir-narrowed')).toBe(true);
  });

  it('switches the cache off when read-cache is a symbolic link', async () => {
    const elsewhere = join(tmp.base, 'elsewhere');
    mkdirSync(elsewhere);
    symlinkSync(elsewhere, dir);
    const cache = store();
    expect(await cache.write(A, 'x', () => true)).toBe('dropped');
    expect(cache.enabled()).toBe(false);
    expect(await cache.load(A)).toEqual({ kind: 'none' });
    expect(readdirSync(elsewhere)).toEqual([]);
    expect(log.lines().some((l) => l.event === 'read-cache-disabled')).toBe(true);
  });

  it('removes a file over the size limit on load and never follows a linked file', async () => {
    const cache = store({ maxBytes: 4 });
    await cache.write(A, 'too long', () => true);
    expect(await cache.load(A)).toEqual({ kind: 'dropped', reason: 'cache-too-large' });
    expect(existsSync(join(dir, readCacheFileName(A)))).toBe(false);
    const outside = join(tmp.base, 'secret.json');
    writeFileSync(outside, '{}');
    symlinkSync(outside, join(dir, readCacheFileName(B)));
    expect(await cache.load(B)).toEqual({ kind: 'none' });
    expect(existsSync(join(dir, readCacheFileName(B)))).toBe(true);
  });

  it('removes one source and clears every cache and temporary file', async () => {
    const cache = store();
    await cache.write(A, 'a', () => true);
    await cache.write(B, 'b', () => true);
    await cache.remove(A);
    expect(readdirSync(dir)).toEqual([readCacheFileName(B)]);
    writeFileSync(join(dir, `${readCacheFileName(A)}.tmp-1-ff`), 'half');
    writeFileSync(join(dir, 'notes.txt'), 'mine');
    expect(await cache.clear()).toBe(2);
    expect(readdirSync(dir)).toEqual(['notes.txt']);
  });

  it('skips a file it cannot delete in sweep and clear, and deletes the rest (review Minor 3)', async () => {
    const cache = store();
    await cache.write(A, 'keep', () => true);
    await cache.write(B, 'orphan', () => true);
    const temp = `${readCacheFileName(A)}.tmp-9-ee`;
    writeFileSync(join(dir, temp), 'half');
    const stuck = store({
      ops: {
        ...nodeWriteOps,
        unlink: async (path) => {
          if (path.endsWith(temp)) {
            throw Object.assign(new Error('SAMPLE-RECORD-TEXT-7f3a busy'), { code: 'EBUSY' });
          }
          return nodeWriteOps.unlink(path);
        },
      },
    });
    expect(await stuck.sweep([A])).toEqual({ temp: 0, orphan: 1 });
    expect(readdirSync(dir).sort()).toEqual([readCacheFileName(A), temp].sort());
    expect(await stuck.clear()).toBe(1);
    expect(readdirSync(dir)).toEqual([temp]);
    const skipped = log.lines().filter((l) => l.event === 'read-cache-discarded');
    expect(skipped.map((l) => ({ sourceId: l.sourceId, reason: l.reason }))).toEqual([
      { sourceId: null, reason: 'unreadable' },
      { sourceId: null, reason: 'unreadable' },
    ]);
    expect(log.text()).not.toContain('SAMPLE-RECORD-TEXT-7f3a');
    expect(log.text()).not.toContain(temp);
  });

  it('resolves a source location to its real path, or null', async () => {
    const cache = store();
    expect(await cache.realPathOf(tmp.dataDir)).toBe(tmp.dataDir);
    expect(await cache.realPathOf(join(tmp.base, 'no-such-folder'))).toBeNull();
  });
});
