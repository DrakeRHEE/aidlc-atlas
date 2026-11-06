// U9 TraceIndex (BR92.1; performance-design.md section 4; reliability-design.md sections 2-3;
// NFR1.35, NFR1.39, NFR6.32, NFR6.33): one read for concurrent requests, the cache, the LRU by
// count and by lines, a list build that leaves the detail LRU alone, the AbortError retry and
// the 409, no cached result from an old snapshot, one slow intent isolated from the others of
// its source, and the per-intent summary reuse by signature.
import { utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { TraceIndex, type TraceIndexOptions } from '../../../src/server/u9-traceability/index.ts';
import { mutableStore } from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import { linked } from '../fixtures/intents.ts';
import { slowFs, type SlowFs } from '../fixtures/slow-fs.ts';
import { keyOf, readWorkspace, tempWorkspace, type TempWorkspace } from '../fixtures/u9-setup.ts';

let ws: TempWorkspace | null = null;
let index: TraceIndex | null = null;
afterEach(async () => {
  await index?.close();
  index = null;
  ws?.cleanup();
  ws = null;
});

async function setUp(
  count: number,
  options: Partial<TraceIndexOptions> = {},
  fs: SlowFs = slowFs(),
) {
  ws = tempWorkspace(
    Array.from({ length: count }, (_, i) => linked(`2611${String(i).padStart(2, '0')}-i`)),
  );
  const snapshot = await readWorkspace(ws.root, 'snap-1');
  const store = mutableStore(snapshot);
  index = new TraceIndex({
    store,
    directory: { listIntents: async () => [...store.get().intents] },
    fsFor: () => fs,
    ...options,
  });
  const keys = snapshot.intents.map((i) => i.intentKey).sort();
  return { store, index, fs, keys, snapshot, root: ws.root };
}

const restamp = (s: Snapshot, id: string): Snapshot => Object.freeze({ ...s, snapshotId: id });

describe('U9 TraceIndex', () => {
  it('reads an intent once for concurrent requests of it', async () => {
    const { index, keys } = await setUp(1, {}, slowFs(5));
    const answers = await Promise.all([
      index.view(keys[0]!),
      index.view(keys[0]!),
      index.view(keys[0]!),
    ]);
    expect(index.counts.detailReads).toBe(1);
    expect(answers[1].chain).toBe(answers[0].chain);
  });

  it('answers a second request from the cache without reading', async () => {
    const { index, keys, fs } = await setUp(1);
    await index.view(keys[0]!);
    const calls = fs.calls.length;
    await index.view(keys[0]!);
    expect(index.counts.detailReads).toBe(1);
    expect(fs.calls.length).toBe(calls);
  });

  it('keeps at most 20 chains and the line budget, dropping the least recently used first', async () => {
    const { index, keys, store } = await setUp(22);
    for (const key of keys.slice(0, 21)) await index.view(key);
    expect(index.cachedChains).toBe(20);
    await index.view(keys[0]!); // dropped first: read again
    expect(index.counts.detailReads).toBe(22);
    // By lines: a chain here has 8 coverage lines + 2 matrix rows = 10; a budget of 25 keeps two.
    const lines = new TraceIndex({
      store,
      directory: { listIntents: async () => [] },
      fsFor: () => slowFs(),
      detailCacheLines: 25,
    });
    for (const key of keys.slice(0, 3)) await lines.view(key);
    expect([lines.cachedChains, lines.cachedLines]).toEqual([2, 20]);
    await lines.view(keys[2]!); // the newest stays
    await lines.view(keys[0]!); // the oldest was dropped
    expect(lines.counts.detailReads).toBe(4);
    await lines.close();
  });

  it('builds the list summary without pushing chains out of the detail LRU (review R-04)', async () => {
    const { index, keys } = await setUp(4);
    await index.view(keys[0]!);
    await index.view(keys[1]!);
    const rows = (await index.list()).rows;
    expect(rows).toHaveLength(4);
    expect(index.cachedChains).toBe(2);
    expect(index.counts.detailReads).toBe(2);
    // The two cached chains gave their summaries; only the other two were read for the list.
    expect(index.counts.listReads).toBe(2);
  });

  it('retries after a snapshot change (AbortError caught) and answers 409 after five changes', async () => {
    const fs = slowFs(15);
    const { index, store, keys, snapshot } = await setUp(1, {}, fs);
    const pending = index.view(keys[0]!);
    await new Promise((r) => setTimeout(r, 20));
    store.set(restamp(snapshot, 'snap-2'));
    const answer = await pending;
    expect(answer.snapshot.snapshotId).toBe('snap-2');
    // A store that moves on at every look never settles: 409 READ_IN_PROGRESS.
    let n = 0;
    const moving = new TraceIndex({
      store: { get: () => restamp(snapshot, `moving-${(n += 1)}`) },
      directory: { listIntents: async () => [] },
      fsFor: () => slowFs(),
    });
    const err = await moving.view(keys[0]!).catch((e: unknown) => e);
    expect((err as { statusCode?: number }).statusCode).toBe(409);
    await moving.close();
  });

  it('never caches a result read for an older snapshot', async () => {
    const fs = slowFs(15);
    const { index, store, keys, snapshot } = await setUp(1, {}, fs);
    const pending = index.view(keys[0]!);
    await new Promise((r) => setTimeout(r, 20));
    store.set(restamp(snapshot, 'snap-2'));
    // A second request sees the new id first: the snap-1 read is aborted under the first one.
    const [first, second] = await Promise.all([pending, index.view(keys[0]!)]);
    expect([first.snapshot.snapshotId, second.snapshot.snapshotId]).toEqual(['snap-2', 'snap-2']);
    expect(second.chain).toBe(first.chain);
    // The aborted snap-1 read was neither counted nor cached; snap-2's is the only entry.
    expect(index.counts.detailReads).toBe(1);
    expect(index.cachedChains).toBe(1);
    const again = await index.view(keys[0]!);
    expect(again.snapshot.snapshotId).toBe('snap-2');
    expect(index.counts.detailReads).toBe(1);
  });

  it('limits one slow intent to read issues while the other intents of its source read normally', async () => {
    const fs = slowFs(60, (p) => p.includes('261100-i'));
    const { index, keys } = await setUp(2, { intentTimeoutMs: 100 }, fs);
    const [slowKey, quickKey] = keys;
    const [slow, quick] = await Promise.all([index.view(slowKey!), index.view(quickKey!)]);
    expect(slow.chain.readIssues.length).toBeGreaterThan(0);
    expect(slow.chain.readIssues.every((i) => i.reason === 'unreadable-file')).toBe(true);
    expect(quick.chain.readIssueCount).toBe(0);
    expect(quick.chain.gauges.subFr.numerator).toBe(2);
  });

  it('reuses an intent summary while its signature stays and reads it again when a file changes', async () => {
    const { index, store, keys, snapshot, root } = await setUp(3);
    await index.list();
    expect(index.counts.listReads).toBe(3);
    store.set(restamp(snapshot, 'snap-2'));
    await index.list();
    expect([index.counts.listReads, index.counts.reused]).toEqual([3, 3]);
    const dir = keys[2]!.split('/').at(-1)!;
    const file = join(
      root,
      'aidlc/spaces/default/intents',
      dir,
      'inception/user-stories/traceability.json',
    );
    writeFileSync(file, '{"coverage": []}');
    utimesSync(file, new Date(), new Date(Date.now() + 5_000));
    store.set(restamp(snapshot, 'snap-3'));
    const rows = (await index.list()).rows;
    expect([index.counts.listReads, index.counts.reused]).toEqual([4, 5]);
    expect(rows.find((r) => r.intentKey === keys[2])?.subFr?.numerator).toBe(0);
    expect(keyOf(snapshot, dir)).toBe(keys[2]);
  });

  it('does not keep a failed root lookup of a source: the next request tries again', async () => {
    const fs = slowFs();
    let failures = 1;
    const realpath = fs.realpath.bind(fs);
    fs.realpath = async (path) => {
      if (failures > 0 && !path.includes('/aidlc/')) {
        failures -= 1;
        throw Object.assign(new Error('EIO: root'), { code: 'EIO' });
      }
      return realpath(path);
    };
    const { index, keys } = await setUp(1, {}, fs);
    const first = await index.view(keys[0]!).catch((e: unknown) => e);
    expect((first as Error).message).toContain('EIO');
    const second = await index.view(keys[0]!);
    expect(second.chain.hasTrace).toBe(true);
    expect(index.counts.detailReads).toBe(1);
  });
});
