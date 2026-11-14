// U31 status table (BR311.1, BR311.2, BR311.8; functional-spec.md 4.0) as a pure function: the six
// cases of the table each give their GET /sources status, failedSources row, stale cause and
// partial; staleSourcesOf keeps the stale rows only and staleAsOfBySource their instants.
import { describe, expect, it } from 'vitest';
import {
  freshnessTableOf,
  staleAsOfBySource,
  staleSourcesOf,
  type FreshnessInput,
} from '../../../src/server/snapshot/index.ts';

const T1 = '2026-11-13T09:00:00.000Z';
const T2 = '2026-11-14T09:00:00.000Z';
const input = (sourceId: string, extra: Partial<FreshnessInput>): FreshnessInput => ({
  sourceId,
  read: 'ok',
  lastGoodAt: T2,
  ...extra,
});

describe('U31 status table (BR311.8)', () => {
  it('a source read to the end is ok and fresh, with no failure and no partial', () => {
    const table = freshnessTableOf([input('local-000000000001', {})]);
    expect(table.statuses.get('local-000000000001')).toBe('ok');
    expect(table.failedSources).toEqual([]);
    expect(table.partial).toBe(false);
    expect(table.staleSources).toEqual([]);
    expect(table.freshness).toEqual([
      { sourceId: 'local-000000000001', stale: false, lastGoodAt: T2, cause: 'fresh' },
    ]);
  });

  it('a failed source with last good data is failed, in failedSources and stale (failed)', () => {
    const table = freshnessTableOf([
      input('local-000000000002', { read: 'failed', failureReason: 'timeout', lastGoodAt: T1 }),
    ]);
    expect(table.statuses.get('local-000000000002')).toBe('failed');
    expect(table.failedSources).toEqual([{ sourceId: 'local-000000000002', reason: 'timeout' }]);
    expect(table.staleSources).toEqual([
      { sourceId: 'local-000000000002', lastGoodAt: T1, cause: 'failed' },
    ]);
    expect(table.partial).toBe(true);
  });

  it('a failed source without data is failed with no freshness row (read-error by default)', () => {
    const table = freshnessTableOf([
      input('local-000000000003', { read: 'failed', lastGoodAt: null }),
    ]);
    expect(table.failedSources).toEqual([{ sourceId: 'local-000000000003', reason: 'read-error' }]);
    expect(table.freshness).toEqual([]);
    expect(table.partial).toBe(true);
  });

  it('a source still reading keeps its data as stale (reading) and is not in failedSources', () => {
    const table = freshnessTableOf([
      input('local-000000000004', { read: 'reading', lastGoodAt: T1 }),
    ]);
    expect(table.statuses.get('local-000000000004')).toBe('reading');
    expect(table.failedSources).toEqual([]);
    expect(table.staleSources).toEqual([
      { sourceId: 'local-000000000004', lastGoodAt: T1, cause: 'reading' },
    ]);
    expect(table.partial).toBe(true);
  });

  it('a source still reading without data is only reading - and still makes partial true', () => {
    const table = freshnessTableOf([
      input('local-000000000001', {}),
      input('local-000000000005', { read: 'reading', lastGoodAt: null }),
    ]);
    expect(table.statuses.get('local-000000000005')).toBe('reading');
    expect(table.freshness.map((f) => f.sourceId)).toEqual(['local-000000000001']);
    expect(table.partial).toBe(true);
  });

  it('a source shown from the read cache is reading with the cause cached', () => {
    const table = freshnessTableOf([
      input('local-000000000006', { read: 'cached', lastGoodAt: T1 }),
    ]);
    expect(table.statuses.get('local-000000000006')).toBe('reading');
    expect(table.staleSources).toEqual([
      { sourceId: 'local-000000000006', lastGoodAt: T1, cause: 'cached' },
    ]);
  });

  it('keeps the input order, takes only stale rows into the meta list and gives their instants', () => {
    const table = freshnessTableOf([
      input('local-00000000000a', { read: 'cached', lastGoodAt: T1 }),
      input('local-00000000000b', {}),
      input('local-00000000000c', {
        read: 'failed',
        failureReason: 'folder-missing',
        lastGoodAt: T1,
      }),
    ]);
    expect(table.freshness.map((f) => f.cause)).toEqual(['cached', 'fresh', 'failed']);
    expect(staleSourcesOf(table.freshness).map((s) => s.sourceId)).toEqual([
      'local-00000000000a',
      'local-00000000000c',
    ]);
    expect([...staleAsOfBySource(table.freshness)]).toEqual([
      ['local-00000000000a', T1],
      ['local-00000000000c', T1],
    ]);
  });

  it('gives an empty table for no sources (partial false)', () => {
    const table = freshnessTableOf([]);
    expect(table).toMatchObject({
      failedSources: [],
      partial: false,
      staleSources: [],
      freshness: [],
    });
    expect(table.statuses.size).toBe(0);
  });
});
