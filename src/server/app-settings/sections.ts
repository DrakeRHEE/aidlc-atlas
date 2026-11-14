// Section files of the app data folder (C10, C16, BR6.3-BR6.6, NFR3.1, NFR3.2, NFR6.15).
// - Writes are atomic: a random temporary file in the same folder (mode 600, 'wx'), fsync,
//   rename over the section file, fsync the folder. On any failure the temporary file is
//   removed, the previous file stays as it was, and the error goes to the caller.
// - Writes to one section are serialized in this process (one Promise queue per section), so
//   two concurrent read-modify-write calls never overwrite each other's change.
// - A broken file (not JSON, wrong schemaVersion, invalid shape) is renamed, not deleted, to
//   '<name>.broken-<UTC time>.json'; the section starts from its defaults with a warn line.
// - Unknown top-level fields read from a file are written back unchanged (BR6.5).
import { randomBytes } from 'node:crypto';
import { open, readFile, rename, unlink, type FileHandle } from 'node:fs/promises';
import { join } from 'node:path';
import { assertNoSecrets } from './secret-guard.ts';

export const FILE_MODE = 0o600;
export const SCHEMA_VERSION = 1;
const SECTION_NAME = /^[a-z][a-z0-9-]*$/;

/** File operations used for writing; tests inject failures here. */
export interface WriteOps {
  open(path: string, flags: string, mode: number): Promise<FileHandle>;
  rename(from: string, to: string): Promise<void>;
  unlink(path: string): Promise<void>;
  /** fsync a folder so the rename is durable (best effort on platforms without it). */
  syncDir(dir: string): Promise<void>;
}

export const nodeWriteOps: WriteOps = {
  open: (path, flags, mode) => open(path, flags, mode),
  rename,
  unlink,
  syncDir: async (dir) => {
    let handle: FileHandle | undefined;
    try {
      handle = await open(dir, 'r');
      await handle.sync();
    } catch (err) {
      const code = (err as { code?: unknown }).code;
      if (code !== 'EISDIR' && code !== 'EPERM' && code !== 'EINVAL') throw err;
    } finally {
      await handle?.close();
    }
  },
};

export interface SectionLogger {
  warn(obj: object, msg: string): void;
}

export interface RecoveredSection {
  readonly section: string;
  readonly movedTo: string;
}

export type Parse<T> = (raw: Record<string, unknown>) => T | null;

export interface SectionStoreOptions {
  readonly dir: string;
  readonly logger: SectionLogger;
  /** Token values that must never be saved (BR6.6); read at every write. */
  readonly secrets?: () => readonly string[];
  readonly ops?: WriteOps;
  readonly now?: () => Date;
}

export interface SectionStore {
  /** Reads and validates a section; a broken file is renamed and the defaults returned. */
  read<T extends object>(name: string, parse: Parse<T>, defaults: T): Promise<T>;
  /** C10 read(section): the raw saved object, or null when there is none. */
  readRaw(name: string): Promise<Record<string, unknown> | null>;
  /** Replaces a section's known fields (unknown fields read earlier are kept). */
  write(name: string, value: object): Promise<void>;
  /** Serialized read-modify-write: `change` sees the latest saved value. */
  update<T extends object>(
    name: string,
    parse: Parse<T>,
    defaults: T,
    change: (current: T) => T,
  ): Promise<T>;
  recovered(): readonly RecoveredSection[];
}

/**
 * U31 (BR314.3, security-design.md SC-8): the section of the large files a person allowed with
 * [이 파일 읽기]. Kept apart from the read cache, so clearing the cache keeps the allowances; an
 * earlier app version never reads this section name.
 */
export const LARGE_FILES_SECTION = 'large-files';

/** One allowance (entities.md LargeFileAllowance): the size it was given for and when. */
export interface LargeFileAllowance {
  readonly sourceId: string;
  /** Exactly the LargeFile.relPath text (no normalization). */
  readonly relPath: string;
  readonly size: number;
  /** UTC ISO 8601. */
  readonly allowedAt: string;
}

export interface LargeFilesSection {
  readonly allowances: readonly LargeFileAllowance[];
}

const SOURCE_ID = /^(?:local|git|plugin)-[0-9a-f]{12}$/;

function parseAllowance(value: unknown): LargeFileAllowance | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const a = value as Record<string, unknown>;
  if (typeof a.sourceId !== 'string' || !SOURCE_ID.test(a.sourceId)) return null;
  if (typeof a.relPath !== 'string' || a.relPath === '' || a.relPath.length > 4096) return null;
  if (!Number.isSafeInteger(a.size) || (a.size as number) < 0) return null;
  if (typeof a.allowedAt !== 'string' || Number.isNaN(Date.parse(a.allowedAt))) return null;
  return {
    sourceId: a.sourceId,
    relPath: a.relPath,
    size: a.size as number,
    allowedAt: a.allowedAt,
  };
}

/** U31: large-files.json; one invalid allowance makes the section broken (renamed, defaults). */
export function parseLargeFiles(raw: Record<string, unknown>): LargeFilesSection | null {
  if (raw.allowances === undefined) return { allowances: [] };
  if (!Array.isArray(raw.allowances)) return null;
  const allowances: LargeFileAllowance[] = [];
  for (const item of raw.allowances) {
    const allowance = parseAllowance(item);
    if (allowance === null) return null;
    allowances.push(allowance);
  }
  return { allowances };
}

const fileOf = (dir: string, name: string): string => join(dir, `${name}.json`);
const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export function createSectionStore(options: SectionStoreOptions): SectionStore {
  const { dir, logger } = options;
  const ops = options.ops ?? nodeWriteOps;
  const now = options.now ?? (() => new Date());
  const raws = new Map<string, Record<string, unknown>>();
  const queues = new Map<string, Promise<unknown>>();
  const recoveredList: RecoveredSection[] = [];

  const checkName = (name: string): void => {
    if (!SECTION_NAME.test(name)) throw new RangeError(`invalid section name: ${name}`);
  };

  /** Runs `task` after every earlier task of the same section has settled. */
  const enqueue = <R>(name: string, task: () => Promise<R>): Promise<R> => {
    const previous = queues.get(name) ?? Promise.resolve();
    const next = previous.then(task, task);
    queues.set(
      name,
      next.catch(() => undefined),
    );
    return next;
  };

  const quarantine = async (name: string): Promise<void> => {
    const stamp = now().toISOString().replace(/[:.]/g, '-');
    const movedTo = `${name}.broken-${stamp}.json`;
    await ops.rename(fileOf(dir, name), join(dir, movedTo));
    recoveredList.push({ section: name, movedTo });
    logger.warn(
      { event: 'settings-recovered', section: name, movedTo },
      `section file ${name}.json could not be read; renamed to ${movedTo} and started from defaults`,
    );
  };

  const loadRaw = async (name: string): Promise<Record<string, unknown> | null | 'broken'> => {
    let text: string;
    try {
      text = await readFile(fileOf(dir, name), 'utf8');
    } catch (err) {
      if ((err as { code?: unknown }).code === 'ENOENT') return null;
      throw err;
    }
    try {
      const value: unknown = JSON.parse(text);
      if (isObject(value) && value.schemaVersion === SCHEMA_VERSION) return value;
    } catch {
      // Not JSON: handled as broken below (BR6.4).
    }
    return 'broken';
  };

  const readValidated = async <T extends object>(
    name: string,
    parse: Parse<T>,
    defaults: T,
  ): Promise<T> => {
    const raw = await loadRaw(name);
    if (raw === null) {
      raws.set(name, {});
      return defaults;
    }
    const parsed = raw === 'broken' ? null : parse(raw);
    if (raw === 'broken' || parsed === null) {
      await quarantine(name);
      raws.set(name, {});
      return defaults;
    }
    raws.set(name, raw);
    return parsed;
  };

  const writeNow = async (name: string, value: object): Promise<void> => {
    const merged = { ...(raws.get(name) ?? {}), ...value, schemaVersion: SCHEMA_VERSION };
    const text = `${JSON.stringify(merged, null, 2)}\n`;
    assertNoSecrets(name, text, options.secrets?.() ?? []);
    const target = fileOf(dir, name);
    const tmp = `${target}.tmp-${process.pid}-${randomBytes(4).toString('hex')}`;
    let handle: FileHandle | undefined;
    try {
      handle = await ops.open(tmp, 'wx', FILE_MODE);
      await handle.writeFile(text, 'utf8');
      await handle.sync();
      await handle.close();
      handle = undefined;
      await ops.rename(tmp, target);
      await ops.syncDir(dir);
    } catch (err) {
      await handle?.close().catch(() => undefined);
      await ops.unlink(tmp).catch(() => undefined);
      throw err;
    }
    raws.set(name, merged);
  };

  return {
    read: (name, parse, defaults) => {
      checkName(name);
      return enqueue(name, () => readValidated(name, parse, defaults));
    },
    readRaw: (name) => {
      checkName(name);
      return enqueue(name, async () => {
        const raw = await loadRaw(name);
        return raw === 'broken' ? null : raw;
      });
    },
    write: (name, value) => {
      checkName(name);
      return enqueue(name, () => writeNow(name, value));
    },
    update: (name, parse, defaults, change) => {
      checkName(name);
      return enqueue(name, async () => {
        const current = raws.has(name)
          ? (parse(raws.get(name) ?? {}) ?? defaults)
          : await readValidated(name, parse, defaults);
        const next = change(current);
        await writeNow(name, next);
        return next;
      });
    },
    recovered: () => [...recoveredList],
  };
}
