// Period summary (BR62.1-BR62.7, NFR6.65, NFR6.66): completion and in-flight states, the time
// clipped to the period, the cost null rules, human decisions, organization rows adding up to
// the totals, the empty state, and the sample reference period on the real sample records.
import { afterEach, describe, expect, it } from 'vitest';
import type { PeriodSummary } from '../../../src/shared/contracts/index.ts';
import {
  summarizePeriod,
  type SummaryInput,
} from '../../../src/server/u8-reports-analytics/calc/summary.ts';
import {
  approvedRun,
  calcIntent,
  call,
  event,
  humanApproval,
  ms,
  NO_COST,
  NOW,
  run,
  sampleSnapshot,
  u8App,
  type U8App,
} from '../fixtures/u8-setup.ts';

const OCT = { startMs: ms('2026-10-01T00:00:00Z'), endMs: ms('2026-11-01T00:00:00Z') };
const ORG_A = { orgKey: 'github.com/demo-a', orgName: 'demo-a' };
const ORG_B = { orgKey: 'github.com/demo-b', orgName: 'demo-b' };
const NONE = { orgKey: 'unassigned', orgName: '미분류' };

const input = (overrides: Partial<SummaryInput>): SummaryInput => ({
  intents: [],
  orgs: [ORG_A, ORG_B, NONE],
  cost: NO_COST,
  ...OCT,
  now: NOW,
  ...overrides,
});

let open: U8App | null = null;
afterEach(async () => {
  await open?.cleanup();
  open = null;
});

describe('period summary', () => {
  it('counts completed in the period, in flight at its end, and completed without an end (BR62.1, BR62.2)', () => {
    const done = calcIntent({
      intentKey: 'k/done',
      status: 'complete',
      runs: [approvedRun('r1', '2026-10-02T00:00:00Z', '2026-10-03T00:00:00Z')],
      auditTimes: ['2026-10-02T00:00:00Z'],
    });
    const doneLater = calcIntent({
      intentKey: 'k/later',
      status: 'complete',
      runs: [approvedRun('r2', '2026-10-30T00:00:00Z', '2026-11-02T00:00:00Z')],
      auditTimes: ['2026-10-30T00:00:00Z'],
    });
    const running = calcIntent({ intentKey: 'k/run', auditTimes: ['2026-09-01T00:00:00Z'] });
    const notYet = calcIntent({ intentKey: 'k/new', auditTimes: ['2026-11-02T00:00:00Z'] });
    const noEnd = calcIntent({
      intentKey: 'k/no-end',
      status: 'complete',
      auditTimes: ['2026-10-05T00:00:00Z'],
    });
    const archived = calcIntent({
      intentKey: 'k/arch',
      status: 'archived',
      auditTimes: ['2026-10-05T00:00:00Z'],
    });
    const result = summarizePeriod(
      input({ intents: [done, doneLater, running, notYet, noEnd, archived] }),
    );
    expect(result.totals.completedIntents).toBe(1);
    // running + doneLater (complete, but its end is after the period end).
    expect(result.totals.inFlightIntents).toBe(2);
    expect(result.completedWithoutTime).toBe(1);
  });

  it('counts a complete intent without finished runs only once it existed by the period end (BR62.1)', () => {
    const noEnd = calcIntent({
      intentKey: 'k/no-end',
      status: 'complete',
      runs: [run({ stageRunId: 'r', startedAt: '2026-10-05T00:00:00Z', outcome: 'skipped' })],
      auditTimes: ['2026-10-05T00:00:00Z'],
    });
    const noAudit = calcIntent({ intentKey: 'k/no-audit', status: 'complete' });
    const count = (startMs: number, endMs: number, intents = [noEnd]) =>
      summarizePeriod(input({ intents, startMs, endMs })).completedWithoutTime;
    // First activity inside the period, and before it (a later period).
    expect(count(OCT.startMs, OCT.endMs)).toBe(1);
    expect(count(ms('2026-11-01T00:00:00Z'), ms('2026-12-01T00:00:00Z'))).toBe(1);
    // A period entirely before the first activity: not counted.
    expect(count(ms('2026-09-01T00:00:00Z'), ms('2026-10-01T00:00:00Z'))).toBe(0);
    // No audit entries at all: counted in any period (its start is unknown).
    expect(count(ms('2026-09-01T00:00:00Z'), ms('2026-10-01T00:00:00Z'), [noAudit])).toBe(1);
  });

  it('clips elapsed and wait time to the period and adds runs still open (BR62.3)', () => {
    const intent = calcIntent({
      runs: [
        approvedRun('r1', '2026-09-30T22:00:00Z', '2026-10-01T04:00:00Z', {
          waitIntervals: [
            { start: '2026-09-30T23:00:00Z', end: '2026-10-01T01:00:00Z', closedBy: 'e1' },
          ],
        }),
        // Revised runs are left out (U4 definition: approved + unfinished).
        run({
          stageRunId: 'r2',
          startedAt: '2026-10-02T00:00:00Z',
          completedAt: '2026-10-02T05:00:00Z',
          outcome: 'revising',
        }),
        run({ stageRunId: 'r3', startedAt: '2026-10-31T20:00:00Z', completedAt: null }),
      ],
      auditTimes: ['2026-09-30T22:00:00Z'],
    });
    const result = summarizePeriod(input({ intents: [intent] }));
    // r1: 00:00-04:00 inside (4 h), wait 00:00-01:00 (1 h); r3: 20:00-24:00 (4 h).
    expect(result.totals.elapsedHours).toBe(8);
    expect(result.totals.waitHours).toBe(1);
  });

  it('shows no cost (null) without any cost record, 0.00 for an organization without a row (BR62.4)', () => {
    const intents = [calcIntent({ orgKey: ORG_A.orgKey, auditTimes: ['2026-10-02T00:00:00Z'] })];
    const none = summarizePeriod(input({ intents }));
    expect(none.totals.costUsd).toBeNull();
    expect(none.byOrg.map((r) => r.metrics.costUsd)).toEqual([null, null, null]);
    const priced = summarizePeriod(
      input({
        intents,
        cost: {
          totalCents: 1234,
          excludedIntentCount: 2,
          hasCostEver: true,
          rows: [
            { key: ORG_A.orgKey, cents: 1234, excludedIntentCount: 1 },
            { key: NONE.orgKey, cents: null, excludedIntentCount: 1 },
          ],
        },
      }),
    );
    expect(priced.totals).toMatchObject({ costUsd: '12.34', costExcludedIntents: 2 });
    expect(
      priced.byOrg.map((r) => [r.orgKey, r.metrics.costUsd, r.metrics.costExcludedIntents]),
    ).toEqual([
      [ORG_A.orgKey, '12.34', 1],
      [ORG_B.orgKey, '0.00', 0],
      [NONE.orgKey, null, 1],
    ]);
  });

  it('counts only human decisions inside the period (BR62.5, U4 BR33.2)', () => {
    const intent = calcIntent({
      events: [
        humanApproval('a1', '2026-10-02T00:00:00Z'),
        humanApproval('a2', '2026-09-30T23:59:59Z'),
        event({
          eventId: 'auto',
          occurredAt: '2026-10-03T00:00:00Z',
          kind: 'approved',
          subkind: 'autonomous',
          letter: 'A',
        }),
        event({
          eventId: 'q',
          occurredAt: '2026-10-03T00:00:00Z',
          kind: 'question',
          letter: null,
          actorKind: 'agent',
        }),
        event({
          eventId: 'r',
          occurredAt: '2026-10-04T00:00:00Z',
          kind: 'changes-requested',
          letter: 'R',
        }),
        event({ eventId: 'ans', occurredAt: '2026-10-05T00:00:00Z' }),
      ],
      auditTimes: ['2026-10-02T00:00:00Z'],
    });
    expect(summarizePeriod(input({ intents: [intent] })).totals.decisionCount).toBe(3);
  });

  it('makes organization rows (name order, unassigned last, empty ones at 0) that add up to the totals (BR62.6)', () => {
    const intents = [
      calcIntent({
        intentKey: 'k/1',
        orgKey: ORG_B.orgKey,
        runs: [approvedRun('r1', '2026-10-02T00:00:00Z', '2026-10-02T01:20:00Z')],
        auditTimes: ['2026-10-02T00:00:00Z'],
      }),
      calcIntent({
        intentKey: 'k/2',
        orgKey: NONE.orgKey,
        runs: [approvedRun('r2', '2026-10-03T00:00:00Z', '2026-10-03T00:10:00Z')],
        auditTimes: ['2026-10-03T00:00:00Z'],
      }),
      calcIntent({
        intentKey: 'k/3',
        orgKey: ORG_B.orgKey,
        runs: [approvedRun('r3', '2026-10-04T00:00:00Z', '2026-10-04T00:05:00Z')],
        auditTimes: ['2026-10-04T00:00:00Z'],
      }),
    ];
    const result = summarizePeriod(input({ intents, orgs: [NONE, ORG_B, ORG_A] }));
    expect(result.byOrg.map((r) => r.orgKey)).toEqual([ORG_A.orgKey, ORG_B.orgKey, NONE.orgKey]);
    expect(result.byOrg[0]?.metrics.inFlightIntents).toBe(0);
    const sum = (field: 'elapsedHours' | 'inFlightIntents') =>
      result.byOrg.reduce((n, r) => n + r.metrics[field], 0);
    expect(sum('elapsedHours')).toBeCloseTo(result.totals.elapsedHours, 12);
    expect(sum('inFlightIntents')).toBe(result.totals.inFlightIntents);
  });

  it('reports no activity, with the intents still in flight at the period end (BR62.7)', () => {
    const intents = [calcIntent({ auditTimes: ['2026-09-01T00:00:00Z', '2026-11-03T00:00:00Z'] })];
    const result = summarizePeriod(input({ intents }));
    expect(result.hasActivity).toBe(false);
    expect(result.totals.inFlightIntents).toBe(1);
    expect(
      summarizePeriod(
        input({ intents, startMs: ms('2026-11-03T00:00:00Z'), endMs: ms('2026-11-04T00:00:00Z') }),
      ).hasActivity,
    ).toBe(true);
  });

  it('gives the sample reference period first in sample mode, with every number filled (AC5.2.1, functional-spec 6)', async () => {
    open = await u8App(await sampleSnapshot(), { timeZone: 'Asia/Seoul' });
    const res = await call(open.app, '/api/v1/reports/summary');
    expect(res.status).toBe(200);
    const data = res.body.data as PeriodSummary;
    expect(res.body.meta).toMatchObject({
      timeZone: 'Asia/Seoul',
      defaultPeriod: { preset: 'custom', from: '2026-10-01', to: '2026-10-31', basis: 'sample' },
    });
    expect(data.period).toEqual({ from: '2026-10-01', to: '2026-10-31', timeZone: 'Asia/Seoul' });
    expect(data.hasActivity).toBe(true);
    const { elapsedHours, waitHours, ...counts } = data.totals;
    expect(counts).toEqual(SAMPLE_OCTOBER_TOTALS);
    expect(elapsedHours).toBeCloseTo(SAMPLE_OCTOBER_HOURS.elapsedHours, 6);
    expect(waitHours).toBeCloseTo(SAMPLE_OCTOBER_HOURS.waitHours, 6);
    expect(
      data.byOrg.map((r) => [
        r.orgKey,
        r.orgName,
        r.metrics.completedIntents,
        r.metrics.inFlightIntents,
      ]),
    ).toEqual(SAMPLE_OCTOBER_ORGS);
    const sum = data.byOrg.reduce((n, r) => n + r.metrics.elapsedHours, 0);
    expect(sum).toBeCloseTo(data.totals.elapsedHours, 9);
    expect(data.byOrg.reduce((n, r) => n + r.metrics.decisionCount, 0)).toBe(
      data.totals.decisionCount,
    );
  });

  it('finds the three intents finished in August and September (functional-spec 6, BR62.1)', async () => {
    open = await u8App(await sampleSnapshot(), { timeZone: 'Asia/Seoul' });
    const res = await call(open.app, '/api/v1/reports/summary?from=2026-08-01&to=2026-09-30');
    const data = res.body.data as PeriodSummary;
    expect(data.totals.completedIntents).toBe(3);
    expect(data.completedWithoutTime).toBe(0);
    const empty = await call(open.app, '/api/v1/reports/summary?from=2026-01-01&to=2026-01-07');
    expect((empty.body.data as PeriodSummary).hasActivity).toBe(false);
  });
});

// The sample reference period computed from the sample records (Asia/Seoul, now 2026-11-04):
// dashboard-filters finished in October; five intents were still running at its end, so their
// open stages count up to the period end (BR62.3).
const SAMPLE_OCTOBER_TOTALS = {
  completedIntents: 1,
  inFlightIntents: 5,
  costUsd: '60.99',
  costExcludedIntents: 3,
  decisionCount: 55,
};
const SAMPLE_OCTOBER_HOURS = { elapsedHours: 1139.1583333333335, waitHours: 417.90694444444443 };
const SAMPLE_OCTOBER_ORGS = [
  ['github.com/demo-data', 'demo-data', 1, 1],
  ['github.com/demo-platform', 'demo-platform', 0, 3],
  ['unassigned', '미분류', 0, 1],
];
