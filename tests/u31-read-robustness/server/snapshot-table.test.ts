// U31 snapshot from the SourceResult table (BR311.1, BR311.2, BR311.5, BR311.7, BR317.1) over the
// demo records: a failed source keeps its last good data marked stale and shows failed; a source
// read this time comes before a stale one of the same project; every source failed still gives
// their last good data; a source still reading without data is left out; and the shared metaOf
// carries staleSources only when there are some.
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  isWorkspaceResult,
  readSources,
  type SourceInput,
  type SourceReadResult,
} from '../../../src/server/record-reader/index.ts';
import { metaOf } from '../../../src/server/snapshot/index.ts';
import { snapshotFromTable, type TableEntry } from '../../../src/server/snapshot/load.ts';
import { DEMO_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const T_OLD = '2026-11-13T09:00:00.000Z';
const T_NEW = '2026-11-14T09:00:00.000Z';
const times = { readStartedAt: T_NEW, readFinishedAt: T_NEW };
const demo = (name: string): SourceInput => ({
  sourceId: `demo:${name}`,
  kind: 'demo-fixture',
  location: join(DEMO_ROOT, name),
});
let orders: SourceReadResult;
let insights: SourceReadResult;

beforeAll(async () => {
  const outcome = await readSources([demo('orders'), demo('insights')], {
    claudeHome: join(DEMO_ROOT, 'no-claude'),
  });
  orders = outcome.results[0]!;
  insights = outcome.results[1]!;
});

const entry = (result: SourceReadResult, extra: Partial<TableEntry>): TableEntry => ({
  source: result.source,
  read: 'ok',
  result,
  lastGoodAt: T_NEW,
  ...extra,
});

describe('U31 snapshotFromTable (BR311)', () => {
  it('keeps a failed source with its last good data, stale and shown as failed (BR311.1)', () => {
    const { snapshot } = snapshotFromTable(
      [
        entry(orders, {}),
        entry(insights, { read: 'failed', failureReason: 'timeout', lastGoodAt: T_OLD }),
      ],
      { ...times, snapshotId: 's1' },
    );
    expect(snapshot.workspaceCount).toBe(2);
    expect(new Set(snapshot.intents.map((i) => i.projectKey)).size).toBe(2);
    expect(snapshot.failedSources).toEqual([{ sourceId: 'demo:insights', reason: 'timeout' }]);
    expect(snapshot.sources.find((s) => s.sourceId === 'demo:insights')).toMatchObject({
      status: 'failed',
      failureReason: 'timeout',
    });
    expect(snapshot.staleSources).toEqual([
      { sourceId: 'demo:insights', lastGoodAt: T_OLD, cause: 'failed' },
    ]);
    expect(snapshot.partial).toBe(true);
  });

  it('puts a source read this time before a stale one of the same project (BR311.5)', () => {
    const sameProject = (id: string, registeredAt: string): SourceReadResult => {
      if (!isWorkspaceResult(orders)) throw new Error('expected a workspace');
      const source: SourceInput = { ...orders.source, sourceId: id, kind: 'local', registeredAt };
      return { ...orders, source, workspace: { ...orders.workspace, sourceId: id } };
    };
    // The stale source was registered first, so the role rule alone would make it primary.
    const stale = sameProject('local-0000000000d1', '2026-01-01T00:00:00Z');
    const fresh = sameProject('local-0000000000d2', '2026-02-01T00:00:00Z');
    const { snapshot, roles } = snapshotFromTable(
      [
        entry(stale, { read: 'failed', failureReason: 'timeout', lastGoodAt: T_OLD }),
        entry(fresh, {}),
      ],
      { ...times, dataMode: 'real' },
    );
    expect(roles.get('local-0000000000d2')).toBe('primary');
    expect(roles.get('local-0000000000d1')).toBe('standby');
    expect(snapshot.workspaces.map((w) => w.sourceId)).toEqual(['local-0000000000d2']);
    const both = snapshotFromTable(
      [entry(stale, { read: 'failed', lastGoodAt: T_OLD }), entry(fresh, { read: 'failed' })],
      { ...times, dataMode: 'real' },
    );
    expect(both.roles.get('local-0000000000d1')).toBe('primary');
  });

  it('keeps every source as stale data when all failed (BR311.7), and leaves out reading without data', () => {
    const all = snapshotFromTable(
      [
        entry(orders, { read: 'failed', failureReason: 'read-error', lastGoodAt: T_OLD }),
        entry(insights, { read: 'failed', failureReason: 'timeout', lastGoodAt: T_OLD }),
      ],
      times,
    ).snapshot;
    expect(all.workspaceCount).toBe(2);
    expect(all.staleSources?.map((s) => s.cause)).toEqual(['failed', 'failed']);
    const reading = snapshotFromTable(
      [
        entry(orders, {}),
        { source: insights.source, read: 'reading', result: null, lastGoodAt: null },
      ],
      times,
    ).snapshot;
    expect(reading.sources.map((s) => s.sourceId)).toEqual(['demo:orders']);
    expect(reading.failedSources).toEqual([]);
    expect(reading.partial).toBe(true);
    const cached = snapshotFromTable(
      [entry(orders, { read: 'cached', lastGoodAt: T_OLD })],
      times,
    ).snapshot;
    expect(cached.staleSources).toEqual([
      { sourceId: 'demo:orders', lastGoodAt: T_OLD, cause: 'cached' },
    ]);
  });

  it('lists the sources still reading without data (review Minor 5)', () => {
    const first = snapshotFromTable(
      [
        { source: orders.source, read: 'reading', result: null, lastGoodAt: null },
        { source: insights.source, read: 'reading', result: null, lastGoodAt: null },
      ],
      times,
    ).snapshot;
    expect(first.sources).toEqual([]);
    expect(first.readingWithoutData).toEqual(['demo:orders', 'demo:insights']);
    // A reading source that shows its last good data has a row, so it is not listed.
    const half = snapshotFromTable(
      [
        entry(orders, { read: 'reading', lastGoodAt: T_OLD }),
        { source: insights.source, read: 'reading', result: null, lastGoodAt: null },
      ],
      times,
    ).snapshot;
    expect(half.readingWithoutData).toEqual(['demo:insights']);
    const done = snapshotFromTable([entry(orders, {}), entry(insights, {})], times).snapshot;
    expect(done.readingWithoutData).toEqual([]);
  });

  it('gives meta.staleSources only when a source is stale (BR317.1)', () => {
    const fresh = snapshotFromTable([entry(orders, {})], { ...times, snapshotId: 's2' }).snapshot;
    const meta = metaOf(fresh);
    expect(meta).toEqual({
      dataMode: 'demo',
      snapshotId: 's2',
      readAt: T_NEW,
      partial: false,
      failedSources: [],
    });
    const stale = snapshotFromTable(
      [entry(orders, { read: 'reading', lastGoodAt: T_OLD })],
      times,
    ).snapshot;
    expect(metaOf(stale)).toMatchObject({
      partial: true,
      failedSources: [],
      staleSources: [{ sourceId: 'demo:orders', lastGoodAt: T_OLD, cause: 'reading' }],
    });
  });
});
