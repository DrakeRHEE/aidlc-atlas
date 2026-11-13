// U32 server logs (observability-design.md O1-O3, O5; security-design.md S7, SC-5): the first
// request logs one anomalies-computed line of numbers and the read state, a held list logs
// nothing; five changing snapshots log anomalies-retry-exhausted with attempts 5; a missing
// sample instant logs anomalies-asof-fallback once per computation (never in real mode); and no
// log argument carries a backlog row title, an intent label or a key.
import { describe, expect, it } from 'vitest';
import {
  alphaSnapshot,
  anomalySetup,
  event,
  OPEN,
  PROJECT,
  restamp,
  ROW_TITLE,
  run,
  SPACE_KEY,
} from '../fixtures/anomaly-doors.ts';

const FIXED = new Set([
  'anomalies-computed',
  'anomalies-retry-exhausted',
  'anomalies-asof-fallback',
  'complete',
  'partial',
  'unreadable',
]);

/** Every string value of the u32 lines (pino's own fields left out). */
function stringsOf(lines: Array<Record<string, unknown>>): string[] {
  const own = lines.filter(
    (l) => typeof l.event === 'string' && String(l.event).startsWith('anomalies-'),
  );
  return own.flatMap((l) =>
    Object.entries(l)
      .filter(([name]) => !['level', 'time', 'pid', 'hostname'].includes(name))
      .flatMap(([, value]) => (typeof value === 'string' ? [value] : [])),
  );
}

describe('U32 logs (O1-O3, S7)', () => {
  it('logs one computed line of numbers on the first request and none on a held list (O1)', async () => {
    const { service, log } = anomalySetup({
      runs: [run({ stageRunId: 'r', intentKey: OPEN, startedAt: '2026-10-01T00:00:00.000Z' })],
    });
    await service.anomalies({ kind: 'org' });
    await service.anomalies({ kind: 'space', key: SPACE_KEY });
    const computed = log.lines().filter((l) => l.event === 'anomalies-computed');
    expect(computed).toHaveLength(1);
    const line = computed[0]!;
    expect(line).toMatchObject({ intents: 1, items: 2, high: 1, readState: 'complete' });
    expect(typeof line.ms).toBe('number');
    expect(line.level).toBe(20);
  });

  it('logs retry-exhausted with five attempts (O2)', async () => {
    let n = 0;
    const { service, log } = anomalySetup({ snapshotIdOf: () => `other-${(n += 1)}` });
    await expect(service.anomalies({ kind: 'org' })).rejects.toMatchObject({ statusCode: 409 });
    expect(log.lines().filter((l) => l.event === 'anomalies-retry-exhausted')).toEqual([
      expect.objectContaining({ attempts: 5, level: 40 }),
    ]);
  });

  it('logs asof-fallback once per computation in sample mode only (O3)', async () => {
    const sample = anomalySetup({
      snapshot: alphaSnapshot({ dataMode: 'demo' }),
      sampleAsOf: null,
    });
    await sample.service.anomalies({ kind: 'org' });
    await sample.service.anomalies({ kind: 'org' });
    sample.store.set(restamp(alphaSnapshot({ dataMode: 'demo' }), 'snap-2'));
    await sample.service.anomalies({ kind: 'org' });
    expect(sample.log.lines().filter((l) => l.event === 'anomalies-asof-fallback')).toHaveLength(2);
    const real = anomalySetup({ sampleAsOf: null });
    await real.service.anomalies({ kind: 'org' });
    expect(real.log.lines().filter((l) => l.event === 'anomalies-asof-fallback')).toEqual([]);
  });

  it('never logs a row title, an intent label or a key (S7, O5)', async () => {
    const { service, log } = anomalySetup({
      runs: [run({ stageRunId: 'r', intentKey: OPEN, startedAt: '2026-10-01T00:00:00.000Z' })],
      events: [
        event({
          eventId: 'a1',
          occurredAt: '2026-10-02T00:00:00.000Z',
          intentKey: OPEN,
          kind: 'approved',
          letter: 'A',
          personId: null,
          personBasis: 'unresolved',
        }),
      ],
    });
    await service.anomalies({ kind: 'org' });
    await service.anomalies({ kind: 'intent', key: OPEN });
    await expect(service.anomalies({ kind: 'space', key: `${SPACE_KEY}-nope` })).rejects.toThrow();
    for (const value of stringsOf(log.lines())) expect(FIXED.has(value), value).toBe(true);
    const text = log.text();
    for (const sample of [ROW_TITLE, OPEN, SPACE_KEY, PROJECT, 'open', 'Kim Minji']) {
      expect(text).not.toContain(sample);
    }
  });
});
