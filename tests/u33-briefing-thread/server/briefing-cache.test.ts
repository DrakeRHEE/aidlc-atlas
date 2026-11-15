// U33 briefing cache files (BR336.2; security-design.md SC-5, SC-6, S6, S7 in part) in a temporary
// app data folder per test: a 0700 folder made on the first write with 0600 files named
// `<32 hex>.json`, a wide folder narrowed, a linked folder switching the disk cache off, a failing
// write and isCurrent() false leaving no temporary file, a file over 256 KiB deleted, a linked
// file and other names left alone, left-over temporary files swept. Every value is made up.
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
  BRIEFINGS_DIR,
  createBriefingCacheStore,
  isBriefingCacheName,
} from '../../../src/server/app-settings/index.ts';
import { nodeWriteOps } from '../../../src/server/app-settings/sections.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';

const A = `${'a'.repeat(32)}.json`;
const B = `${'b'.repeat(32)}.json`;
let tmp: TmpDataDir;
let log: MemoryLog;
let dir: string;

beforeEach(() => {
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
  log = memoryLogger();
  dir = join(tmp.dataDir, BRIEFINGS_DIR);
});
afterEach(() => tmp.cleanup());

const store = (extra: Partial<Parameters<typeof createBriefingCacheStore>[0]> = {}) =>
  createBriefingCacheStore({ dataDir: tmp.dataDir, logger: log.logger, ...extra });
const mode = (path: string): number => statSync(path).mode & 0o777;

describe('U33 briefing cache store (SC-5)', () => {
  it('makes a 0700 folder on the first write only and writes 0600 files with the 32 hex name', async () => {
    const cache = store();
    expect(await cache.list()).toEqual([]);
    expect(existsSync(dir)).toBe(false);
    expect(await cache.write(A, '{"version":1}', () => true)).toBe('written');
    expect(mode(dir)).toBe(0o700);
    expect(mode(join(dir, A))).toBe(0o600);
    expect(await cache.list()).toEqual([A]);
    expect(await cache.load(A)).toEqual({ kind: 'text', text: '{"version":1}', bytes: 13 });
    expect(await cache.load(B)).toEqual({ kind: 'none' });
    expect(isBriefingCacheName(A)).toBe(true);
    expect(isBriefingCacheName('A'.repeat(32) + '.json')).toBe(false);
    await expect(cache.load('../settings.json')).rejects.toThrow('not a briefing cache file name');
  });

  it('narrows a wider folder mode to 700 with a warn line', async () => {
    mkdirSync(dir, { mode: 0o755 });
    chmodSync(dir, 0o755);
    const cache = store();
    expect(await cache.list()).toEqual([]);
    expect(mode(dir)).toBe(0o700);
    expect(log.lines().map((l) => l.event)).toContain('briefing-cache-dir-narrowed');
  });

  it('switches the disk cache off when briefings is a symbolic link (nothing read or written)', async () => {
    const elsewhere = join(tmp.base, 'elsewhere');
    mkdirSync(elsewhere);
    writeFileSync(join(elsewhere, A), 'outside');
    symlinkSync(elsewhere, dir);
    const cache = store();
    expect(await cache.list()).toEqual([]);
    expect(cache.enabled()).toBe(false);
    expect(await cache.write(B, 'x', () => true)).toBe('dropped');
    expect(readdirSync(elsewhere)).toEqual([A]);
    expect(log.lines().map((l) => l.event)).toContain('briefing-cache-disabled');
  });

  it('keeps the earlier file and leaves no temporary file when a write fails', async () => {
    await store().write(A, 'first', () => true);
    const failing = store({
      ops: {
        ...nodeWriteOps,
        rename: async () => {
          throw Object.assign(new Error('disk full'), { code: 'ENOSPC' });
        },
      },
    });
    await expect(failing.write(A, 'second', () => true)).rejects.toThrow('disk full');
    expect(readFileSync(join(dir, A), 'utf8')).toBe('first');
    expect(readdirSync(dir)).toEqual([A]);
  });

  it('drops the write and its temporary file when isCurrent() is false before the rename', async () => {
    const cache = store();
    expect(await cache.write(A, 'gone', () => false)).toBe('dropped');
    expect(readdirSync(dir)).toEqual([]);
  });

  it('deletes a file over 256 KiB on load and reports too-large', async () => {
    const cache = store({ maxBytes: 16 });
    await cache.write(A, 'x'.repeat(17), () => true);
    expect(await cache.load(A)).toEqual({ kind: 'too-large' });
    expect(existsSync(join(dir, A))).toBe(false);
  });

  it('never reads or deletes a linked file or another name', async () => {
    const cache = store();
    await cache.write(A, 'mine', () => true);
    const target = join(tmp.base, 'target.json');
    writeFileSync(target, 'theirs');
    symlinkSync(target, join(dir, B));
    writeFileSync(join(dir, 'notes.txt'), 'keep');
    expect(await cache.load(B)).toEqual({ kind: 'none' });
    await cache.remove(B);
    expect(await cache.clear()).toBe(1);
    expect(readdirSync(dir).sort()).toEqual([B, 'notes.txt']);
    expect(readFileSync(target, 'utf8')).toBe('theirs');
  });

  it('sweeps left-over temporary files only', async () => {
    const cache = store();
    await cache.write(A, 'mine', () => true);
    writeFileSync(join(dir, `${B}.tmp-1-aa`), 'half');
    writeFileSync(join(dir, 'other.json.tmp-1-aa'), 'not ours');
    expect(await cache.sweepTemp()).toBe(1);
    expect(readdirSync(dir).sort()).toEqual([A, 'other.json.tmp-1-aa']);
    await cache.remove(A);
    expect(await cache.list()).toEqual([]);
  });

  it('answers none when the folder is missing and removes nothing', async () => {
    const cache = store();
    expect(await cache.load(A)).toEqual({ kind: 'none' });
    await cache.remove(A);
    expect(await cache.clear()).toBe(0);
    expect(await cache.sweepTemp()).toBe(0);
    expect(existsSync(dir)).toBe(false);
  });

  it('switches off when briefings is a plain file', async () => {
    writeFileSync(dir, 'not a folder');
    const cache = store();
    expect(await cache.write(A, 'x', () => true)).toBe('dropped');
    expect(cache.enabled()).toBe(false);
    expect(readFileSync(dir, 'utf8')).toBe('not a folder');
  });
});
