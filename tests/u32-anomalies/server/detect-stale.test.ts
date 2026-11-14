// U31 additions to the U32 judgement (BR316.1, BR316.2, AC7.1.2), in the owner unit's tests so the
// U32-scoped run keeps detect.ts at its path target: a stale intent is judged as of its source's
// last good read (never later than the list's instant), every anomaly of a stale intent or space
// is stale with that instant, a fresh one stays as before (same ids), and the service takes the
// instant from the snapshot's freshness rows. Made-up input.
import { describe, expect, it } from 'vitest';
import { detectAnomalies } from '../../../src/server/u11-briefing/anomalies/detect.ts';
import { alphaSnapshot, anomalySetup, OPEN, run } from '../fixtures/anomaly-doors.ts';
import { before, DAY, input, intent, run as runFacts, space } from '../fixtures/facts.ts';

describe('U31 stale judgement (BR316)', () => {
  it('measures a stale intent up to its last good read: no dwell grows from a failed read', () => {
    const facts = (staleAsOf?: string) =>
      input([
        intent('01-a', {
          runs: [runFacts({ startedAt: before(8 * DAY) })],
          ...(staleAsOf ? { staleAsOf } : {}),
        }),
      ]);
    const fresh = detectAnomalies(facts());
    expect(fresh.map((a) => [a.kind, a.severity, a.stale])).toEqual([
      ['stage-dwell', 'high', false],
    ]);
    const stale = detectAnomalies(facts(before(6 * DAY)));
    expect(stale).toEqual([]);
    const fourDaysLater = detectAnomalies(facts(before(4 * DAY)));
    expect(fourDaysLater.map((a) => [a.severity, a.evidence[0]?.value])).toEqual([['medium', 4]]);
  });

  it('never moves the instant later than the list instant (min of the two)', () => {
    const later = detectAnomalies(
      input([
        intent('01-a', {
          runs: [runFacts({ startedAt: before(8 * DAY) })],
          staleAsOf: before(-DAY),
        }),
      ]),
    );
    expect(later.map((a) => a.evidence[0]?.value)).toEqual([8]);
    expect(later[0]).toMatchObject({ stale: true, staleAsOf: before(-DAY) });
  });

  it('marks every anomaly of a stale intent or space stale with the instant; others stay', () => {
    const at = before(2 * DAY);
    const list = detectAnomalies(
      input(
        [
          intent('01-a', { unnamedApprovals: 1, costCents: 1_000, staleAsOf: at }),
          intent('02-b', { unnamedApprovals: 1, costCents: 100 }),
          intent('03-c', { costCents: 100 }),
        ],
        [space({ decisionRows: [{ rowKey: 'k', title: 't', location: 'p#1' }], staleAsOf: at })],
      ),
    );
    const of = (kind: string, label: string) =>
      list.find((a) => a.kind === kind && a.target.label === label);
    expect(of('unnamed-approval', '01-a')).toMatchObject({ stale: true, staleAsOf: at });
    expect(of('cost-spike', '01-a')).toMatchObject({ stale: true, staleAsOf: at });
    expect(of('decision-pending', 't')).toMatchObject({ stale: true, staleAsOf: at });
    expect(of('unnamed-approval', '02-b')?.stale).toBe(false);
    expect(of('unnamed-approval', '02-b')).not.toHaveProperty('staleAsOf');
  });

  it('keeps the ids and the order of a fresh judgement for the same input', () => {
    const base = [intent('01-a', { unnamedApprovals: 1 }), intent('02-b', { unnamedApprovals: 2 })];
    const fresh = detectAnomalies(input(base));
    const stale = detectAnomalies(input(base.map((i) => ({ ...i, staleAsOf: before(DAY) }))));
    expect(stale.map((a) => a.anomalyId)).toEqual(fresh.map((a) => a.anomalyId));
  });

  it('takes the instant from the snapshot freshness through the source of the project', async () => {
    const lastGoodAt = '2026-10-25T00:00:00.000Z';
    const base = alphaSnapshot();
    const snapshot = {
      ...base,
      freshness: [{ sourceId: 'local:alpha', stale: true, lastGoodAt, cause: 'failed' as const }],
    };
    const { service } = anomalySetup({
      snapshot,
      runs: [
        run({
          stageRunId: `${OPEN}#r`,
          intentKey: OPEN,
          stage: 'user-stories',
          startedAt: '2026-10-20T00:00:00.000Z',
        }),
      ],
    });
    const answer = await service.anomalies({ kind: 'org' });
    const dwell = answer.data.items.find((a) => a.kind === 'stage-dwell');
    expect(dwell).toMatchObject({ stale: true, staleAsOf: lastGoodAt });
    expect(dwell?.evidence[0]?.value).toBe(5);
    expect(answer.data.items.every((a) => a.stale && a.staleAsOf === lastGoodAt)).toBe(true);
  });
});
