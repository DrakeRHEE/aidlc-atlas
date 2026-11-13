// U32 judgement rules (AC1.4.5, AC1.5.1, AC1.1.3; BR322.1, BR323.1-BR323.3, BR324.1, BR329.1;
// reliability-design.md R5; security-design.md S6 in part): the overlap cases (a)(b)(c), the
// reference instant cutting later times to zero, byte-identical results, the id shape and the
// uniqueness invariant, the sort order, no person target and the evidence fields. Made-up input.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ANOMALY_KINDS } from '../../../src/shared/contracts/index.ts';
import {
  AnomalyIdCollisionError,
  anomalyIdOf,
  compareAnomalies,
  detectAnomalies,
} from '../../../src/server/u11-briefing/anomalies/detect.ts';
import {
  AS_OF_MS,
  before,
  DAY,
  finding,
  finishedRun,
  HOUR,
  input,
  intent,
  run,
  space,
} from '../fixtures/facts.ts';

const thirtyHourWait = { start: before(3 * DAY), end: before(3 * DAY - 30 * HOUR) };

/** An input that gives every kind at least once (and a backlog row). */
function busyInput() {
  return input(
    [
      intent('01-a', {
        runs: [
          run({ stage: 's1', startedAt: before(8 * DAY) }),
          finishedRun(80 * HOUR, { stage: 's2' }),
        ],
        changeRequests: [{ stage: 's3', unit: 'u1', count: 3 }],
        unnamedApprovals: 2,
        findings: [finding()],
        brokenTraceLinks: 12,
        costCents: 1_000,
      }),
      intent('02-b', {
        runs: [run({ stage: 's1', awaitingApproval: true, awaitingSince: before(80 * HOUR) })],
        costCents: 100,
      }),
      intent('03-c', { costCents: 100 }),
    ],
    [space({ decisionRows: [{ rowKey: 'src:p#t', title: '행', location: 'p#3' }] })],
  );
}

describe('U32 judgement rules', () => {
  it('(a) an open revising run with a 30-hour closed wait and 4 days in stage is stage-dwell only', () => {
    const list = detectAnomalies(
      input([
        intent('01-a', {
          runs: [run({ startedAt: before(4 * DAY), closedWaits: [thirtyHourWait] })],
        }),
      ]),
    );
    expect(list.map((a) => a.kind)).toEqual(['stage-dwell']);
  });

  it('(b) an approval gate after a 30-hour closed wait is decision-pending only', () => {
    const list = detectAnomalies(
      input([
        intent('01-a', {
          runs: [
            run({
              startedAt: before(4 * DAY),
              awaitingApproval: true,
              awaitingSince: before(HOUR),
              closedWaits: [thirtyHourWait],
            }),
          ],
        }),
      ]),
    );
    expect(list.map((a) => a.kind)).toEqual(['decision-pending']);
  });

  it('(c) a finished run with a 30-hour closed wait is one human-wait', () => {
    const list = detectAnomalies(input([intent('01-a', { runs: [finishedRun(30 * HOUR)] })]));
    expect(list.map((a) => a.kind)).toEqual(['human-wait']);
  });

  it('cuts times after the reference instant to zero, while counts still include them', () => {
    const later = new Date(AS_OF_MS + 9 * DAY).toISOString();
    const list = detectAnomalies(
      input([
        intent('01-a', {
          runs: [run({ startedAt: later })],
          changeRequests: [{ stage: 'x', unit: null, count: 2 }],
        }),
      ]),
    );
    expect(list.map((a) => a.kind)).toEqual(['repeated-change-request']);
  });

  it('gives byte-identical results for the same input, in any input order (AC1.5.1)', () => {
    const first = JSON.stringify(detectAnomalies(busyInput()));
    const again = JSON.stringify(detectAnomalies(busyInput()));
    const reversed = busyInput();
    const flipped = JSON.stringify(
      detectAnomalies({ ...reversed, intents: [...reversed.intents].reverse() }),
    );
    expect(again).toBe(first);
    expect(flipped).toBe(first);
    expect(new Set(detectAnomalies(busyInput()).map((a) => a.kind))).toEqual(
      new Set(ANOMALY_KINDS),
    );
  });

  it('builds the id from kind, target kind, target key and origin key only (BR323.2)', () => {
    const target = { kind: 'intent', key: 'k', label: 'ignored' } as const;
    const expected = createHash('sha256')
      .update('trace-break|intent|k|')
      .digest('hex')
      .slice(0, 16);
    expect(anomalyIdOf('trace-break', target, '')).toBe(expected);
    expect(anomalyIdOf('trace-break', { ...target, label: 'other' }, '')).toBe(expected);
    for (const a of detectAnomalies(busyInput())) expect(a.anomalyId).toMatch(/^[0-9a-f]{16}$/);
  });

  it('throws AnomalyIdCollisionError naming the kind only when two facts give one id (R5)', () => {
    const twin = intent('01-a', { unnamedApprovals: 1, label: '라벨-비밀' });
    const thrown = (() => {
      try {
        detectAnomalies(input([twin, twin]));
      } catch (err) {
        return err as Error;
      }
      return null;
    })();
    expect(thrown).toBeInstanceOf(AnomalyIdCollisionError);
    expect(thrown!.message).toBe('two anomalies of kind unnamed-approval share one id');
    expect(thrown!.message).not.toContain(twin.intentKey);
  });

  it('sorts by severity, kind, target key and id (BR323.3)', () => {
    const list = detectAnomalies(busyInput());
    const sorted = [...list].sort(compareAnomalies);
    expect(list).toEqual(sorted);
    const ranks = list.map((a) => ['high', 'medium', 'low'].indexOf(a.severity));
    expect([...ranks].sort((x, y) => x - y)).toEqual(ranks);
    expect(list[0]!.severity).toBe('high');
  });

  it('builds no person target and carries numbers only in the evidence (S6, AC1.1.3)', () => {
    for (const a of detectAnomalies(busyInput())) {
      expect(['space', 'intent', 'stage']).toContain(a.target.kind);
      expect(a.evidence.length).toBeGreaterThan(0);
      for (const e of a.evidence) {
        expect(typeof e.value).toBe('number');
        expect(['hours', 'days', 'cents', 'count', 'pct', 'ratio', 'multiplier']).toContain(e.unit);
      }
      expect(a.stale).toBe(false);
      expect(a.detailPath.startsWith('/')).toBe(true);
    }
  });

  it('keys a stage target intent#stage@unit and names its intent (BR329.1)', () => {
    const list = detectAnomalies(
      input([
        intent('01-a', { changeRequests: [{ stage: 'code-generation', unit: 'u2-x', count: 2 }] }),
      ]),
    );
    expect(list[0]!.target).toEqual({
      kind: 'stage',
      key: 'github.com/demo-u32/p/default/261001-a#code-generation@u2-x',
      label: '01-a / code-generation (u2-x)',
      intentKey: 'github.com/demo-u32/p/default/261001-a',
    });
    // Rounding is for the output only: 2.999 days is printed 3 but judged below 3 days.
    const below = detectAnomalies(
      input([intent('01-b', { runs: [run({ startedAt: before(2.999 * DAY) })] })]),
    );
    expect(below).toEqual([]);
  });
});
