// U33 briefing cache files (BR336.2, BR336.5; security-design.md SC-5, SC-6; reliability-design.md
// sections 4-5; scalability-design.md section 3): the one module that touches `briefings/` in
// the app data folder (the NFR5.2 write boundary). The briefing service calls these functions
// with file names only; it never sees a path.
//   - The folder is made 0700 on the first write (a wider existing mode is narrowed with a warn
//     line); a `briefings` that is a symbolic link or not a folder turns the disk cache off (warn
//     line): nothing is read or written there and the service keeps memory only.
//   - A file is `<keyId 32 hex>.json`, 0600, written like a settings section: temporary file
//     `<name>.tmp-<pid>-<random>` opened 'wx' 0600 -> fsync -> isCurrent() -> rename -> fsync of
//     the folder. isCurrent() false (the entry left the memory index meanwhile) deletes the
//     temporary file instead, so a pruned entry never comes back.
//   - load() reads a regular file of at most 256 KiB (lstat first); a larger one is deleted.
//   - sweepTemp() deletes left-over temporary files; other names and links are never read or
//     deleted (list() gives only the cache file names).
import { randomBytes } from 'node:crypto';
import { chmod, lstat, mkdir, readdir, readFile, type FileHandle } from 'node:fs/promises';
import { join } from 'node:path';
import { FILE_MODE, nodeWriteOps, type WriteOps } from './sections.ts';

export const BRIEFINGS_DIR = 'briefings';
export const BRIEFINGS_DIR_MODE = 0o700;
/** scalability-design.md section 3: the largest briefing file read back. */
export const BRIEFING_FILE_MAX_BYTES = 256 * 1024;

const CACHE_FILE = /^[0-9a-f]{32}\.json$/;
const TEMP_FILE = /^[0-9a-f]{32}\.json\.tmp-/;

export interface BriefingCacheLogger {
  warn(obj: object, msg: string): void;
}

export type BriefingLoadAnswer =
  | { readonly kind: 'none' }
  | { readonly kind: 'text'; readonly text: string; readonly bytes: number }
  | { readonly kind: 'too-large' };

export interface BriefingCacheStore {
  /** False once the folder turned out to be a link or not a folder (memory only). */
  enabled(): boolean;
  /** The cache file names in the folder (an absent folder gives none). */
  list(): Promise<string[]>;
  load(name: string): Promise<BriefingLoadAnswer>;
  /** Writes atomically unless isCurrent() is false right before the rename. */
  write(name: string, text: string, isCurrent: () => boolean): Promise<'written' | 'dropped'>;
  remove(name: string): Promise<void>;
  /** Deletes every cache and temporary file; returns how many. */
  clear(): Promise<number>;
  /** Deletes left-over temporary files; returns how many. */
  sweepTemp(): Promise<number>;
}

export interface BriefingCacheOptions {
  readonly dataDir: string;
  readonly logger: BriefingCacheLogger;
  /** Write operations; tests inject failures. */
  readonly ops?: WriteOps;
  /** The largest file load() reads (default 256 KiB). */
  readonly maxBytes?: number;
}

/** Thrown for a name that is not `<32 hex>.json` (a coding error, never a request value). */
export class BriefingCacheNameError extends Error {
  constructor() {
    super('not a briefing cache file name');
    this.name = 'BriefingCacheNameError';
  }
}

const isMissing = (err: unknown): boolean => (err as { code?: unknown }).code === 'ENOENT';

export const isBriefingCacheName = (name: string): boolean => CACHE_FILE.test(name);

export function createBriefingCacheStore(options: BriefingCacheOptions): BriefingCacheStore {
  const dir = join(options.dataDir, BRIEFINGS_DIR);
  const ops = options.ops ?? nodeWriteOps;
  const maxBytes = options.maxBytes ?? BRIEFING_FILE_MAX_BYTES;
  let on = true;
  /** One check per process; a missing folder is checked again on the first write. */
  let checked: Promise<'ok' | 'missing'> | null = null;

  const disable = (): void => {
    on = false;
    options.logger.warn(
      { event: 'briefing-cache-disabled', why: 'not-a-folder' },
      'briefings is not a plain folder; the briefing disk cache is off',
    );
  };
  const checkOnce = async (): Promise<'ok' | 'missing'> => {
    try {
      const info = await lstat(dir);
      if (info.isSymbolicLink() || !info.isDirectory()) {
        disable();
        return 'ok';
      }
      const mode = info.mode & 0o777;
      if ((mode & 0o077) !== 0) {
        await chmod(dir, BRIEFINGS_DIR_MODE);
        options.logger.warn(
          { event: 'briefing-cache-dir-narrowed', from: mode.toString(8), to: '700' },
          `briefings folder permissions narrowed from ${mode.toString(8)} to 700`,
        );
      }
      return 'ok';
    } catch (err) {
      if (isMissing(err)) return 'missing';
      throw err;
    }
  };
  const check = (): Promise<'ok' | 'missing'> => {
    checked ??= checkOnce().then(
      (result) => {
        // A missing folder may be made later (the first write): ask again next time.
        if (result === 'missing') checked = null;
        return result;
      },
      (err: unknown) => {
        checked = null;
        throw err;
      },
    );
    return checked;
  };
  /** For reads: true when the folder exists and the cache is on. */
  const readable = async (): Promise<boolean> => (await check()) === 'ok' && on;
  /** For writes: makes the folder 0700 when it is missing. */
  const writable = async (): Promise<boolean> => {
    if ((await check()) === 'missing') {
      try {
        await mkdir(dir, { mode: BRIEFINGS_DIR_MODE });
      } catch (err) {
        if ((err as { code?: unknown }).code !== 'EEXIST') throw err;
      }
      checked = null;
      await check();
    }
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
  const named = (name: string): string => {
    if (!CACHE_FILE.test(name)) throw new BriefingCacheNameError();
    return join(dir, name);
  };
  /** Deletes a regular file of ours; links and other entries are left alone. */
  const unlinkRegular = async (path: string): Promise<boolean> => {
    try {
      if (!(await lstat(path)).isFile()) return false;
      await ops.unlink(path);
      return true;
    } catch (err) {
      if (isMissing(err)) return false;
      throw err;
    }
  };

  return {
    enabled: () => on,
    list: async () => {
      if (!(await readable())) return [];
      return (await listOwn()).filter((name) => CACHE_FILE.test(name)).sort();
    },
    load: async (name) => {
      const path = named(name);
      if (!(await readable())) return { kind: 'none' };
      let info;
      try {
        info = await lstat(path);
      } catch (err) {
        if (isMissing(err)) return { kind: 'none' };
        throw err;
      }
      if (!info.isFile()) return { kind: 'none' };
      if (info.size > maxBytes) {
        await unlinkRegular(path);
        return { kind: 'too-large' };
      }
      const text = await readFile(path, 'utf8');
      return { kind: 'text', text, bytes: info.size };
    },
    write: async (name, text, isCurrent) => {
      const target = named(name);
      if (!(await writable())) return 'dropped';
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
    remove: async (name) => {
      const path = named(name);
      if (!(await readable())) return;
      await unlinkRegular(path);
    },
    clear: async () => {
      if (!(await readable())) return 0;
      let removed = 0;
      for (const name of await listOwn()) {
        if (!CACHE_FILE.test(name) && !TEMP_FILE.test(name)) continue;
        if (await unlinkRegular(join(dir, name))) removed += 1;
      }
      return removed;
    },
    sweepTemp: async () => {
      if (!(await readable())) return 0;
      let removed = 0;
      for (const name of await listOwn()) {
        if (TEMP_FILE.test(name) && (await unlinkRegular(join(dir, name)))) removed += 1;
      }
      return removed;
    },
  };
}
