// U32 the eight kinds (AC1.1.1, AC1.1.2; BR321.1-BR321.9, Q2 A thresholds): for every kind a
// matching input, the input just below the threshold and the boundary value itself (>=).
// Decision-pending gates have no "just below" (an open gate always shows, BR321.8): an open run
// that is not waiting for approval is not decision-pending instead. Inputs are made up.
import { describe, expect, it } from 'vitest';
import {
  detectAnomalies,
  type IntentFacts,
} from '../../../src/server/u11-briefing/anomalies/detect.ts';
import {
  before,
  DAY,
  finding,
  finishedRun,
  HOUR,
  input,
  intent,
  run,
  space,
  SPACE,
} from '../fixtures/facts.ts';

const detect = (...intents: IntentFacts[]) => detectAnomalies(input(intents));
const kinds = (list: ReturnType<typeof detect>) => list.map((a) => `${a.kind}:${a.severity}`);

describe('stage-dwell (BR321.1)', () => {
  it('finds an open run four days in its stage, with its dwell evidence and timeline link', () => {
    const [a] = detect(intent('01-a', { runs: [run({ startedAt: before(4 * DAY) })] }));
    expect(kinds([a!])).toEqual(['stage-dwell:medium']);
    expect(a!.evidence).toEqual([{ name: 'dwellDays', value: 4, unit: 'days', threshold: 3 }]);
    expect(a!.detailPath).toBe(
      `/intents/${encodeURIComponent(`${SPACE}/261001-a`)}?tab=timeline&stage=requirements-analysis`,
    );
  });
  it('finds nothing at 2.99 days', () => {
    expect(detect(intent('01-a', { runs: [run({ startedAt: before(2.99 * DAY) })] }))).toEqual([]);
  });
  it('includes exactly three days (medium) and seven days (high)', () => {
    expect(kinds(detect(intent('01-a', { runs: [run({ startedAt: before(3 * DAY) })] })))).toEqual([
      'stage-dwell:medium',
    ]);
    expect(kinds(detect(intent('01-a', { runs: [run({ startedAt: before(7 * DAY) })] })))).toEqual([
      'stage-dwell:high',
    ]);
  });
});

describe('human-wait (BR321.2)', () => {
  it('finds a finished run whose longest closed wait is 30 hours, with the long-wait count', () => {
    const [a] = detect(intent('01-a', { runs: [finishedRun(30 * HOUR)] }));
    expect(kinds([a!])).toEqual(['human-wait:low']);
    expect(a!.evidence).toEqual([
      { name: 'waitHours', value: 30, unit: 'hours', threshold: 24 },
      { name: 'longWaits', value: 1, unit: 'count' },
    ]);
  });
  it('finds nothing at 23.99 hours', () => {
    expect(detect(intent('01-a', { runs: [finishedRun(23.99 * HOUR)] }))).toEqual([]);
  });
  it('includes exactly 24 hours (low) and 72 hours (medium); re-entries give one line', () => {
    expect(kinds(detect(intent('01-a', { runs: [finishedRun(24 * HOUR)] })))).toEqual([
      'human-wait:low',
    ]);
    const twice = detect(
      intent('01-a', { runs: [finishedRun(72 * HOUR), finishedRun(30 * HOUR)] }),
    );
    expect(kinds(twice)).toEqual(['human-wait:medium']);
    expect(twice[0]!.evidence[1]).toEqual({ name: 'longWaits', value: 2, unit: 'count' });
  });
});

describe('repeated-change-request (BR321.3)', () => {
  const cr = (count: number) =>
    detect(intent('01-a', { changeRequests: [{ stage: 'user-stories', unit: null, count }] }));
  it('finds two change requests in one stage, linked to the decisions tab', () => {
    const [a] = cr(2);
    expect(kinds([a!])).toEqual(['repeated-change-request:medium']);
    expect(a!.target.key).toBe(`${SPACE}/261001-a#user-stories`);
    expect(a!.detailPath).toContain('?tab=decisions&stage=user-stories');
  });
  it('finds nothing for one change request', () => {
    expect(cr(1)).toEqual([]);
  });
  it('makes three or more high', () => {
    expect(kinds(cr(3))).toEqual(['repeated-change-request:high']);
  });
});

describe('cost-spike (BR321.4)', () => {
  const costs = (...cents: Array<number | null>) =>
    detect(...cents.map((c, i) => intent(`0${i}-c${i}`, { costCents: c })));
  it('finds an intent at 2x the space median, with its three evidence numbers', () => {
    const list = costs(100, 100, 200);
    expect(kinds(list)).toEqual(['cost-spike:medium']);
    expect(list[0]!.evidence).toEqual([
      { name: 'costCents', value: 200, unit: 'cents' },
      { name: 'spaceMedianCents', value: 100, unit: 'cents' },
      { name: 'ratio', value: 2, unit: 'multiplier', threshold: 2 },
    ]);
    expect(list[0]!.target.kind).toBe('intent');
  });
  it('finds nothing at 1.99x (integer comparison), and makes 4x high', () => {
    expect(costs(100, 100, 199)).toEqual([]);
    expect(kinds(costs(100, 100, 400))).toEqual(['cost-spike:high']);
  });
  it('leaves out unknown costs and unpriced use, needs three costed intents and a non-zero median', () => {
    // A null cost and an unpriced one are not zero: only two costed intents remain.
    const unpriced = intent('09-u', { costCents: 9, costHasUnpriced: true });
    expect(
      detect(...[100, 400, null].map((c, i) => intent(`0${i}-c`, { costCents: c })), unpriced),
    ).toEqual([]);
    // Most intents at 0 cents: the median is 0 and nothing is judged.
    expect(costs(0, 0, 500)).toEqual([]);
    // An even count takes the floor of the middle two: median of 100, 101, 202, 404 is 151.
    const even = costs(100, 101, 202, 404);
    expect(even.map((a) => a.evidence[1]!.value)).toEqual([151]);
  });
});

describe('trace-break (BR321.5)', () => {
  const trace = (broken: number | null) => detect(intent('01-a', { brokenTraceLinks: broken }));
  it('finds one broken link (low), linked to the trace tab', () => {
    const [a] = trace(1);
    expect(kinds([a!])).toEqual(['trace-break:low']);
    expect(a!.detailPath.endsWith('?tab=trace')).toBe(true);
  });
  it('finds nothing at zero links and nothing without trace records (none, not-yet)', () => {
    expect(trace(0)).toEqual([]);
    expect(trace(null)).toEqual([]);
  });
  it('makes ten or more medium', () => {
    expect(kinds(trace(10))).toEqual(['trace-break:medium']);
    expect(kinds(trace(9))).toEqual(['trace-break:low']);
  });
});

describe('unnamed-approval (BR321.6)', () => {
  it('finds one line per intent with unnamed human approvals, counts only', () => {
    const [a] = detect(intent('01-a', { unnamedApprovals: 3 }));
    expect(kinds([a!])).toEqual(['unnamed-approval:medium']);
    expect(a!.evidence).toEqual([
      { name: 'unnamedApprovals', value: 3, unit: 'count', threshold: 1 },
    ]);
  });
  it('finds nothing at zero', () => {
    expect(detect(intent('01-a', { unnamedApprovals: 0 }))).toEqual([]);
  });
  it('includes exactly one', () => {
    expect(kinds(detect(intent('01-a', { unnamedApprovals: 1 })))).toEqual([
      'unnamed-approval:medium',
    ]);
  });
});

describe('open-finding (BR321.7)', () => {
  const found = (...findings: ReturnType<typeof finding>[]) => detect(intent('01-a', { findings }));
  it('finds a fix-requested finding; the severity follows the most severe one', () => {
    expect(kinds(found(finding()))).toEqual(['open-finding:medium']);
    expect(kinds(found(finding({ severity: 'Critical' })))).toEqual(['open-finding:high']);
    expect(kinds(found(finding({ severity: 'Minor' })))).toEqual(['open-finding:low']);
  });
  it('finds nothing when the latest disposition settles it (the latest wins)', () => {
    const settled = found(
      finding({ status: 'Fix requested', occurredAt: before(3 * DAY), eventId: 'e1' }),
      finding({ status: 'Accepted risk', occurredAt: before(DAY), eventId: 'e2' }),
    );
    expect(settled).toEqual([]);
    // The same instant: the later event id wins.
    const tie = found(
      finding({ status: 'changed-after-review', occurredAt: before(DAY), eventId: 'e9' }),
      finding({ status: 'Fix requested', occurredAt: before(DAY), eventId: 'e1' }),
    );
    expect(tie).toEqual([]);
  });
  it('counts unclassified and raw dispositions as open, one id per stage and finding', () => {
    const list = found(
      finding({ status: 'Looked at it' }),
      finding({ status: null, findingId: 'raw:e3', eventId: 'e3' }),
      // The same finding id in another stage is another finding.
      finding({ stage: 'nfr-design', status: 'approved-autonomously' }),
    );
    expect(list[0]!.evidence[0]).toEqual({
      name: 'openFindings',
      value: 2,
      unit: 'count',
      threshold: 1,
    });
  });
});

describe('decision-pending (BR321.8, BR321.9)', () => {
  it('finds an open approval gate at any wait, with its state-file origin', () => {
    const [a] = detect(
      intent('01-a', {
        runs: [run({ awaitingApproval: true, awaitingSince: before(HOUR) })],
      }),
    );
    expect(kinds([a!])).toEqual(['decision-pending:low']);
    expect(a!.origin).toEqual({
      kind: 'approval-gate',
      location: 'aidlc/spaces/default/intents/261001-a/aidlc-state.md',
    });
    expect(a!.evidence).toEqual([{ name: 'waitHours', value: 1, unit: 'hours', threshold: 24 }]);
  });
  it('does not call an open run that is not waiting for approval decision-pending', () => {
    const list = detect(intent('01-a', { runs: [run({ startedAt: before(HOUR) })] }));
    expect(list).toEqual([]);
  });
  it('makes 24 hours medium and 72 hours high; a backlog row is one medium space line', () => {
    const gate = (ms: number) =>
      kinds(
        detect(
          intent('01-a', { runs: [run({ awaitingApproval: true, awaitingSince: before(ms) })] }),
        ),
      );
    expect(gate(24 * HOUR)).toEqual(['decision-pending:medium']);
    expect(gate(72 * HOUR)).toEqual(['decision-pending:high']);
    const rows = detectAnomalies(
      input(
        [],
        [space({ decisionRows: [{ rowKey: 'k#t', title: '보관 기간', location: 'p#9' }] })],
      ),
    );
    expect(rows).toEqual([
      expect.objectContaining({
        kind: 'decision-pending',
        severity: 'medium',
        target: { kind: 'space', key: SPACE, label: '보관 기간' },
        evidence: [{ name: 'decisionRows', value: 1, unit: 'count' }],
        origin: { kind: 'deferred-backlog', location: 'p#9' },
        detailPath: `/spaces/${encodeURIComponent(SPACE)}`,
      }),
    ]);
  });
});
