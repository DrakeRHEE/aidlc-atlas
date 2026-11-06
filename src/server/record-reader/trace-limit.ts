// U9 trace read limiter (performance-design.md section 2, NFR1.39, NFR6.32): at most `max`
// trace jobs of one source run at the same time. Unlike limitFs (the re-read's limiter, which
// stops a whole source), every job brings its own AbortSignal:
//   - a job still waiting when its signal aborts leaves the queue and rejects with AbortError
//     (it never takes a place);
//   - a running job is never cut off: its place comes back in `finally` once it settles, so a
//     file handle opened inside it is always closed first;
//   - a signal that is already aborted rejects at once.
// There is no source-wide stop: one intent's signal only ends that intent's jobs.

export const TRACE_READS_PER_SOURCE = 4;

/** The error a trace job gets when its signal aborted (name 'AbortError', like fetch). */
export function traceAbortError(): Error {
  const error = new Error('trace read aborted');
  error.name = 'AbortError';
  return error;
}

export const isAbortError = (err: unknown): boolean =>
  (err as { name?: unknown } | null)?.name === 'AbortError';

export interface TraceLimiter {
  run<T>(job: () => Promise<T>, signal?: AbortSignal): Promise<T>;
  /** Jobs running now (tests). */
  readonly active: number;
  /** Jobs waiting for a place (tests). */
  readonly waiting: number;
}

interface Waiter {
  readonly start: () => void;
  readonly signal: AbortSignal | undefined;
  readonly onAbort: () => void;
}

export function createTraceLimiter(max: number = TRACE_READS_PER_SOURCE): TraceLimiter {
  if (!Number.isInteger(max) || max < 1) {
    throw new RangeError(`max must be a positive integer, got ${max}`);
  }
  let active = 0;
  const queue: Waiter[] = [];

  const release = (): void => {
    active -= 1;
    const next = queue.shift();
    if (next) {
      next.signal?.removeEventListener('abort', next.onAbort);
      next.start();
    }
  };

  const run = <T>(job: () => Promise<T>, signal?: AbortSignal): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      if (signal?.aborted) {
        reject(traceAbortError());
        return;
      }
      const start = (): void => {
        active += 1;
        let work: Promise<T>;
        try {
          work = job();
        } catch (err) {
          work = Promise.reject(err);
        }
        // The place comes back before the caller hears the result (finally semantics).
        work.then(
          (value) => {
            release();
            resolve(value);
          },
          (err: unknown) => {
            release();
            reject(err);
          },
        );
      };
      if (active < max) {
        start();
        return;
      }
      const waiter: Waiter = {
        start,
        signal,
        onAbort: () => {
          const index = queue.indexOf(waiter);
          if (index >= 0) queue.splice(index, 1);
          reject(traceAbortError());
        },
      };
      signal?.addEventListener('abort', waiter.onAbort, { once: true });
      queue.push(waiter);
    });

  return {
    run,
    get active() {
      return active;
    },
    get waiting() {
      return queue.length;
    },
  };
}
