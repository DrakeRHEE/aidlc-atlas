// U31 test helpers (unit-test-instructions.md "모킹"): a hand-driven clock and a record fs over a
// small real workspace in which some files are virtual - their size, time, inode and bytes come
// from the test, so a 64 MiB or 9 MiB audit file never exists on disk. Every handle read is
// logged (position, length), and reads can be held to stall a source.
import type {
  ClockPort,
  FileInfo,
  ReadHandle,
  SafeFs,
} from '../../../../src/server/record-reader/index.ts';
import { syncFs } from '../../../u1-walking-skeleton/server/helpers/workspace.ts';

/** A clock whose time moves only when the test says so. */
export function manualClock(start = 1_000) {
  let now = start;
  let nextId = 1;
  const timers = new Map<number, { at: number; run: () => void }>();
  const clock: ClockPort = {
    now: () => now,
    setTimer: (run, ms) => {
      const id = nextId++;
      timers.set(id, { at: now + ms, run });
      return id;
    },
    clearTimer: (handle) => {
      timers.delete(handle as number);
    },
  };
  return {
    clock,
    now: () => now,
    pending: () => timers.size,
    /** Moves the time on and runs the timers that came due, in time order. */
    advance(ms: number): void {
      const target = now + ms;
      for (;;) {
        const due = [...timers.entries()]
          .filter(([, t]) => t.at <= target)
          .sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
        if (!due) break;
        timers.delete(due[0]);
        now = Math.max(now, due[1].at);
        due[1].run();
      }
      now = target;
    },
  };
}

/** A file whose stat and bytes the test decides. */
export interface VirtualFile {
  size: number;
  mtimeMs: number;
  ino: string;
  /** The bytes at [position, position + length) (shorter at the end). */
  bytes(position: number, length: number): Uint8Array;
  /** When set, handle.stat() reports this size instead (the file changed after the stat). */
  handleSize?: number;
}

/** A virtual file over a fixed byte string. */
export function bufferFile(content: Uint8Array | string, extra: Partial<VirtualFile> = {}) {
  const data = typeof content === 'string' ? Buffer.from(content, 'utf8') : content;
  const file: VirtualFile = {
    size: data.length,
    mtimeMs: 1_000,
    ino: '42',
    bytes: (position, length) => data.subarray(position, Math.min(data.length, position + length)),
    ...extra,
  };
  return file;
}

/** A virtual file of `size` bytes, each one `byte` (no allocation beyond the asked range). */
export function repeatedFile(size: number, byte: number, extra: Partial<VirtualFile> = {}) {
  const file: VirtualFile = {
    size,
    mtimeMs: 1_000,
    ino: '43',
    bytes: (position, length) =>
      new Uint8Array(Math.max(0, Math.min(size, position + length) - position)).fill(byte),
    ...extra,
  };
  return file;
}

export interface ReadLog {
  readonly path: string;
  readonly position: number;
  readonly length: number;
}

export interface RecordFsOptions {
  /**
   * Called before every operation (a handle read also gets its position); a promise holds the
   * operation until it settles.
   */
  readonly before?: (op: string, path: string, position?: number) => Promise<void> | void;
  /** Called after every handle read with the asked length (the clock can move here). */
  readonly afterRead?: (read: ReadLog) => void;
}

/** The record fs: real files of the workspace, virtual files on top (see the header). */
export function recordFs(virtual: Map<string, VirtualFile>, options: RecordFsOptions = {}) {
  const base = syncFs();
  const reads: ReadLog[] = [];
  const opened: string[] = [];
  const hold = async (op: string, path: string, position?: number): Promise<void> => {
    await options.before?.(op, path, position);
  };
  const infoOf = (file: VirtualFile, size = file.size): FileInfo => ({
    isDirectory: false,
    isFile: true,
    isSymbolicLink: false,
    size,
    mtimeMs: file.mtimeMs,
    ino: file.ino,
  });
  const realHandle = async (path: string): Promise<ReadHandle> => {
    const info = await base.stat(path);
    const bytes = Buffer.from(await base.readFile(path), 'utf8');
    return {
      stat: async () => ({ ...info, size: bytes.length }),
      read: async (position, length) => {
        await hold('read', path);
        reads.push({ path, position, length });
        options.afterRead?.({ path, position, length });
        return bytes.subarray(position, position + length);
      },
      close: async () => undefined,
    };
  };
  const fs: SafeFs = {
    readFile: async (p) => {
      await hold('readFile', p);
      const file = virtual.get(p);
      return file ? Buffer.from(file.bytes(0, file.size)).toString('utf8') : base.readFile(p);
    },
    readdir: async (p) => {
      await hold('readdir', p);
      return base.readdir(p);
    },
    stat: async (p) => {
      await hold('stat', p);
      const file = virtual.get(p);
      return file ? infoOf(file) : base.stat(p);
    },
    lstat: async (p) => {
      await hold('lstat', p);
      return base.lstat(p);
    },
    realpath: async (p) => {
      await hold('realpath', p);
      return base.realpath(p);
    },
    open: async (p) => {
      await hold('open', p);
      opened.push(p);
      const file = virtual.get(p);
      if (!file) return realHandle(p);
      return {
        stat: async () => infoOf(file, file.handleSize ?? file.size),
        read: async (position, length) => {
          await hold('read', p, position);
          const read = { path: p, position, length };
          reads.push(read);
          options.afterRead?.(read);
          return file.bytes(position, length);
        },
        close: async () => undefined,
      };
    },
  };
  return { fs, reads, opened };
}

/** A promise the test resolves by hand. */
export function deferred<T = void>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

/** Lets every queued promise job and immediate run (a fixed number of loop turns). */
export async function flush(turns = 20): Promise<void> {
  for (let i = 0; i < turns; i += 1) await new Promise((r) => setImmediate(r));
}

const AUDIT_ENTRY =
  '## Stage Start\n**Timestamp**: 2026-10-01T00:00:00Z\n**Event**: STAGE_STARTED\n' +
  '**Stage**: requirements-analysis\n\n---\n\n';

/** Made-up audit text of at least `bytes` bytes, whole entries only (demo form). */
export function auditText(bytes: number): string {
  const header = '# AI-DLC Audit Log\n\n';
  const count = Math.ceil(Math.max(0, bytes - header.length) / AUDIT_ENTRY.length);
  return header + AUDIT_ENTRY.repeat(Math.max(1, count));
}

export const AUDIT_ENTRY_BYTES = AUDIT_ENTRY.length;
