// U31 on-time point and continuations (BR312.2-BR312.4, BR312.6, BR312.7, AC7.2.1, AC7.2.2,
// NFR1.312; reliability-design.md R2, R3) with hand-driven read handles and clock: at 10 s the
// fast source's new data is in and the slow one goes on (reading, its progress shown), [다시
// 읽기] is busy only before that point, a source stalled at the very same instant fails, the
// continuation's data comes in when it ends, later reads skip it, and a cleared cache, a mode
// change or a removal (even with the same id added again) drops a late result. An error inside a
// continuation fails that source with one log line and no unhandled rejection.
import { join } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { SourceInput, SourceReadResult } from '../../../src/server/record-reader/index.ts';
import { DEMO_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import {
  demoResults,
  inputOf,
  local,
  managerWorld,
  resultFor,
  turns,
} from './helpers/manager-world.ts';

let orders: SourceReadResult;
let insights: SourceReadResult;
const demo = (name: string): SourceInput => ({
  sourceId: `demo:${name}`,
  kind: 'demo-fixture',
  location: join(DEMO_ROOT, name),
});
const DEMO = [demo('orders'), demo('insights')];
let rejections = 0;
const countRejection = (): void => {
  rejections += 1;
};

beforeAll(async () => {
  ({ orders, insights } = await demoResults());
});
beforeEach(() => {
  rejections = 0;
  process.on('unhandledRejection', countRejection);
});
afterEach(() => {
  process.off('unhandledRejection', countRejection);
});

/** A read where orders ends at 3 s and insights keeps moving past the 10 s on-time point. */
async function slowInsights(world: ReturnType<typeof managerWorld>, trigger = 'startup' as const) {
  world.manager.request(trigger);
  await turns();
  world.time.advance(3_000);
  world.latest('demo:orders').finish(orders);
  await turns();
  world.time.advance(6_000);
  world.latest('demo:insights').tick();
  world.time.advance(1_000);
  await world.manager.idle();
}

describe('U31 on-time point (BR312.2, BR312.4)', () => {
  it('swaps in the fast source at 10 s and reads the slow one on, busy only until then', async () => {
    const world = managerWorld({ demo: DEMO });
    world.manager.request('startup');
    await turns();
    expect(world.manager.request('button')).toBe('busy');
    world.latest('demo:insights').setProgress({
      filesSeen: 4,
      filesDone: 1,
      bytesSeen: 400,
      bytesDone: 100,
    });
    const zero = { filesSeen: 0, filesDone: 0, bytesSeen: 0, bytesDone: 0 };
    expect(world.manager.status().progress).toEqual([
      { sourceId: 'demo:orders', phase: 'on-time', ...zero },
      {
        sourceId: 'demo:insights',
        phase: 'on-time',
        filesSeen: 4,
        filesDone: 1,
        bytesSeen: 400,
        bytesDone: 100,
      },
    ]);
    world.time.advance(3_000);
    world.latest('demo:orders').finish(orders);
    await turns();
    world.time.advance(6_000);
    world.latest('demo:insights').tick();
    world.time.advance(1_000);
    await world.manager.idle();
    expect(world.manager.isReading()).toBe(false);
    expect(new Set(world.manager.get().intents.map((i) => i.projectKey)).size).toBe(1);
    expect(world.manager.status()).toMatchObject({
      state: 'idle',
      progress: [{ sourceId: 'demo:insights', phase: 'continuing', bytesDone: 100 }],
    });
    expect(world.manager.get().partial).toBe(true);
    expect(world.manager.request('button')).toBe('started');
  });

  it('fails a source whose stall time is the on-time point itself (stall first, same tick)', async () => {
    const world = managerWorld({ demo: DEMO });
    world.manager.request('startup');
    await turns();
    world.latest('demo:orders').finish(orders);
    world.time.advance(10_000);
    await world.manager.idle();
    expect(world.manager.get().failedSources).toEqual([
      { sourceId: 'demo:insights', reason: 'timeout' },
    ]);
    expect(world.manager.status().progress).toBeUndefined();
    expect(world.log.lines().some((l) => l.event === 'source-stalled')).toBe(true);
  });

  it('puts the continuation in when it ends, as a new snapshot without the stale mark', async () => {
    const world = managerWorld({ demo: DEMO });
    await slowInsights(world);
    const before = world.manager.get().snapshotId;
    world.starts[0]!.handles.find((h) => h.source.sourceId === 'demo:insights')!.finish(insights);
    await world.manager.settled();
    expect(world.manager.get().snapshotId).not.toBe(before);
    expect(new Set(world.manager.get().intents.map((i) => i.projectKey)).size).toBe(2);
    expect(world.manager.get().partial).toBe(false);
    expect(world.manager.status().progress).toBeUndefined();
    expect(world.log.lines().filter((l) => l.event === 'reread-continuation-done')).toEqual([
      expect.objectContaining({ sourceId: 'demo:insights', result: 'ok' }),
    ]);
  });

  it('skips the source still being read in the next read (BR312.4)', async () => {
    const world = managerWorld({ demo: DEMO });
    await slowInsights(world);
    world.manager.request('button');
    await turns();
    expect(world.starts.at(-1)?.ids).toEqual(['demo:orders']);
    world.latest('demo:orders').finish(orders);
    await world.manager.idle();
    expect(world.manager.status().progress?.map((p) => p.sourceId)).toEqual(['demo:insights']);
  });
});

describe('U31 continuation life (BR312.7, R3)', () => {
  it('drops a continuation that ends after the cache was cleared', async () => {
    const world = managerWorld({ demo: DEMO });
    await slowInsights(world);
    const slow = world.starts[0]!.handles.find((h) => h.source.sourceId === 'demo:insights')!;
    expect(await world.manager.clearCache()).toBe('started');
    expect(slow.aborted()).toBe(true);
    slow.finish(insights);
    await turns();
    world.manager.close();
    expect(
      world.log
        .lines()
        .some((l) => l.event === 'reread-continuation-dropped' && l.why === 'generation'),
    ).toBe(true);
    expect(world.log.lines().some((l) => l.event === 'reread-continuation-done')).toBe(false);
  });

  it('drops a continuation after a mode change; its late data never shows', async () => {
    const world = managerWorld({ demo: DEMO });
    await slowInsights(world);
    const slow = world.starts[0]!.handles.find((h) => h.source.sourceId === 'demo:insights')!;
    world.setMode('real');
    await turns();
    await world.manager.idle();
    slow.finish(insights);
    await turns();
    expect(world.manager.get().dataMode).toBe('real');
    expect(world.manager.get().intents).toEqual([]);
    expect(slow.aborted()).toBe(true);
  });

  it('drops the late result of a removed source, even when the same id is added again', async () => {
    const a = local(1, '/work/a');
    const b = local(2, '/work/b');
    const world = managerWorld({ mode: 'real', regs: [a, b] });
    world.manager.request('startup');
    await turns();
    world.latest(a.sourceId).finish(resultFor(inputOf(a), orders));
    world.time.advance(9_000);
    world.latest(b.sourceId).tick();
    world.time.advance(1_000);
    await world.manager.idle();
    const slow = world.starts[0]!.handles.find((h) => h.source.sourceId === b.sourceId)!;
    world.setRegs([a]);
    world.manager.sourceRemoved(b.sourceId);
    await turns();
    world.latest(a.sourceId).finish(resultFor(inputOf(a), orders));
    await world.manager.idle();
    world.setRegs([a, b]);
    slow.finish(resultFor(inputOf(b), insights));
    await turns();
    expect(world.manager.get().sources.map((s) => s.sourceId)).toEqual([a.sourceId]);
    expect(
      world.log
        .lines()
        .some((l) => l.event === 'reread-continuation-dropped' && l.why === 'removed'),
    ).toBe(true);
  });

  it('fails the source on an error inside a continuation: one log line, no unhandled rejection', async () => {
    const world = managerWorld({ demo: DEMO });
    await slowInsights(world);
    const slow = world.starts[0]!.handles.find((h) => h.source.sourceId === 'demo:insights')!;
    slow.explode(new Error('SAMPLE-RECORD-TEXT-7f3a broke'));
    await world.manager.settled();
    await turns();
    expect(world.manager.get().failedSources).toEqual([
      { sourceId: 'demo:insights', reason: 'read-error' },
    ]);
    const errors = world.log.lines().filter((l) => l.event === 'reread-error');
    expect(errors).toEqual([expect.objectContaining({ name: 'Error', code: null, kind: 'error' })]);
    expect(world.log.text()).not.toContain('SAMPLE-RECORD-TEXT-7f3a');
    expect(rejections).toBe(0);
  });
});

describe('U31 read loop and cache clear (review Minors 2 and 4)', () => {
  it('fails the read when removePendingClones throws: state failed, no unhandled rejection', async () => {
    const world = managerWorld({ demo: DEMO });
    // The step after the sources' reads (clones of removed sources) breaks.
    (world.manager as unknown as { removePendingClones: () => Promise<void> }).removePendingClones =
      async () => {
        throw Object.assign(new Error('SAMPLE-RECORD-TEXT-7f3a /secret/path'), { code: 'EIO' });
      };
    world.manager.request('startup');
    await turns();
    world.latest('demo:orders').finish(orders);
    world.latest('demo:insights').finish(insights);
    await world.manager.idle();
    await turns();
    expect(rejections).toBe(0);
    const status = world.manager.status();
    expect(status.state).toBe('failed');
    expect(status.lastFailureAt).not.toBeNull();
    const errors = world.log.lines().filter((l) => l.event === 'reread-error');
    expect(errors).toEqual([
      expect.objectContaining({ name: 'Error', code: 'EIO', kind: 'error' }),
    ]);
    expect(world.log.text()).not.toContain('SAMPLE-RECORD-TEXT-7f3a');
    expect(world.log.text()).not.toContain('/secret/path');
    // The next request reads again.
    expect(world.manager.request('button')).toBe('started');
    world.manager.close();
  });

  it('treats a clear in progress as a running read and reads queued work after it', async () => {
    let release: () => void = () => undefined;
    const held = new Promise<number>((resolve) => {
      release = () => resolve(0);
    });
    const world = managerWorld({
      mode: 'real',
      regs: [local(1, '/tmp')],
      extra: {
        readCache: {
          prepare: async () => undefined,
          enabled: () => true,
          fileNameOf: (id: string) => id,
          load: async () => ({ kind: 'none' as const }),
          write: async () => 'written' as const,
          remove: async () => undefined,
          clear: () => held,
          sweep: async () => ({ temp: 0, orphan: 0 }),
          realPathOf: async () => null,
        },
      },
    });
    const clearing = world.manager.clearCache();
    await turns();
    // During the clear: a second clear and the button are busy, auto is skipped, the rest queue.
    expect(await world.manager.clearCache()).toBe('busy');
    expect(world.manager.request('button')).toBe('busy');
    expect(world.manager.request('auto')).toBe('skipped');
    expect(world.manager.request('sources-change')).toBe('queued');
    expect(world.starts).toHaveLength(0);
    release();
    expect(await clearing).toBe('started');
    await turns();
    // The clear's own read, then the queued one.
    expect(world.starts).toHaveLength(1);
    const reg = local(1, '/tmp');
    world.latest(reg.sourceId).finish(resultFor(inputOf(reg), orders));
    await turns();
    expect(world.starts).toHaveLength(2);
    world.latest(reg.sourceId).finish(resultFor(inputOf(reg), orders));
    await world.manager.idle();
    expect(world.manager.get().intents.length).toBeGreaterThan(0);
    world.manager.close();
  });
});
