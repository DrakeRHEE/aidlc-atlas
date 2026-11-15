// U33 change of the U32 AnomalyService (BR331.4; performance-design.md section 2; NFR5.331): the
// optional `{ asOf }` judges at the briefing's asOfHour; two held lists of one snapshot let the
// dashboard (readAt) and the briefing (the hour) take turns without building again; sample mode
// keeps one list; the same instant written two ways is one list; a new snapshot keeps no older
// list; without the option the answer is the U32 one. Made-up values (U32 fixtures).
import { describe, expect, it } from 'vitest';
import { asOfKeyOf, MEMO_SLOTS } from '../../../src/server/u11-briefing/anomalies/service.ts';
import {
  alphaSnapshot,
  anomalySetup,
  OPEN,
  restamp,
  run,
} from '../../u32-anomalies/fixtures/anomaly-doors.ts';

const realSnapshot = () =>
  Object.freeze({ ...alphaSnapshot({ dataMode: 'real' }), readAt: '2026-11-04T10:20:00.000Z' });
const openRun = run({
  stageRunId: `${OPEN}#r`,
  intentKey: OPEN,
  stage: 'user-stories',
  startedAt: '2026-10-31T09:30:00.000Z',
});

describe('U33 anomaly service asOf (BR331.4)', () => {
  it('holds two lists of one snapshot: readAt and the hour alternate with two builds only', async () => {
    const { service } = anomalySetup({ snapshot: realSnapshot(), runs: [openRun] });
    for (let round = 0; round < 3; round += 1) {
      await service.anomalies({ kind: 'org' });
      await service.anomalies({ kind: 'org' }, { asOf: '2026-11-04T10:00:00.000Z' });
    }
    expect(service.builds).toBe(2);
    expect(service.memoCount).toBe(MEMO_SLOTS);
    await service.anomalies({ kind: 'org' }, { asOf: '2026-11-04T09:00:00.000Z' });
    expect(service.builds).toBe(3);
    expect(service.memoCount).toBe(MEMO_SLOTS);
  });

  it('judges at the given instant (a dwell under 3 days at 10:00 can pass it later)', async () => {
    const { service } = anomalySetup({ snapshot: realSnapshot(), runs: [openRun] });
    const early = await service.anomalies(
      { kind: 'intent', key: OPEN },
      { asOf: '2026-11-03T09:00:00.000Z' },
    );
    const late = await service.anomalies(
      { kind: 'intent', key: OPEN },
      { asOf: '2026-11-04T10:00:00.000Z' },
    );
    expect(early.data.items.some((a) => a.kind === 'stage-dwell')).toBe(false);
    expect(late.data.items.some((a) => a.kind === 'stage-dwell')).toBe(true);
  });

  it('keeps one list in sample mode, the same instant written two ways being one key', async () => {
    const { service } = anomalySetup({
      snapshot: alphaSnapshot({ dataMode: 'demo' }),
      runs: [openRun],
    });
    await service.anomalies({ kind: 'org' });
    await service.anomalies({ kind: 'org' }, { asOf: '2026-11-04T00:00:00.000Z' });
    await service.anomalies({ kind: 'org' }, { asOf: '2026-11-04T00:00:00Z' });
    expect(service.builds).toBe(1);
    expect(service.memoCount).toBe(1);
    expect(asOfKeyOf('2026-11-04T00:00:00Z')).toBe(asOfKeyOf('2026-11-04T00:00:00.000Z'));
    expect(asOfKeyOf('not a time')).toBe('not a time');
  });

  it('drops the lists of an older snapshot when a new one is kept', async () => {
    const setup = anomalySetup({ snapshot: realSnapshot() });
    await setup.service.anomalies({ kind: 'org' });
    await setup.service.anomalies({ kind: 'org' }, { asOf: '2026-11-04T10:00:00.000Z' });
    setup.store.set(restamp(setup.store.get(), 'snap-next'));
    await setup.service.anomalies({ kind: 'org' });
    expect(setup.service.memoCount).toBe(1);
    expect(setup.service.memoSnapshotId).toBe('snap-next');
  });

  it('answers exactly the U32 answer without the option', async () => {
    const a = anomalySetup({ snapshot: realSnapshot(), runs: [openRun] });
    const b = anomalySetup({ snapshot: realSnapshot(), runs: [openRun] });
    const plain = await a.service.anomalies({ kind: 'org' });
    const atReadAt = await b.service.anomalies(
      { kind: 'org' },
      { asOf: '2026-11-04T10:20:00.000Z' },
    );
    expect(JSON.stringify(plain.data)).toBe(JSON.stringify(atReadAt.data));
    expect(a.log.lines().filter((l) => l.event === 'anomalies-asof-fallback')).toHaveLength(0);
  });
});
