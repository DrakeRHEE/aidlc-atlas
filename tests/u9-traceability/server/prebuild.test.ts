// U9 idle list build (ADR-004 supplement; performance-design.md section 5; infrastructure-
// specification "연결"; cicd-pipeline.md section 2): the list summary is built after the idle
// time without a request, a snapshot change during the build aborts it and the next build
// reuses the finished intents, a request that comes first waits for the build under way, the
// injected watch and idle times hold, and after close() no timer and no read is left - also on
// main.ts's listen failure path.
import { createServer, type Server } from 'node:net';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { startServer } from '../../../src/server/main.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { freePort, memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDir, removeDir } from '../../u1-walking-skeleton/server/helpers/workspace.ts';
import { linked } from '../fixtures/intents.ts';
import { slowFs, until, type SlowFs } from '../fixtures/slow-fs.ts';
import {
  call,
  readWorkspace,
  tempWorkspace,
  u9App,
  type TempWorkspace,
  type U9App,
  type U9AppOptions,
} from '../fixtures/u9-setup.ts';

let ws: TempWorkspace | null = null;
let server: U9App | null = null;
const cleanups: Array<() => void> = [];
afterEach(async () => {
  await server?.cleanup();
  server = null;
  ws?.cleanup();
  ws = null;
  for (const c of cleanups.splice(0)) c();
});

async function setUp(count: number, fs: SlowFs, options: U9AppOptions = {}) {
  ws = tempWorkspace(
    Array.from({ length: count }, (_, i) => linked(`2612${String(i).padStart(2, '0')}-p`)),
  );
  const snapshot = await readWorkspace(ws.root, 'snap-1');
  server = await u9App(snapshot, { fsFor: () => fs, watchMs: 10, idleMs: 50, ...options });
  return { ...server, snapshot };
}

const restamp = (s: Snapshot, id: string): Snapshot => Object.freeze({ ...s, snapshotId: id });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('U9 idle list build', () => {
  it('builds the list summary after the idle time without any request', async () => {
    const { u9, app } = await setUp(3, slowFs());
    u9.start();
    await until(() => u9.index.counts.listBuilds === 1);
    expect(u9.index.counts.listReads).toBe(3);
    const res = await call(app, '/api/v1/trace/intents');
    expect(res.status).toBe(200);
    expect(u9.index.counts.listBuilds).toBe(1);
  });

  it('aborts a build when the snapshot changes and lets the next build reuse finished intents', async () => {
    const fs = slowFs(8);
    const { u9, store, snapshot } = await setUp(6, fs);
    u9.start();
    await until(() => u9.index.counts.listReads >= 2);
    store.set(restamp(snapshot, 'snap-2'));
    await until(() => u9.index.counts.listBuilds === 1, 10_000);
    // Every intent read once: the second build reused what the aborted one finished.
    expect(u9.index.counts.listReads).toBe(6);
    expect(u9.index.counts.reused).toBeGreaterThan(0);
  });

  it('lets a request that comes first wait for the build under way (one build)', async () => {
    const { u9, app } = await setUp(4, slowFs(5), { idleMs: 60_000 });
    const building = u9.index.prebuild();
    const res = await call(app, '/api/v1/trace/intents');
    await building;
    expect(res.status).toBe(200);
    expect((res.body.data as unknown[]).length).toBe(4);
    expect(u9.index.counts.listBuilds).toBe(1);
  });

  it('waits the injected idle time after the last snapshot change before building', async () => {
    const { u9, store, snapshot } = await setUp(2, slowFs(), { idleMs: 300 });
    u9.start();
    await sleep(150);
    store.set(restamp(snapshot, 'snap-2')); // restarts the idle wait
    await sleep(200);
    expect(u9.index.counts.listBuilds).toBe(0);
    await until(() => u9.index.counts.listBuilds === 1, 3_000);
  });

  it('leaves no timer and no read after close(), also on the listen failure path', async () => {
    const fs = slowFs(10);
    const { u9 } = await setUp(5, fs, { idleMs: 20 });
    u9.start();
    await until(() => u9.index.counts.listReads >= 1);
    await u9.close();
    const calls = fs.calls.length;
    await sleep(120);
    expect(fs.calls.length).toBe(calls);
    expect(u9.index.counts.listBuilds).toBe(0);
    // main.ts: the port is taken, start-up fails, nothing of U9 has started or keeps running.
    const port = await freePort();
    const blocker: Server = createServer();
    await new Promise<void>((resolve) => blocker.listen(port, '127.0.0.1', resolve));
    cleanups.push(() => blocker.close());
    const dataParent = makeTmpDir();
    cleanups.push(() => removeDir(dataParent));
    const counting = slowFs();
    const result = await startServer({
      env: {
        ATLAS_DEMO_SELF: 'off',
        ATLAS_PORT: String(port),
        ATLAS_DATA_DIR: join(dataParent, 'app-data'),
      },
      logger: memoryLogger('error').logger,
      readOptions: { fsFor: () => counting },
    });
    expect(result).toEqual({ ok: false, exitCode: 1 });
    await sleep(80);
    expect(counting.count('traceability.json')).toBe(0);
  });
});
