// U9 test doubles (unit-test-instructions.md: SafeFs doubles for a stat size that differs from
// the real size and for slow reads). An in-memory read-only file system: files by absolute POSIX
// path, folders derived from them. It counts every call and can delay or change answers.
import type {
  DirEntry,
  FileInfo,
  ReadHandle,
  SafeFs,
} from '../../../src/server/record-reader/index.ts';

export interface MemoryFsOptions {
  /** Delay before every answer (ms). */
  readonly delayMs?: number;
  /** The size handle.stat() reports for a path (default the real length). */
  readonly statSize?: (path: string) => number | undefined;
  /** realpath of a path (default itself). */
  readonly realpath?: (path: string) => string;
}

export interface MemoryFs extends SafeFs {
  /** Every call as 'op path' (readdir, realpath, open, stat, read, close). */
  readonly calls: string[];
  /** Lengths asked of handle.read(). */
  readonly readLengths: number[];
  /** Handles opened and not closed yet. */
  openHandles(): number;
  set(path: string, content: string | Buffer, mtimeMs?: number): void;
}

const notFound = (path: string): Error =>
  Object.assign(new Error(`ENOENT: ${path}`), { code: 'ENOENT' });

export function memoryFs(
  initial: Readonly<Record<string, string | Buffer>> = {},
  options: MemoryFsOptions = {},
): MemoryFs {
  const files = new Map<string, { bytes: Buffer; mtimeMs: number }>();
  const calls: string[] = [];
  const readLengths: number[] = [];
  let open = 0;
  const wait = async (): Promise<void> => {
    if (options.delayMs) await new Promise((r) => setTimeout(r, options.delayMs));
  };
  const set = (path: string, content: string | Buffer, mtimeMs = 1_000): void => {
    files.set(path, { bytes: Buffer.isBuffer(content) ? content : Buffer.from(content), mtimeMs });
  };
  for (const [path, content] of Object.entries(initial)) set(path, content);
  const isDir = (path: string): boolean => {
    const prefix = path.endsWith('/') ? path : `${path}/`;
    for (const key of files.keys()) if (key.startsWith(prefix)) return true;
    return false;
  };
  const info = (path: string): FileInfo => {
    const file = files.get(path);
    if (file) {
      return {
        isDirectory: false,
        isFile: true,
        isSymbolicLink: false,
        size: file.bytes.length,
        mtimeMs: file.mtimeMs,
      };
    }
    if (isDir(path)) {
      return { isDirectory: true, isFile: false, isSymbolicLink: false, size: 0, mtimeMs: 0 };
    }
    throw notFound(path);
  };
  const fs: MemoryFs = {
    calls,
    readLengths,
    openHandles: () => open,
    set,
    async readFile(path) {
      calls.push(`readFile ${path}`);
      await wait();
      const file = files.get(path);
      if (!file) throw notFound(path);
      return file.bytes.toString('utf8');
    },
    async readdir(path) {
      calls.push(`readdir ${path}`);
      await wait();
      if (!isDir(path)) throw notFound(path);
      const prefix = `${path}/`;
      const seen = new Map<string, DirEntry>();
      for (const key of files.keys()) {
        if (!key.startsWith(prefix)) continue;
        const [name, ...rest] = key.slice(prefix.length).split('/');
        if (!name || seen.has(name)) continue;
        seen.set(name, { name, isDirectory: rest.length > 0, isFile: rest.length === 0 });
      }
      return [...seen.values()];
    },
    async stat(path) {
      calls.push(`stat ${path}`);
      await wait();
      return info(path);
    },
    async lstat(path) {
      calls.push(`lstat ${path}`);
      return info(path);
    },
    async realpath(path) {
      calls.push(`realpath ${path}`);
      await wait();
      const real = options.realpath?.(path) ?? path;
      if (!files.has(real) && !isDir(real) && real === path) throw notFound(path);
      return real;
    },
    async open(path): Promise<ReadHandle> {
      calls.push(`open ${path}`);
      await wait();
      const file = files.get(path);
      if (!file) throw notFound(path);
      open += 1;
      return {
        stat: async () => {
          calls.push(`fstat ${path}`);
          const size = options.statSize?.(path) ?? file.bytes.length;
          return { ...info(path), size };
        },
        read: async (position, length) => {
          calls.push(`read ${path}`);
          readLengths.push(length);
          await wait();
          return file.bytes.subarray(position, position + length);
        },
        close: async () => {
          calls.push(`close ${path}`);
          open -= 1;
        },
      };
    },
  };
  return fs;
}
