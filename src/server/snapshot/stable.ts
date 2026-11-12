// U30 (C58, BR301.1, BR301.3, BR301.4, NFR6.301): the one retry loop of the server doors that
// read several answers and then check that they all belong to the same snapshot.
//
// Design rule (NFR design review R-01 (a)): the helper knows no store and no snapshot id - its
// arguments are the attempt and the policy only - so it can never compare anything itself.
// Every comparison stays inside the attempt body of each door (BR301.2): the body reads the
// id, awaits what it needs, compares, and from there to its return has no await. When the
// attempt resolves with a value the helper returns that same value at once - no await, no
// check in between - and when it resolves with RETRY (the old loop's `continue`) the helper
// runs the next attempt. An error thrown inside an attempt (a 404, a not-found error, ...)
// goes up unchanged: there is no catch here. After maxAttempts RETRY results the helper throws
// the error policy.exhausted() made, as it is (each door keeps its own 409 shape).
//
// Pure file: no imports, no I/O, no timers.

/** The answer of an attempt that saw the snapshot change: run the next attempt. */
export const RETRY: unique symbol = Symbol('u30-retry');

/** What one attempt resolves with: its value, or RETRY. */
export type AttemptResult<T> = T | typeof RETRY;

/** The retry rule of one door. */
export interface RetryPolicy {
  /** Makes the error thrown when every attempt answered RETRY. */
  readonly exhausted: () => Error;
  /** Attempts before giving up; an integer of at least 1, 5 by default (BR301.4). */
  readonly maxAttempts?: number;
}

/** BR301.4: the attempt count of every door. */
export const DEFAULT_ATTEMPTS = 5;

/** Runs `attempt` until it gives a value, at most maxAttempts times (see the header). */
export async function withStableSnapshot<T>(
  attempt: () => Promise<AttemptResult<T>>,
  policy: RetryPolicy,
): Promise<T> {
  const maxAttempts = policy.maxAttempts ?? DEFAULT_ATTEMPTS;
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
    throw new RangeError('withStableSnapshot: maxAttempts must be an integer of at least 1');
  }
  for (let tried = 0; tried < maxAttempts; tried += 1) {
    const result = await attempt();
    if (result !== RETRY) return result;
  }
  throw policy.exhausted();
}
