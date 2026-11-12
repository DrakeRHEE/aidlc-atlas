// U30 withStableSnapshot (BR301.1, BR301.3, BR301.4, NFR6.301, security-design.md S7, S8, S10,
// S11): one attempt at a time, RETRY runs the next one, a value comes back as it is with no
// further attempt, an error thrown inside an attempt goes up unchanged, and after maxAttempts
// RETRY results the policy's own error is thrown as it is. The helper knows no store.
import { describe, expect, it, vi } from 'vitest';
import { HttpError } from '../../../src/server/http/errors.ts';
import {
  RETRY,
  withStableSnapshot,
  type AttemptResult,
} from '../../../src/server/snapshot/index.ts';
import { DEFAULT_ATTEMPTS } from '../../../src/server/snapshot/stable.ts';

interface Answer {
  readonly snapshotId: string;
  readonly total: number;
}

/** An attempt that answers the given results in turn (RETRY or a value). */
function attemptsOf(...results: AttemptResult<Answer>[]) {
  let call = 0;
  return vi.fn(async (): Promise<AttemptResult<Answer>> => {
    const result = results[call] ?? RETRY;
    call += 1;
    return result;
  });
}

const exhaustedError = () => new HttpError(409, 'READ_IN_PROGRESS');

describe('U30 withStableSnapshot', () => {
  it('returns the same value object of a first-attempt answer and tries once (S10)', async () => {
    const answer: Answer = { snapshotId: 's-1', total: 3 };
    const attempt = attemptsOf(answer);
    const exhausted = vi.fn(exhaustedError);
    const store = { id: 's-1' };
    const result = await withStableSnapshot(
      async () => {
        const value = await attempt();
        // The store changes right after the attempt answered: the helper never looks again.
        queueMicrotask(() => {
          store.id = 's-2';
        });
        return value;
      },
      { exhausted },
    );
    expect(result).toBe(answer);
    expect(attempt).toHaveBeenCalledTimes(1);
    expect(exhausted).not.toHaveBeenCalled();
  });

  it('returns the third attempt value after two RETRY answers and tries three times', async () => {
    const answer: Answer = { snapshotId: 's-3', total: 9 };
    const attempt = attemptsOf(RETRY, RETRY, answer);
    const result = await withStableSnapshot(attempt, { exhausted: exhaustedError });
    expect(result).toBe(answer);
    expect(attempt).toHaveBeenCalledTimes(3);
  });

  it('runs the next attempt after RETRY and stops at the value (S11 order)', async () => {
    const answer: Answer = { snapshotId: 's-2', total: 1 };
    const attempt = attemptsOf(RETRY, answer, { snapshotId: 'never', total: 0 });
    await expect(withStableSnapshot(attempt, { exhausted: exhaustedError })).resolves.toBe(answer);
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it("throws the policy's own error as it is after five RETRY answers (S7)", async () => {
    const error = new HttpError(409, 'READ_IN_PROGRESS');
    const exhausted = vi.fn(() => error);
    const attempt = attemptsOf();
    await expect(withStableSnapshot(attempt, { exhausted })).rejects.toBe(error);
    expect(attempt).toHaveBeenCalledTimes(5);
    expect(DEFAULT_ATTEMPTS).toBe(5);
    expect(exhausted).toHaveBeenCalledTimes(1);
  });

  it('rejects with the same error an attempt threw, with no further attempt (S8)', async () => {
    const notFound = new HttpError(404, 'NOT_FOUND');
    const exhausted = vi.fn(exhaustedError);
    let call = 0;
    const attempt = vi.fn(async (): Promise<AttemptResult<Answer>> => {
      call += 1;
      if (call === 2) throw notFound;
      return RETRY;
    });
    await expect(withStableSnapshot(attempt, { exhausted })).rejects.toBe(notFound);
    expect(attempt).toHaveBeenCalledTimes(2);
    expect(exhausted).not.toHaveBeenCalled();
  });

  it('honours maxAttempts 2: two attempts, then the policy error', async () => {
    const error = new Error('two only');
    const attempt = attemptsOf();
    await expect(
      withStableSnapshot(attempt, { exhausted: () => error, maxAttempts: 2 }),
    ).rejects.toBe(error);
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it.each([0, -1, 1.5, Number.NaN])(
    'refuses maxAttempts %s with a RangeError before any attempt',
    async (maxAttempts) => {
      const attempt = attemptsOf({ snapshotId: 's-1', total: 1 });
      const exhausted = vi.fn(exhaustedError);
      await expect(withStableSnapshot(attempt, { exhausted, maxAttempts })).rejects.toBeInstanceOf(
        RangeError,
      );
      expect(attempt).not.toHaveBeenCalled();
      expect(exhausted).not.toHaveBeenCalled();
    },
  );

  it('gives the second attempt value when the store changed during the first attempt (S11)', async () => {
    // A fake store whose id changes while the first attempt awaits: the attempt body compares
    // (as every door does) and answers RETRY; the second attempt sees a steady id.
    const store = { snapshotId: 's-1' };
    const ids = ['s-2'];
    let attempts = 0;
    const result = await withStableSnapshot(
      async (): Promise<AttemptResult<Answer>> => {
        attempts += 1;
        const id = store.snapshotId;
        await Promise.resolve();
        const changed = ids.shift();
        if (changed !== undefined) store.snapshotId = changed;
        // From here to the return there is no await.
        if (store.snapshotId !== id) return RETRY;
        return { snapshotId: id, total: attempts };
      },
      { exhausted: exhaustedError },
    );
    expect(result).toEqual({ snapshotId: 's-2', total: 2 });
    expect(attempts).toBe(2);
  });

  it('takes exactly two arguments and reads only exhausted and maxAttempts of the policy', async () => {
    expect(withStableSnapshot.length).toBe(2);
    const read: string[] = [];
    const policy = new Proxy(
      { exhausted: exhaustedError, maxAttempts: 1 },
      {
        get(target, key, receiver) {
          read.push(String(key));
          return Reflect.get(target, key, receiver);
        },
      },
    );
    await expect(withStableSnapshot(attemptsOf(), policy)).rejects.toBeInstanceOf(HttpError);
    expect([...new Set(read)].sort()).toEqual(['exhausted', 'maxAttempts']);
  });
});
