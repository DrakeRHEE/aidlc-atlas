// Per-source isolation (reliability-design.md NFR6.8):
// - at most `maxConcurrent` file operations in flight per source (default 2), so a stalled
//   source holds at most two libuv threads;
// - after `stop()`, no new file operation starts; queued and new ones reject.
// U31 (BR312.1): the time limit is "10 s without progress", not 10 s in all. Every operation
// that settles (when it releases its place) reports progress through `onSettle`; after stop()
// nothing is reported any more, so a late operation never counts as progress.
import { openOf, type ReadHandle, type SafeFs } from './safe-fs.ts';

/** U31 (BR312.1): a source with no settled file operation for this long is stopped (timeout). */
export const SOURCE_STALL_MS = 10_000;
/** The earlier name of the same limit (kept for the existing callers and tests). */
export const SOURCE_TIMEOUT_MS = SOURCE_STALL_MS;
export const MAX_READS_PER_SOURCE = 2;

/** Thrown into the reading code of a source that was stopped after its time limit. */
export class SourceStoppedError extends Error {
  constructor() {
    super('source reading stopped after its time limit');
    this.name = 'SourceStoppedError';
  }
}

export interface LimitedFs {
  readonly fs: SafeFs;
  stop(): void;
  isStopped(): boolean;
}

interface Waiter {
  start: () => void;
  cancel: (err: Error) => void;
}

export function limitFs(
  base: SafeFs,
  maxConcurrent: number = MAX_READS_PER_SOURCE,
  onSettle: () => void = () => undefined,
): LimitedFs {
  if (!Number.isInteger(maxConcurrent) || maxConcurrent < 1) {
    throw new RangeError(`maxConcurrent must be a positive integer, got ${maxConcurrent}`);
  }
  let active = 0;
  let stopped = false;
  const queue: Waiter[] = [];

  const release = (): void => {
    active -= 1;
    if (!stopped) onSettle();
    const next = queue.shift();
    if (next) next.start();
  };

  const run = <T>(op: () => Promise<T>): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const start = (): void => {
        if (stopped) {
          reject(new SourceStoppedError());
          return;
        }
        active += 1;
        op().then(resolve, reject).finally(release);
      };
      if (stopped) reject(new SourceStoppedError());
      else if (active < maxConcurrent) start();
      else queue.push({ start, cancel: reject });
    });

  const fs: SafeFs = {
    readFile: (p) => run(() => base.readFile(p)),
    readdir: (p) => run(() => base.readdir(p)),
    stat: (p) => run(() => base.stat(p)),
    lstat: (p) => run(() => base.lstat(p)),
    realpath: (p) => run(() => base.realpath(p)),
    // U2: handle reads count as file operations too; closing always goes through so a
    // stopped source never leaks an open file.
    open: async (p) => {
      const handle = await run(() => openOf(base, p));
      const wrapped: ReadHandle = {
        stat: () => run(() => handle.stat()),
        read: (position, length) => run(() => handle.read(position, length)),
        close: () => handle.close(),
      };
      return wrapped;
    },
  };

  return {
    fs,
    stop: () => {
      stopped = true;
      for (const waiter of queue.splice(0)) waiter.cancel(new SourceStoppedError());
    },
    isStopped: () => stopped,
  };
}
