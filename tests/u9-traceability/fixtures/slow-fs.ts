// U9 test double over the real read-only file system: counts calls and delays the ones whose
// path matches, so reads can be caught in flight (snapshot changes, time limits, close()).
import {
  nodeSafeFs,
  type ReadHandle,
  type SafeFs,
} from '../../../src/server/record-reader/safe-fs.ts';

export interface SlowFs extends SafeFs {
  readonly calls: string[];
  /** Calls whose path contains `part`. */
  count(part: string): number;
  delayMs: number;
  slowWhen: (path: string) => boolean;
}

export function slowFs(delayMs = 0, slowWhen: (path: string) => boolean = () => true): SlowFs {
  const calls: string[] = [];
  const fs: SlowFs = {
    calls,
    delayMs,
    slowWhen,
    count: (part) => calls.filter((c) => c.includes(part)).length,
    readFile: (p) => run(p, () => nodeSafeFs.readFile(p)),
    readdir: (p) => run(p, () => nodeSafeFs.readdir(p)),
    stat: (p) => run(p, () => nodeSafeFs.stat(p)),
    lstat: (p) => run(p, () => nodeSafeFs.lstat(p)),
    realpath: (p) => run(p, () => nodeSafeFs.realpath(p)),
    open: async (p): Promise<ReadHandle> => {
      const handle = await run(p, () => nodeSafeFs.open!(p));
      return {
        stat: () => run(p, () => handle.stat()),
        read: (position, length) => run(p, () => handle.read(position, length)),
        close: () => handle.close(),
      };
    },
  };
  async function run<T>(path: string, op: () => Promise<T>): Promise<T> {
    calls.push(path);
    if (fs.delayMs > 0 && fs.slowWhen(path)) await new Promise((r) => setTimeout(r, fs.delayMs));
    return op();
  }
  return fs;
}

/** Waits until `check()` is true (polling every 5 ms), at most `ms`. */
export async function until(check: () => boolean, ms = 5_000): Promise<void> {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error('condition not reached in time');
    await new Promise((r) => setTimeout(r, 5));
  }
}
