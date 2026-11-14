// U31 re-read manager and the SourceResult table (BR311.1-BR311.8, AC7.1.1, AC7.1.3-AC7.1.5;
// reliability-design.md R1) with hand-driven read handles: a source that stops keeps its last
// good data as stale, a source failing from its first read shows only as failed, a recovered
// source loses its stale mark, every source failing keeps all their data, a mode change empties
// the table, a removed source leaves the snapshot, and GET /sources shows reading.
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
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

beforeAll(async () => {
  ({ orders, insights } = await demoResults());
});

/** Starts a read, lets it reach its handles, and finishes the given sources ok. */
async function readOnce(
  world: ReturnType<typeof managerWorld>,
  ok: Record<string, SourceReadResult>,
  trigger: 'startup' | 'button' = 'button',
): Promise<void> {
  world.manager.request(trigger);
  await turns();
  for (const [id, result] of Object.entries(ok)) world.latest(id).finish(result);
}

const projects = (world: ReturnType<typeof managerWorld>) =>
  new Set(world.manager.get().intents.map((i) => i.projectKey)).size;

describe('U31 manager and the SourceResult table (R1)', () => {
  it('keeps a stopped source as its last good data, stale (failed) and in failedSources', async () => {
    const world = managerWorld({ demo: DEMO });
    await readOnce(world, { 'demo:orders': orders, 'demo:insights': insights }, 'startup');
    await world.manager.idle();
    expect(projects(world)).toBe(2);
    expect(world.manager.get().staleSources).toEqual([]);
    const firstGood = world.manager.get().freshness?.find((f) => f.sourceId === 'demo:insights');
    await readOnce(world, { 'demo:orders': orders });
    world.time.advance(10_000); // insights had no progress since its start: stalled
    await world.manager.idle();
    const snapshot = world.manager.get();
    expect(projects(world)).toBe(2);
    expect(snapshot.failedSources).toEqual([{ sourceId: 'demo:insights', reason: 'timeout' }]);
    expect(snapshot.staleSources).toEqual([
      { sourceId: 'demo:insights', lastGoodAt: firstGood?.lastGoodAt, cause: 'failed' },
    ]);
    expect(snapshot.partial).toBe(true);
  });

  it('shows a source failing from its first read only as failed (no data, BR311.2)', async () => {
    const world = managerWorld({ demo: DEMO });
    world.manager.request('startup');
    await turns();
    world.latest('demo:orders').finish(orders);
    world.latest('demo:insights').finish({
      source: DEMO[1]!,
      status: 'failed',
      failureReason: 'folder-missing',
      issues: [],
      durationMs: 1,
    });
    await world.manager.idle();
    expect(projects(world)).toBe(1);
    expect(world.manager.get().failedSources).toEqual([
      { sourceId: 'demo:insights', reason: 'folder-missing' },
    ]);
    expect(world.manager.get().staleSources).toEqual([]);
  });

  it('drops the stale mark once the source is read to the end again (BR311.4)', async () => {
    const world = managerWorld({ demo: DEMO });
    await readOnce(world, { 'demo:orders': orders, 'demo:insights': insights }, 'startup');
    await world.manager.idle();
    await readOnce(world, { 'demo:orders': orders });
    world.time.advance(10_000);
    await world.manager.idle();
    expect(world.manager.get().staleSources).toHaveLength(1);
    await readOnce(world, { 'demo:orders': orders, 'demo:insights': insights });
    await world.manager.idle();
    expect(world.manager.get().staleSources).toEqual([]);
    expect(world.manager.get().failedSources).toEqual([]);
    expect(world.manager.status().state).toBe('idle');
  });

  it('keeps every source as stale data when all fail, with the read state failed (BR311.7)', async () => {
    const world = managerWorld({ demo: DEMO });
    await readOnce(world, { 'demo:orders': orders, 'demo:insights': insights }, 'startup');
    await world.manager.idle();
    world.manager.request('button');
    await turns();
    world.time.advance(10_000);
    await world.manager.idle();
    expect(projects(world)).toBe(2);
    expect(world.manager.get().staleSources?.map((s) => s.cause)).toEqual(['failed', 'failed']);
    expect(world.manager.status()).toMatchObject({
      state: 'failed',
      lastFailureAt: expect.any(String),
    });
  });

  it('empties the table on a mode change: no data of the other mode stays (BR311.6)', async () => {
    const reg = local(1, '/work/real');
    const world = managerWorld({ demo: DEMO, regs: [reg] });
    await readOnce(world, { 'demo:orders': orders, 'demo:insights': insights }, 'startup');
    await world.manager.idle();
    world.setMode('real');
    await turns();
    world.latest(reg.sourceId).finish({
      source: inputOf(reg),
      status: 'failed',
      failureReason: 'folder-missing',
      issues: [],
      durationMs: 1,
    });
    await world.manager.idle();
    expect(world.manager.get().dataMode).toBe('real');
    expect(world.manager.get().intents).toEqual([]);
    expect(world.manager.get().staleSources).toEqual([]);
  });

  it('removes a deleted source from the next snapshot and from GET /sources (BR311.3)', async () => {
    const a = local(1, '/work/a');
    const b = local(2, '/work/b');
    const world = managerWorld({ mode: 'real', regs: [a, b] });
    world.manager.request('startup');
    await turns();
    world.latest(a.sourceId).finish(resultFor(inputOf(a), orders));
    world.latest(b.sourceId).finish(resultFor(inputOf(b), insights));
    await world.manager.idle();
    expect(projects(world)).toBe(2);
    world.setRegs([a]);
    world.manager.sourceRemoved(b.sourceId);
    await turns();
    world.latest(a.sourceId).finish(resultFor(inputOf(a), orders));
    await world.manager.idle();
    expect(world.manager.get().sources.map((s) => s.sourceId)).toEqual([a.sourceId]);
    expect(world.manager.sourceState(b.sourceId).status).toBe('not-read-yet');
  });

  it('shows a source still read past the on-time point as reading in GET /sources', async () => {
    const a = local(1, '/work/a');
    const world = managerWorld({ mode: 'real', regs: [a] });
    world.manager.request('startup');
    await turns();
    world.time.advance(5_000);
    world.latest(a.sourceId).tick();
    world.time.advance(5_000);
    await world.manager.idle();
    expect(world.manager.sourceState(a.sourceId).status).toBe('reading');
    expect(world.manager.get().partial).toBe(true);
    expect(world.manager.get().sources).toEqual([]);
  });
});
