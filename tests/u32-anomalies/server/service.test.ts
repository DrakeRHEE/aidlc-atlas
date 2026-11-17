// U32 AnomalyService (NFR1.326, NFR1.327, AC1.1.5, BR322.1, BR323.1; performance-design.md
// sections 1-2, scalability-design.md section 3, reliability-design.md sections 3-4): the held
// list and its key (mappingVersion included), two concurrent requests with identical bodies, a
// snapshot change during the computation keeping no older list, the real / sample reference
// instant and its fallback, in-flight intents only, and the doors as the only material.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  alphaSnapshot,
  anomalySetup,
  DONE,
  event,
  OPEN,
  restamp,
  run,
} from '../fixtures/anomaly-doors.ts';

/** An open run of OPEN started `days` days before 2026-11-04 (and a done intent's dwell). */
const openRun = (startedAt: string, intentKey = OPEN) =>
  run({ stageRunId: `${intentKey}#r`, intentKey, stage: 'user-stories', startedAt });

describe('U32 AnomalyService', () => {
  it('computes once per list key; a new mappingVersion computes again (NFR1.326)', async () => {
    let version = 1;
    const { service } = anomalySetup({ mappingVersion: () => version });
    await service.anomalies({ kind: 'org' });
    await service.anomalies({ kind: 'intent', key: OPEN });
    expect(service.builds).toBe(1);
    version = 2;
    await service.anomalies({ kind: 'org' });
    expect(service.builds).toBe(2);
    service.clearMemo();
    await service.anomalies({ kind: 'org' });
    expect(service.builds).toBe(3);
  });

  it('gives two concurrent requests byte-identical bodies (NFR1.327)', async () => {
    const { service } = anomalySetup({
      runs: [openRun('2026-10-20T00:00:00.000Z')],
      events: [
        event({
          eventId: 'a1',
          occurredAt: '2026-10-21T00:00:00.000Z',
          intentKey: OPEN,
          kind: 'approved',
          letter: 'A',
          personId: null,
          personBasis: 'unresolved',
        }),
      ],
    });
    const [one, two] = await Promise.all([
      service.anomalies({ kind: 'org' }),
      service.anomalies({ kind: 'org' }),
    ]);
    expect(JSON.stringify(one.data)).toBe(JSON.stringify(two.data));
    expect(one.data.items.map((a) => a.kind).sort()).toEqual([
      'decision-pending',
      'stage-dwell',
      'unnamed-approval',
    ]);
  });

  it('keeps no older snapshot list when the snapshot changes during the computation', async () => {
    const holder: { set?: (s: ReturnType<typeof alphaSnapshot>) => void } = {};
    let moved = false;
    const setup = anomalySetup({
      afterAwait: (door) => {
        if (door === 'trace' && !moved) {
          moved = true;
          holder.set?.(restamp(alphaSnapshot(), 'snap-next'));
        }
      },
    });
    holder.set = setup.store.set;
    const answer = await setup.service.anomalies({ kind: 'org' });
    // The first attempt saw the change and started over on the new snapshot.
    expect(answer.snapshot.snapshotId).toBe('snap-next');
    expect(setup.service.memoSnapshotId).toBe('snap-next');
    expect(setup.service.builds).toBe(1);
  });

  it('uses readAt in real mode, the sample instant in sample mode, readAt when it is missing', async () => {
    const started = '2026-10-30T00:00:00.000Z';
    // readAt of the builder snapshot is 2026-11-01T00:00:01Z: 2.0 days after the start.
    const real = anomalySetup({ runs: [openRun(started)] });
    expect((await real.service.anomalies({ kind: 'org' })).data.items.map((a) => a.kind)).toEqual([
      'decision-pending',
    ]);
    const sample = anomalySetup({
      snapshot: alphaSnapshot({ dataMode: 'demo' }),
      runs: [openRun(started)],
    });
    const kinds = (await sample.service.anomalies({ kind: 'org' })).data.items.map((a) => a.kind);
    // 2026-11-04 is five days after the start: the open run now dwells.
    expect(kinds).toContain('stage-dwell');
    expect(sample.log.lines().filter((l) => l.event === 'anomalies-asof-fallback')).toEqual([]);
    const fallback = anomalySetup({
      snapshot: alphaSnapshot({ dataMode: 'demo' }),
      runs: [openRun(started)],
      sampleAsOf: null,
    });
    const fellBack = (await fallback.service.anomalies({ kind: 'org' })).data.items.map(
      (a) => a.kind,
    );
    expect(fellBack).not.toContain('stage-dwell');
  });

  it('judges in-flight intents only: a complete intent adds nothing (BR322.1)', async () => {
    const { service } = anomalySetup({
      runs: [openRun('2026-10-01T00:00:00.000Z', DONE)],
      events: [
        event({
          eventId: 'r1',
          occurredAt: '2026-10-02T00:00:00.000Z',
          intentKey: DONE,
          letter: 'R',
          kind: 'changes-requested',
          subkind: 'gate',
        }),
        event({
          eventId: 'r2',
          occurredAt: '2026-10-03T00:00:00.000Z',
          intentKey: DONE,
          letter: 'R',
          kind: 'changes-requested',
          subkind: 'gate',
        }),
      ],
      costs: [{ intentKey: DONE, cents: 900, hasUnpriced: false }],
      traceRows: [{ intentKey: DONE, hasTrace: true, brokenCount: 5, traceState: 'traced' }],
    });
    const answer = await service.anomalies({ kind: 'intent', key: DONE });
    expect(answer.data.items).toEqual([]);
    expect(answer.data.readState).toBe('complete');
  });

  it('U31 first real read: no source yet only because reading -> partial, not unreadable', async () => {
    // The snapshot of the first real-mode read before any source gave data (snapshotFromTable
    // leaves a reading source without data out of sources and lists it in readingWithoutData).
    const empty = { ...alphaSnapshot({ intents: [] }), sources: [], workspaces: [] };
    const reading = anomalySetup({
      snapshot: { ...empty, partial: true, readingWithoutData: ['local:alpha'] },
    });
    const first = await reading.service.anomalies({ kind: 'org' });
    expect(first.data.readState).toBe('partial');
    expect(first.data.items).toEqual([]);
    const none = anomalySetup({ snapshot: { ...empty, readingWithoutData: [] } });
    expect((await none.service.anomalies({ kind: 'org' })).data.readState).toBe('unreadable');
  });

  it('reads its material through the doors and the snapshot only (AC1.1.5)', () => {
    const source = readFileSync(
      new URL('../../../src/server/u11-briefing/anomalies/service.ts', import.meta.url),
      'utf8',
    );
    const imports = [...source.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
    expect(imports.sort()).toEqual([
      '../../../shared/contracts/index.ts',
      '../../http/errors.ts',
      '../../snapshot/index.ts',
      '../../u4-decisions-time/index.ts',
      './detect.ts',
      './scope.ts',
      // U43 (LC-1): the pure team status in the same folder (no new door, expected value only).
      './space-status.ts',
    ]);
  });
});
