// U9 trace limiter (performance-design.md section 2, NFR1.39, NFR6.32): the concurrency cap, a
// waiting job's abort that never takes a place, a running job's abort that gives the place back
// only once it settled, a failing job that still gives its place back, first-in first-out
// order, and a signal that is already aborted.
import { describe, expect, it } from 'vitest';
import { createTraceLimiter, isAbortError } from '../../../src/server/record-reader/index.ts';

/** A job that resolves when told to. */
function gate<T = string>(value: T) {
  let open!: () => void;
  const started = { value: false };
  const job = () => {
    started.value = true;
    return new Promise<T>((resolve) => {
      open = () => resolve(value);
    });
  };
  return { job, started, open: () => open() };
}

const tick = () => new Promise((r) => setImmediate(r));

describe('U9 createTraceLimiter', () => {
  it('runs at most max jobs at once and finishes them all', async () => {
    const limiter = createTraceLimiter(2);
    let running = 0;
    let most = 0;
    const jobs = Array.from({ length: 6 }, (_, i) =>
      limiter.run(async () => {
        running += 1;
        most = Math.max(most, running);
        await tick();
        running -= 1;
        return i;
      }),
    );
    expect(limiter.active).toBe(2);
    expect(limiter.waiting).toBe(4);
    expect(await Promise.all(jobs)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(most).toBe(2);
    expect(limiter.active).toBe(0);
  });

  it('drops a waiting job whose signal aborts: AbortError, it never takes a place', async () => {
    const limiter = createTraceLimiter(1);
    const first = gate('first');
    const running = limiter.run(first.job);
    const waiting = gate('second');
    const controller = new AbortController();
    const dropped = limiter.run(waiting.job, controller.signal);
    expect(limiter.waiting).toBe(1);
    controller.abort();
    const err = await dropped.catch((e: unknown) => e);
    expect(isAbortError(err)).toBe(true);
    expect(limiter.waiting).toBe(0);
    first.open();
    expect(await running).toBe('first');
    await tick();
    expect(waiting.started.value).toBe(false);
    expect(limiter.active).toBe(0);
  });

  it('lets a running job finish after its abort and only then gives the place back', async () => {
    const limiter = createTraceLimiter(1);
    const controller = new AbortController();
    const first = gate('done');
    const running = limiter.run(first.job, controller.signal);
    const next = gate('next');
    const queued = limiter.run(next.job);
    controller.abort();
    await tick();
    expect(limiter.active).toBe(1);
    expect(next.started.value).toBe(false);
    first.open();
    expect(await running).toBe('done');
    await tick();
    expect(next.started.value).toBe(true);
    next.open();
    expect(await queued).toBe('next');
  });

  it('gives the place back when a job throws or rejects', async () => {
    const limiter = createTraceLimiter(1);
    const thrown = limiter.run(() => {
      throw new Error('sync failure');
    });
    await expect(thrown).rejects.toThrow('sync failure');
    const rejected = limiter.run(() => Promise.reject(new Error('async failure')));
    await expect(rejected).rejects.toThrow('async failure');
    expect(await limiter.run(async () => 'after')).toBe('after');
    expect(limiter.active).toBe(0);
  });

  it('starts waiting jobs first in, first out', async () => {
    const limiter = createTraceLimiter(1);
    const order: number[] = [];
    const first = gate(0);
    const head = limiter.run(first.job);
    const rest = [1, 2, 3].map((n) =>
      limiter.run(async () => {
        order.push(n);
        return n;
      }),
    );
    first.open();
    await head;
    await Promise.all(rest);
    expect(order).toEqual([1, 2, 3]);
  });

  it('refuses a signal that is already aborted and a max that is not a positive integer', async () => {
    const limiter = createTraceLimiter(4);
    let called = false;
    const err = await limiter
      .run(async () => {
        called = true;
      }, AbortSignal.abort())
      .catch((e: unknown) => e);
    expect(isAbortError(err)).toBe(true);
    expect(called).toBe(false);
    expect(() => createTraceLimiter(0)).toThrow(RangeError);
    expect(() => createTraceLimiter(1.5)).toThrow(RangeError);
  });
});
