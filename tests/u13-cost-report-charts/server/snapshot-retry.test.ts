// U13 one consistent read (reliability-design.md section 1, NFR6.41): a snapshot change between
// the id and the comparison starts trend / activity over, five mismatches give ReportRetryError
// (409 READ_IN_PROGRESS), and an answer of an older snapshot never enters the cache.
import { describe, expect, it } from 'vitest';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { ReportRetryError } from '../../../src/server/u8-reports-analytics/index.ts';
import {
  alphaSnapshot,
  auditAt,
  intentRecord,
  NOW,
} from '../../u8-reports-analytics/fixtures/u8-setup.ts';
import { chartSetup, type ChartSetup } from '../fixtures/chart-doors.ts';

const world = (snapshotId: string): Snapshot =>
  alphaSnapshot(
    [
      intentRecord({
        slug: 'one',
        dirName: '261001-one',
        auditEntries: [auditAt('2026-10-27T09:00:00Z', 1)],
      }),
    ],
    { snapshotId },
  );
const PERIOD = { from: '2026-10-26', to: '2026-11-01' };

describe('U13 trend and activity snapshot match', () => {
  it('starts over when the snapshot changes in the middle of a request', async () => {
    let next: string | null = 's-2';
    const setup: ChartSetup = chartSetup(world('s-1'), NOW, {
      afterAwait: (door) => {
        if (door === 'decisions' && next !== null) {
          setup.store.set(world(next));
          next = null;
        }
      },
    });
    const trend = await setup.metrics.trend(PERIOD);
    expect(trend.snapshot.snapshotId).toBe('s-2');
    expect(setup.calls.decisions).toBe(2);
    next = 's-3';
    const heat = await setup.metrics.activity(PERIOD, true);
    expect(heat.snapshot.snapshotId).toBe('s-3');
    expect(setup.calls.decisions).toBe(4);
  });

  it('gives up after five mismatches with ReportRetryError (409)', async () => {
    const setup = chartSetup(world('s-1'), NOW, { snapshotIdOf: () => 'another' });
    const trend = await setup.metrics.trend(PERIOD).catch((e: unknown) => e);
    expect(trend).toBeInstanceOf(ReportRetryError);
    expect((trend as ReportRetryError).statusCode).toBe(409);
    expect(setup.calls.decisions).toBe(5);
    await expect(setup.metrics.activity(PERIOD, true)).rejects.toBeInstanceOf(ReportRetryError);
    expect(setup.metrics.chartBuilds).toBe(0);
  });

  it('never caches an answer of an older snapshot', async () => {
    let swaps = 0;
    const setup: ChartSetup = chartSetup(world('s-1'), NOW, {
      afterAwait: (door) => {
        if (door === 'directory' && swaps < 1) {
          swaps += 1;
          setup.store.set(world('s-2'));
        }
      },
    });
    const first = await setup.metrics.trend(PERIOD);
    // The s-1 attempt was dropped before any computation; only the s-2 answer is held.
    expect(first.snapshot.snapshotId).toBe('s-2');
    expect(setup.metrics.chartBuilds).toBe(1);
    expect(setup.metrics.chartCacheSize('trend')).toBe(1);
    expect((await setup.metrics.trend(PERIOD)).cached).toBe(true);
    setup.store.set(world('s-1'));
    expect((await setup.metrics.trend(PERIOD)).cached).toBe(false);
  });
});
