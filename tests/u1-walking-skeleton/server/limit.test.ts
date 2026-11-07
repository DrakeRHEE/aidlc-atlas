// Per-source time limit and read concurrency (NFR6.8, NFR1.5, NFR1.6).
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  readSources,
  type SafeFs,
  type SourceInput,
} from '../../../src/server/record-reader/index.ts';
import { DEMO_ROOT } from './helpers/demo.ts';
import { addSpace, makeTmpDir, makeWorkspace, removeDir, syncFs } from './helpers/workspace.ts';

const src = (sourceId: string, location: string): SourceInput => ({
  sourceId,
  kind: 'demo-fixture',
  location,
});

/** Git read operations that answer "not found" at once (no real file I/O). */
const notFound = (): Promise<never> =>
  Promise.reject(Object.assign(new Error('ENOENT (test)'), { code: 'ENOENT' }));
const NO_GIT_OPS = { readFile: notFound, stat: notFound, lstat: notFound } as never;

/** A SafeFs whose calls never settle until release() is called; counts every call. */
function stalledFs() {
  const real = syncFs();
  const pending: Array<() => void> = [];
  let calls = 0;
  const hold =
    <K extends keyof SafeFs>(key: K) =>
    (path: string) => {
      calls += 1;
      return new Promise((resolve, reject) => {
        pending.push(() => {
          (real[key] as (p: string) => Promise<unknown>)(path).then(resolve, reject);
        });
      });
    };
  const fs = {
    readFile: hold('readFile'),
    readdir: hold('readdir'),
    stat: hold('stat'),
    lstat: hold('lstat'),
    realpath: hold('realpath'),
  } as SafeFs;
  return {
    fs,
    callCount: () => calls,
    release: () => {
      for (const go of pending.splice(0)) go();
    },
  };
}

describe('per-source time limit (fake clock)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('marks a stalled source as timeout after 10 seconds, not before', async () => {
    const stalled = stalledFs();
    let settled = false;
    const promise = readSources([src('demo:stalled', join(DEMO_ROOT, 'orders'))], {
      fsFor: () => stalled.fs,
    }).then((r) => {
      settled = true;
      return r;
    });
    await vi.advanceTimersByTimeAsync(9_999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const outcome = await promise;
    expect(outcome.results[0]).toMatchObject({ status: 'failed', failureReason: 'timeout' });
  });

  it('reads the other sources normally while one source is stalled', async () => {
    const stalled = stalledFs();
    const promise = readSources(
      [
        src('demo:stalled', join(DEMO_ROOT, 'orders')),
        src('demo:insights', join(DEMO_ROOT, 'insights')),
      ],
      {
        fsFor: (s) => (s.sourceId === 'demo:stalled' ? stalled.fs : syncFs()),
        // The Git history lookup would read this repository's real .git with real I/O, which a
        // loaded CI runner may not finish before the fake clock reaches 10 s. A Git fs that finds
        // nothing keeps the healthy source's read on microtasks only (no history is asserted).
        gitFs: () => ({ ops: NO_GIT_OPS }),
      },
    );
    await vi.advanceTimersByTimeAsync(10_000);
    const outcome = await promise;
    expect(outcome.results.map((r) => r.status)).toEqual(['failed', 'ok']);
    const insights = outcome.results[1];
    expect(
      insights?.status === 'ok' &&
        insights.resultKind !== 'plugin-folder' &&
        insights.workspace.spaces[0]?.intents.length,
    ).toBe(3);
  });

  it('discards a late result and starts no new reads after the limit', async () => {
    const stalled = stalledFs();
    const promise = readSources([src('demo:stalled', join(DEMO_ROOT, 'orders'))], {
      fsFor: () => stalled.fs,
    });
    await vi.advanceTimersByTimeAsync(10_000);
    const outcome = await promise;
    const callsAtTimeout = stalled.callCount();
    stalled.release();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(stalled.callCount()).toBe(callsAtTimeout);
    expect(outcome.results).toHaveLength(1);
    expect(outcome.results[0]).toMatchObject({
      status: 'failed',
      failureReason: 'timeout',
      issues: [],
    });
  });
});

describe('read concurrency and scale (real clock)', () => {
  let tmp: string;
  beforeEach(() => {
    tmp = makeTmpDir();
  });
  afterEach(() => {
    removeDir(tmp);
  });

  it('never has more than 2 file operations in flight for one source', async () => {
    const real = syncFs();
    let active = 0;
    let maxActive = 0;
    const slow =
      <K extends keyof SafeFs>(key: K) =>
      async (path: string) => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        await new Promise((r) => setTimeout(r, 2));
        try {
          return await (real[key] as (p: string) => Promise<unknown>)(path);
        } finally {
          active -= 1;
        }
      };
    const counting = {
      readFile: slow('readFile'),
      readdir: slow('readdir'),
      stat: slow('stat'),
      lstat: slow('lstat'),
      realpath: slow('realpath'),
    } as SafeFs;
    const outcome = await readSources([src('demo:orders', join(DEMO_ROOT, 'orders'))], {
      fsFor: () => counting,
    });
    expect(outcome.results[0]?.status).toBe('ok');
    expect(maxActive).toBe(2);
  });

  it('reads 100 synthetic intents across 30 spaces within 2 seconds (NFR1.5, NFR1.6)', async () => {
    const sources: SourceInput[] = [];
    for (let w = 0; w < 10; w += 1) {
      const root = makeWorkspace(tmp, `ws-${w}`);
      for (let s = 0; s < 3; s += 1) {
        const count = w * 3 + s < 10 ? 4 : 3;
        addSpace(
          root,
          `space-${s}`,
          Array.from({ length: count }, (_, i) => ({
            slug: `intent-${i}`,
            dirName: `2610${w}${s}-intent-${i}`,
          })),
        );
      }
      sources.push(src(`demo:ws-${w}`, root));
    }
    const started = performance.now();
    const outcome = await readSources(sources);
    const elapsed = performance.now() - started;
    const intents = outcome.results.flatMap((r) =>
      r.status === 'ok' && r.resultKind !== 'plugin-folder'
        ? r.workspace.spaces.flatMap((s) => s.intents)
        : [],
    );
    expect(intents).toHaveLength(100);
    expect(elapsed).toBeLessThan(2_000);
  });
});
