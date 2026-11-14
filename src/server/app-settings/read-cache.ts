// U31 read cache files (BR315.1, BR315.2, BR315.4, BR315.5; security-design.md SC-2 - SC-6): the
// one module that touches `read-cache/` in the app data folder (the NFR5.2 write boundary: only
// app-settings and source-registry/git write files). The re-read manager calls these functions
// only; it never sees a path.
//   - The folder is 0700 (a wider existing mode is narrowed with a warn line); a `read-cache`
//     that is a symbolic link turns the cache off (warn line), nothing is read or written there.
//   - A file is `<first 16 hex of SHA-256(sourceId)>.json`, 0600, written like a settings
//     section: temporary file 'wx' 0600 -> fsync -> rename -> fsync of the folder. Right before
//     the rename `isCurrent()` is asked; false (the cache was cleared or the source removed in
//     the meantime) deletes the temporary file instead, so a removed file never comes back.
//   - load() reads a regular file of at most 64 MiB only (lstat first); a larger one is removed.
//   - Dropped and cleared files are deleted, never renamed and kept (SC-5).
//   - sweep() deletes left-over temporary files and files of sources no longer configured;
//     other names and symbolic links are neither read nor deleted.
//   - clear() and sweep() skip a file they cannot delete (warn line) and go on with the rest.
import { createHash, randomBytes } from 'node:crypto';
import {
  chmod,
  lstat,
  mkdir,
  readdir,
  readFile,
  realpath,
  type FileHandle,
} from 'node:fs/promises';
import { join } from 'node:path';
import { FILE_MODE, nodeWriteOps, type WriteOps } from './sections.ts';

export const READ_CACHE_DIR = 'read-cache';
export const READ_CACHE_DIR_MODE = 0o700;
/** BR315.2: the largest cache file read back (the codec's limit, 64 MiB). */
export const READ_CACHE_MAX_BYTES = 64 * 1024 * 1024;

const CACHE_FILE = /^[0-9a-f]{16}\.json$/;
const TEMP_FILE = /^[0-9a-f]{16}\.json\.tmp-/;

export interface ReadCacheLogger {
  warn(obj: object, msg: string): void;
}

export type LoadAnswer =
  | { readonly kind: 'none' }
  | { readonly kind: 'text'; readonly text: string; readonly bytes: number }
  | { readonly kind: 'dropped'; readonly reason: 'cache-too-large' };

export interface ReadCacheStore {
  /** Prepares the folder (create 0700, narrow, or switch off for a link). */
  prepare(): Promise<void>;
  /** False when the folder is a symbolic link (the cache is off). */
  enabled(): boolean;
  /** The file name of a source's cache. */
  fileNameOf(sourceId: string): string;
  load(sourceId: string): Promise<LoadAnswer>;
  /** Writes atomically unless isCurrent() is false right before the rename. */
  write(sourceId: string, text: string, isCurrent: () => boolean): Promise<'written' | 'dropped'>;
  remove(sourceId: string): Promise<void>;
  /** Deletes every cache and temporary file; returns how many. */
  clear(): Promise<number>;
  /** Deletes temporary files and the files of sources not in `keep`. */
  sweep(keep: readonly string[]): Promise<{ readonly temp: number; readonly orphan: number }>;
  /** The real path of a source location, or null when it cannot be resolved. */
  realPathOf(location: string): Promise<string | null>;
}

export interface ReadCacheOptions {
  readonly dataDir: string;
  readonly logger: ReadCacheLogger;
  /** Write operations; tests inject failures. */
  readonly ops?: WriteOps;
  /** The largest file load() reads (default 64 MiB; tests use a small one). */
  readonly maxBytes?: number;
}

const isMissing = (err: unknown): boolean => (err as { code?: unknown }).code === 'ENOENT';

export function readCacheFileName(sourceId: string): string {
  return `${createHash('sha256').update(sourceId, 'utf8').digest('hex').slice(0, 16)}.json`;
}

export function createReadCacheStore(options: ReadCacheOptions): ReadCacheStore {
  const dir = join(options.dataDir, READ_CACHE_DIR);
  const ops = options.ops ?? nodeWriteOps;
  let on = true;
  // One preparation for every caller: two writes at once must both wait for the folder.
  let prepared: Promise<void> | null = null;

  const prepareOnce = async (): Promise<void> => {
    try {
      const info = await lstat(dir);
      if (info.isSymbolicLink() || !info.isDirectory()) {
        on = false;
        options.logger.warn(
          { event: 'read-cache-disabled', why: 'not-a-folder' },
          'read-cache is not a plain folder; the read cache is off',
        );
        return;
      }
      const mode = info.mode & 0o777;
      if ((mode & 0o077) !== 0) {
        await chmod(dir, READ_CACHE_DIR_MODE);
        options.logger.warn(
          { event: 'read-cache-dir-narrowed', from: mode.toString(8), to: '700' },
          `read-cache folder permissions narrowed from ${mode.toString(8)} to 700`,
        );
      }
    } catch (err) {
      if (!isMissing(err)) throw err;
      await mkdir(dir, { mode: READ_CACHE_DIR_MODE });
    }
  };
  const prepare = (): Promise<void> => {
    prepared ??= prepareOnce().catch((err: unknown) => {
      prepared = null;
      throw err;
    });
    return prepared;
  };
  const ready = async (): Promise<boolean> => {
    await prepare();
    return on;
  };
  const listOwn = async (): Promise<string[]> => {
    try {
      return await readdir(dir);
    } catch (err) {
      if (isMissing(err)) return [];
      throw err;
    }
  };
  /** Deletes a regular file of ours; links and other entries are left alone. */
  const unlinkRegular = async (name: string): Promise<boolean> => {
    try {
      if (!(await lstat(join(dir, name))).isFile()) return false;
      await ops.unlink(join(dir, name));
      return true;
    } catch (err) {
      if (isMissing(err)) return false;
      throw err;
    }
  };
  /**
   * For clear() and sweep(): one file that cannot be checked or deleted is skipped with a warn
   * line (fixed fields only, no path or message) and the rest are still deleted.
   */
  const unlinkOrSkip = async (name: string): Promise<boolean> => {
    try {
      return await unlinkRegular(name);
    } catch {
      options.logger.warn(
        { event: 'read-cache-discarded', sourceId: null, reason: 'unreadable' },
        'read cache dropped: unreadable',
      );
      return false;
    }
  };

  return {
    prepare,
    enabled: () => on,
    fileNameOf: readCacheFileName,
    load: async (sourceId) => {
      if (!(await ready())) return { kind: 'none' };
      const name = readCacheFileName(sourceId);
      let info;
      try {
        info = await lstat(join(dir, name));
      } catch (err) {
        if (isMissing(err)) return { kind: 'none' };
        throw err;
      }
      if (!info.isFile()) return { kind: 'none' };
      if (info.size > (options.maxBytes ?? READ_CACHE_MAX_BYTES)) {
        await unlinkRegular(name);
        return { kind: 'dropped', reason: 'cache-too-large' };
      }
      const text = await readFile(join(dir, name), 'utf8');
      return { kind: 'text', text, bytes: info.size };
    },
    write: async (sourceId, text, isCurrent) => {
      if (!(await ready())) return 'dropped';
      const target = join(dir, readCacheFileName(sourceId));
      const tmp = `${target}.tmp-${process.pid}-${randomBytes(4).toString('hex')}`;
      let handle: FileHandle | undefined;
      try {
        handle = await ops.open(tmp, 'wx', FILE_MODE);
        await handle.writeFile(text, 'utf8');
        await handle.sync();
        await handle.close();
        handle = undefined;
        if (!isCurrent()) {
          await ops.unlink(tmp);
          return 'dropped';
        }
        await ops.rename(tmp, target);
        await ops.syncDir(dir);
        return 'written';
      } catch (err) {
        await handle?.close().catch(() => undefined);
        await ops.unlink(tmp).catch(() => undefined);
        throw err;
      }
    },
    remove: async (sourceId) => {
      if (!(await ready())) return;
      await unlinkRegular(readCacheFileName(sourceId));
    },
    clear: async () => {
      if (!(await ready())) return 0;
      let removed = 0;
      for (const name of await listOwn()) {
        if ((CACHE_FILE.test(name) || TEMP_FILE.test(name)) && (await unlinkOrSkip(name))) {
          removed += 1;
        }
      }
      return removed;
    },
    sweep: async (keep) => {
      if (!(await ready())) return { temp: 0, orphan: 0 };
      const kept = new Set(keep.map(readCacheFileName));
      let temp = 0;
      let orphan = 0;
      for (const name of await listOwn()) {
        if (TEMP_FILE.test(name)) {
          if (await unlinkOrSkip(name)) temp += 1;
        } else if (CACHE_FILE.test(name) && !kept.has(name)) {
          if (await unlinkOrSkip(name)) orphan += 1;
        }
      }
      return { temp, orphan };
    },
    realPathOf: async (location) => {
      try {
        return await realpath(location);
      } catch {
        return null;
      }
    },
  };
}
