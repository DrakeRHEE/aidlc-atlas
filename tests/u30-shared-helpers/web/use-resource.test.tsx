// U30 useResource (BR302.1-BR302.4, functional-spec.md section 3 state table, NFR2.301,
// NFR5.302, security-design.md S1-S4 and S9, review R-02): a null key asks nothing; the answer
// of the current request key `key#dataVersion#reloadTick` shows; a new key, a new dataVersion or
// reload() asks again and the old answer never shows under the new key; without share a
// replaced or unmounted request is aborted and an abort is no failure; share gives one promise
// per key to every place, never aborts, forgets a failed promise and keeps at most 200 keys; a
// failure logs only the given name and the error name, and nothing without a name.
import { act, renderHook } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { ApiAbortedError } from '../../../src/web/api/client.ts';
import {
  SHARED_REQUEST_LIMIT,
  useResource,
  type ResourceOptions,
} from '../../../src/web/app-shell/use-resource.ts';

const shell = vi.hoisted(() => ({ dataVersion: 0 }));
vi.mock('../../../src/web/app-shell/shell-context.tsx', () => ({ useShell: () => shell }));

const SECRET = 'U30-SECRET-SAMPLE';

interface Deferred<T> {
  readonly promise: Promise<T>;
  resolve(value: T): void;
  reject(reason: unknown): void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  return { promise, resolve, reject };
}

/** A load whose calls each get their own deferred answer; `signals` records what it got. */
function controlledLoad<T>() {
  const calls: Deferred<T>[] = [];
  const signals: AbortSignal[] = [];
  const load = vi.fn((signal: AbortSignal) => {
    const d = deferred<T>();
    calls.push(d);
    signals.push(signal);
    return d.promise;
  });
  return { load, calls, signals };
}

let spies: Record<'error' | 'warn' | 'log', MockInstance>;
beforeEach(() => {
  shell.dataVersion = 0;
  spies = {
    error: vi.spyOn(console, 'error').mockImplementation(() => undefined),
    warn: vi.spyOn(console, 'warn').mockImplementation(() => undefined),
    log: vi.spyOn(console, 'log').mockImplementation(() => undefined),
  };
});
afterEach(() => {
  vi.restoreAllMocks();
});

const consoleText = (): string =>
  Object.values(spies)
    .flatMap((spy) => spy.mock.calls.flat())
    .map(String)
    .join(' ');
const consoleCalls = (): number =>
  Object.values(spies).reduce((sum, spy) => sum + spy.mock.calls.length, 0);

/** Lets the settled promises run their then callbacks inside act. */
const flush = () => act(async () => undefined);

type Props = { key: string | null; options?: ResourceOptions };

describe('U30 useResource - the state table', () => {
  it('asks nothing for a null key (value null, failed false)', async () => {
    const { load } = controlledLoad<number>();
    const { result } = renderHook(() => useResource(null, load));
    await flush();
    expect(load).not.toHaveBeenCalled();
    expect(result.current.value).toBeNull();
    expect(result.current.failed).toBe(false);
  });

  it('shows the answer of the current key', async () => {
    const { load, calls } = controlledLoad<{ n: number }>();
    const { result } = renderHook(() => useResource('t1:value', load));
    expect(load).toHaveBeenCalledTimes(1);
    expect(result.current.value).toBeNull();
    const answer = { n: 4 };
    calls[0]!.resolve(answer);
    await flush();
    expect(result.current.value).toBe(answer);
    expect(result.current.failed).toBe(false);
  });

  it('logs the failure name and the error name only (S1)', async () => {
    const { load, calls } = controlledLoad<number>();
    const { result } = renderHook(() =>
      useResource('t1:s1', load, { failureLog: 'u13-chart-request-failed' }),
    );
    calls[0]!.reject(new TypeError(SECRET));
    await flush();
    expect(spies.error).toHaveBeenCalledTimes(1);
    expect(spies.error.mock.calls[0]).toEqual(['u13-chart-request-failed', 'TypeError']);
    expect(consoleText()).not.toContain(SECRET);
    expect(result.current.failed).toBe(true);
    expect(result.current.value).toBeNull();
  });

  it("logs 'unknown' for a rejection that is not an Error (S2)", async () => {
    const { load, calls } = controlledLoad<number>();
    const { result } = renderHook(() =>
      useResource('t1:s2', load, { failureLog: 'u13-chart-request-failed' }),
    );
    calls[0]!.reject(SECRET);
    await flush();
    expect(spies.error.mock.calls).toEqual([['u13-chart-request-failed', 'unknown']]);
    expect(consoleText()).not.toContain(SECRET);
    expect(result.current.failed).toBe(true);
  });

  it.each([false, true])('logs nothing without failureLog (S3, share %s)', async (share) => {
    const { load, calls } = controlledLoad<number>();
    const { result } = renderHook(() => useResource(`t1:s3:${share}`, load, { share }));
    calls[0]!.reject(new Error(SECRET));
    await flush();
    expect(consoleCalls()).toBe(0);
    expect(result.current.failed).toBe(true);
  });

  it('aborts the replaced request, drops its late answer and is no failure (S4)', async () => {
    const { load, calls, signals } = controlledLoad<string>();
    const { result, rerender } = renderHook(
      ({ key, options }: Props) => useResource(key, load, options),
      { initialProps: { key: 't1:s4:a', options: { failureLog: 'u13-chart-request-failed' } } },
    );
    rerender({ key: 't1:s4:b', options: { failureLog: 'u13-chart-request-failed' } });
    expect(signals[0]!.aborted).toBe(true);
    expect(signals[1]!.aborted).toBe(false);
    calls[0]!.reject(new ApiAbortedError());
    await flush();
    expect(consoleCalls()).toBe(0);
    expect(result.current.failed).toBe(false);
    expect(result.current.value).toBeNull();
    calls[1]!.resolve('b');
    await flush();
    expect(result.current.value).toBe('b');
  });

  it('never shows a late answer of an aborted request under the new key', async () => {
    const { load, calls } = controlledLoad<string>();
    const { result, rerender } = renderHook(({ key }: Props) => useResource(key, load), {
      initialProps: { key: 't1:late:a' } as Props,
    });
    rerender({ key: 't1:late:b' });
    calls[0]!.resolve('a');
    await flush();
    expect(result.current.value).toBeNull();
    expect(result.current.failed).toBe(false);
  });

  it('asks again when the dataVersion goes up and hides the old value meanwhile', async () => {
    const { load, calls, signals } = controlledLoad<string>();
    const { result, rerender } = renderHook(() => useResource('t1:version', load));
    calls[0]!.resolve('v0');
    await flush();
    expect(result.current.value).toBe('v0');
    shell.dataVersion = 1;
    rerender();
    expect(load).toHaveBeenCalledTimes(2);
    expect(result.current.value).toBeNull();
    calls[1]!.resolve('v1');
    await flush();
    expect(result.current.value).toBe('v1');
    expect(signals[0]!.aborted).toBe(true);
  });

  it('asks again on reload() after a failure; the old state stays hidden meanwhile', async () => {
    const { load, calls } = controlledLoad<string>();
    const { result } = renderHook(() =>
      useResource('t1:reload', load, { failureLog: 'u13-chart-request-failed' }),
    );
    calls[0]!.reject(new Error('down'));
    await flush();
    expect(result.current.failed).toBe(true);
    act(() => result.current.reload());
    expect(load).toHaveBeenCalledTimes(2);
    expect(result.current.failed).toBe(false);
    expect(result.current.value).toBeNull();
    calls[1]!.resolve('again');
    await flush();
    expect(result.current.value).toBe('again');
  });

  it('asks again when the load function changes for the same key (functional-spec 8)', async () => {
    const first = controlledLoad<string>();
    const second = controlledLoad<string>();
    const { rerender } = renderHook(({ load }) => useResource('t1:load', load), {
      initialProps: { load: first.load },
    });
    rerender({ load: second.load });
    expect(first.load).toHaveBeenCalledTimes(1);
    expect(second.load).toHaveBeenCalledTimes(1);
    expect(first.signals[0]!.aborted).toBe(true);
  });

  it('aborts the request when the place goes away (no share)', async () => {
    const { load, calls, signals } = controlledLoad<string>();
    const { unmount } = renderHook(() =>
      useResource('t1:unmount', load, { failureLog: 'u13-chart-request-failed' }),
    );
    unmount();
    expect(signals[0]!.aborted).toBe(true);
    calls[0]!.reject(new ApiAbortedError());
    await flush();
    expect(consoleCalls()).toBe(0);
  });
});

describe('U30 useResource - share mode (U4 number slots)', () => {
  it('gives one load to two places of the same key and never aborts it', async () => {
    const { load, calls, signals } = controlledLoad<number>();
    const one = renderHook(() => useResource('t2:pair', load, { share: true }));
    const two = renderHook(() => useResource('t2:pair', load, { share: true }));
    expect(load).toHaveBeenCalledTimes(1);
    one.unmount();
    expect(signals[0]!.aborted).toBe(false);
    calls[0]!.resolve(7);
    await flush();
    expect(two.result.current.value).toBe(7);
  });

  it('forgets a failed promise: the same request key mounted again loads again (S9, R-02)', async () => {
    const { load, calls } = controlledLoad<number>();
    const first = renderHook(() => useResource('t2:fail', load, { share: true }));
    calls[0]!.reject(new Error('down'));
    await flush();
    expect(first.result.current.failed).toBe(true);
    first.unmount();
    const again = renderHook(() => useResource('t2:fail', load, { share: true }));
    expect(load).toHaveBeenCalledTimes(2);
    calls[1]!.resolve(3);
    await flush();
    expect(again.result.current.value).toBe(3);
    // A successful key stays shared: a third place takes the same answer without a load.
    const third = renderHook(() => useResource('t2:fail', load, { share: true }));
    await flush();
    expect(load).toHaveBeenCalledTimes(2);
    expect(third.result.current.value).toBe(3);
  });

  it('keeps at most 200 keys: the oldest key loads again after the 201st (S9, R-02)', async () => {
    const load = vi.fn(async () => 1);
    const { rerender, unmount } = renderHook(
      ({ key }: Props) => useResource(key, load, { share: true }),
      { initialProps: { key: 't2:cap:0' } as Props },
    );
    for (let i = 1; i <= SHARED_REQUEST_LIMIT; i += 1) rerender({ key: `t2:cap:${i}` });
    await flush();
    expect(SHARED_REQUEST_LIMIT).toBe(200);
    expect(load).toHaveBeenCalledTimes(201);
    unmount();
    renderHook(() => useResource('t2:cap:200', load, { share: true }));
    expect(load).toHaveBeenCalledTimes(201); // the newest key is still shared
    renderHook(() => useResource('t2:cap:0', load, { share: true }));
    expect(load).toHaveBeenCalledTimes(202); // the oldest key was dropped
  });
});

// The U4 and U6 hooks as they were before U30 (commit 6efaec8), kept here as the reference the
// shared hook is compared against on the same event sequence (security-design.md S3).
const legacyShared = new Map<string, Promise<unknown>>();
function legacySharedRequest<T>(key: string, load: () => Promise<T>): Promise<T> {
  let found = legacyShared.get(key) as Promise<T> | undefined;
  if (!found) {
    found = load();
    legacyShared.set(key, found);
    found.catch(() => legacyShared.delete(key));
    if (legacyShared.size > 200) legacyShared.delete(legacyShared.keys().next().value as string);
  }
  return found;
}
function useLegacyLoad<T>(key: string | null, load: () => Promise<T>, share: boolean) {
  const fullKey = key === null ? null : `${key}#${shell.dataVersion}`;
  const [state, setState] = useState<{ key: string; value: T | null; failed: boolean } | null>(
    null,
  );
  useEffect(() => {
    if (fullKey === null) return undefined;
    let active = true;
    (share ? legacySharedRequest(fullKey, load) : load()).then(
      (value) => {
        if (active) setState({ key: fullKey, value, failed: false });
      },
      () => {
        if (active) setState({ key: fullKey, value: null, failed: true });
      },
    );
    return () => {
      active = false;
    };
  }, [fullKey, load, share]);
  if (state === null || state.key !== fullKey) return { value: null, failed: false };
  return { value: state.value, failed: state.failed };
}

describe('U30 useResource - the same results as the old U4 / U6 hooks', () => {
  it.each([
    ['U4 (share)', true],
    ['U6', false],
  ])('%s: null, wait, value, new key, late answer, failure, new version', async (_, share) => {
    const newer = controlledLoad<string>();
    const older = controlledLoad<string>();
    const tag = share ? 't3:u4' : 't3:u6';
    const hookProps = { initialProps: { key: null } as Props };
    const now = renderHook(({ key }: Props) => useResource(key, newer.load, { share }), hookProps);
    // The old hooks called load() with no argument; one stable wrapper keeps that shape.
    const olderLoad = () => older.load(new AbortController().signal);
    const was = renderHook(({ key }: Props) => useLegacyLoad(key, olderLoad, share), hookProps);
    const rows: unknown[][] = [];
    const row = () =>
      rows.push([
        { value: now.result.current.value, failed: now.result.current.failed },
        was.result.current,
      ]);
    const both = (key: string | null) => {
      now.rerender({ key });
      was.rerender({ key });
    };
    row(); // null key
    both(`${tag}:a`);
    row(); // waiting
    newer.calls[0]!.resolve('a');
    older.calls[0]!.resolve('a');
    await flush();
    row(); // value
    both(`${tag}:b`);
    row(); // new key: old value hidden
    newer.calls[1]!.reject(new Error('down'));
    older.calls[1]!.reject(new Error('down'));
    await flush();
    row(); // failure
    shell.dataVersion = 1;
    both(`${tag}:b`);
    row(); // new version: asks again, waiting
    newer.calls[2]!.resolve('b1');
    older.calls[2]!.resolve('b1');
    await flush();
    row(); // value of the new version
    for (const [current, legacy] of rows) expect(current).toEqual(legacy);
    expect(rows.map(([current]) => current)).toEqual([
      { value: null, failed: false },
      { value: null, failed: false },
      { value: 'a', failed: false },
      { value: null, failed: false },
      { value: null, failed: true },
      { value: null, failed: false },
      { value: 'b1', failed: false },
    ]);
    expect(newer.load).toHaveBeenCalledTimes(older.load.mock.calls.length);
    expect(consoleCalls()).toBe(0);
  });
});
