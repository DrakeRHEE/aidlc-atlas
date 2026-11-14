// The record reader's only door to the file system (NFR5.1, NFR5.2, BR1.6).
// Every operation here only reads: `open` is always called with the read-only 'r' flag, and
// nothing can create, change or delete files. ESLint forbids every other file in
// record-reader/ from importing the fs modules.
//
// U2 (NFR2.7, NFR5.4): createSafeFs(root) binds a SafeFs to an allowed root. Its readInside /
// openInside resolve the real path first and refuse anything outside the root, so a symbolic
// link cannot make the reader open a file elsewhere. Roots in use: each workspace, and
// <home>/.claude for this computer's plugin install record.
import { lstat, open, readdir, readFile, readlink, realpath, stat } from 'node:fs/promises';
import { sep } from 'node:path';

export interface DirEntry {
  readonly name: string;
  readonly isDirectory: boolean;
  readonly isFile: boolean;
}

export interface FileInfo {
  readonly isDirectory: boolean;
  readonly isFile: boolean;
  readonly isSymbolicLink: boolean;
  readonly size: number;
  readonly mtimeMs: number;
  /**
   * U31 (BR313.2): the inode as decimal text from a bigint stat (no precision loss for large
   * inodes). '0' or absent = the file system does not tell (then inodes are not compared).
   */
  readonly ino?: string;
}

/** A read-only file handle: size and time from the same handle, then exact byte ranges. */
export interface ReadHandle {
  stat(): Promise<FileInfo>;
  read(position: number, length: number): Promise<Uint8Array>;
  close(): Promise<void>;
}

/** Read-only file access. Tests substitute their own implementation (stalled or counting). */
export interface SafeFs {
  readFile(path: string): Promise<string>;
  readdir(path: string): Promise<DirEntry[]>;
  stat(path: string): Promise<FileInfo>;
  lstat(path: string): Promise<FileInfo>;
  realpath(path: string): Promise<string>;
  /** Optional: implementations without it get a whole-file fallback (see openOf). */
  open?(path: string): Promise<ReadHandle>;
}

type StatLike = {
  isDirectory(): boolean;
  isFile(): boolean;
  isSymbolicLink(): boolean;
  size: number;
  mtimeMs: number;
  ino: number;
};

/**
 * U31 (BR313.2): the inode as decimal text. A number stat holds inodes up to 2^53 exactly; a
 * larger one is asked again as a bigint stat, so no inode loses precision (size and time keep
 * the number stat's values, as before).
 */
async function withIno(s: StatLike, big: () => Promise<{ ino: bigint }>): Promise<FileInfo> {
  const ino = Number.isSafeInteger(s.ino) ? String(s.ino) : (await big()).ino.toString();
  return {
    isDirectory: s.isDirectory(),
    isFile: s.isFile(),
    isSymbolicLink: s.isSymbolicLink(),
    size: s.size,
    mtimeMs: s.mtimeMs,
    ino,
  };
}

async function openReadOnly(path: string): Promise<ReadHandle> {
  const handle = await open(path, 'r');
  return {
    stat: async () => withIno(await handle.stat(), () => handle.stat({ bigint: true })),
    read: async (position, length) => {
      const buffer = Buffer.alloc(length);
      let done = 0;
      while (done < length) {
        const { bytesRead } = await handle.read(buffer, done, length - done, position + done);
        if (bytesRead === 0) break;
        done += bytesRead;
      }
      return done === length ? buffer : buffer.subarray(0, done);
    },
    close: () => handle.close(),
  };
}

export const nodeSafeFs: SafeFs = {
  readFile: (path) => readFile(path, { encoding: 'utf8', flag: 'r' }),
  readdir: async (path) =>
    (await readdir(path, { withFileTypes: true })).map((e) => ({
      name: e.name,
      isDirectory: e.isDirectory(),
      isFile: e.isFile(),
    })),
  stat: async (path) => withIno(await stat(path), () => stat(path, { bigint: true })),
  lstat: async (path) => withIno(await lstat(path), () => lstat(path, { bigint: true })),
  realpath: (path) => realpath(path),
  open: openReadOnly,
};

/** A handle for a SafeFs without `open`: reads the whole file once (test doubles). */
export function openOf(fs: SafeFs, path: string): Promise<ReadHandle> {
  if (fs.open) return fs.open(path);
  return (async () => {
    const info = await fs.stat(path);
    const bytes = Buffer.from(await fs.readFile(path), 'utf8');
    return {
      stat: async () => ({ ...info, size: bytes.length }),
      read: async (position, length) => bytes.subarray(position, position + length),
      close: async () => undefined,
    };
  })();
}

/** True when the error means "this path does not exist" (ENOENT, or a parent is not a folder). */
export function isNotFound(err: unknown): boolean {
  const code = (err as { code?: unknown } | null)?.code;
  return code === 'ENOENT' || code === 'ENOTDIR';
}

/** Raised when a file resolves (through a symbolic link) outside the allowed root. */
export class OutsideRootError extends Error {
  readonly code = 'EOUTSIDEROOT';
  constructor(path: string) {
    super(`record file resolves outside the workspace root: ${path}`);
    this.name = 'OutsideRootError';
  }
}

export interface RootedFs extends SafeFs {
  readonly root: string;
  readonly realRoot: string;
  /** True when a real path is the root or inside it. */
  isInside(realPath: string): boolean;
  /** Reads a text file whose real path is inside the root. */
  readInside(path: string): Promise<string>;
  /** Opens a file whose real path is inside the root. */
  openInside(path: string): Promise<ReadHandle>;
}

/** Binds `base` to a root whose real path is already known. */
export function rootedFs(base: SafeFs, root: string, realRoot: string): RootedFs {
  const isInside = (real: string): boolean =>
    real === realRoot || real.startsWith(realRoot.endsWith(sep) ? realRoot : realRoot + sep);
  const resolveInside = async (path: string): Promise<string> => {
    const real = await base.realpath(path);
    if (!isInside(real)) throw new OutsideRootError(path);
    return real;
  };
  return {
    readFile: (p) => base.readFile(p),
    readdir: (p) => base.readdir(p),
    stat: (p) => base.stat(p),
    lstat: (p) => base.lstat(p),
    realpath: (p) => base.realpath(p),
    ...(base.open ? { open: (p: string) => base.open!(p) } : {}),
    root,
    realRoot,
    isInside,
    readInside: async (path) => base.readFile(await resolveInside(path)),
    openInside: async (path) => openOf(base, await resolveInside(path)),
  };
}

/** createSafeFs(root): a read-only fs that only opens files really inside `root`. */
export async function createSafeFs(root: string, base: SafeFs = nodeSafeFs): Promise<RootedFs> {
  return rootedFs(base, root, await base.realpath(root));
}

/**
 * Raw read-only operations for isomorphic-git on a local `.git` (NFR5.2). Binary reads
 * return Buffers, as isomorphic-git needs for pack files. No writing function exists here;
 * git-history.ts adds stubs that throw for every write the library might attempt.
 */
export const gitReadOps = {
  readFile: (path: string, options?: { encoding?: BufferEncoding } | BufferEncoding) =>
    readFile(
      path,
      typeof options === 'string' ? { encoding: options, flag: 'r' } : { ...options, flag: 'r' },
    ),
  readdir: (path: string) => readdir(path),
  stat: (path: string) => stat(path),
  lstat: (path: string) => lstat(path),
  readlink: (path: string) => readlink(path),
};
