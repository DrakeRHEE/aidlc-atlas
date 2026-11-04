// Analytics (BR64-BR67): bottleneck waits and ranking, quality buckets and severities, the
// organization comparison with the plugin adoption denominator, and the learned rule groups.
// Hand-made inputs typed against the calc input shapes; the sample checks use the real app.
import { afterEach, describe, expect, it } from 'vitest';
import {
  PLUGIN_STATE_INDEX,
  type QualityAnalytics,
  type RuleLine,
  type RuleSpreadAnalytics,
} from '../../../src/shared/contracts/index.ts';
import { analyzeBottleneck } from '../../../src/server/u8-reports-analytics/calc/bottleneck.ts';
import { compareOrganizations } from '../../../src/server/u8-reports-analytics/calc/org-comparison.ts';
import { analyzeQuality } from '../../../src/server/u8-reports-analytics/calc/quality.ts';
import {
  analyzeRuleSpread,
  comparisonText,
} from '../../../src/server/u8-reports-analytics/calc/rule-spread.ts';
import {
  approvedRun,
  calcIntent,
  call,
  event,
  HOUR,
  ms,
  NOW,
  run,
  sampleSnapshot,
  u8App,
  type U8App,
} from '../fixtures/u8-setup.ts';

const ALL = { startMs: Number.NEGATIVE_INFINITY, endMs: Number.POSITIVE_INFINITY };
const OCT = { startMs: ms('2026-10-01T00:00:00Z'), endMs: ms('2026-11-01T00:00:00Z') };
const ORG_A = { orgKey: 'github.com/demo-a', orgName: 'demo-a' };
const ORG_B = { orgKey: 'github.com/demo-b', orgName: 'demo-b' };

let open: U8App | null = null;
afterEach(async () => {
  await open?.cleanup();
  open = null;
});

const wait = (start: string, end: string | null, closedBy: string | null) => ({
  start,
  end,
  closedBy,
});

describe('bottleneck', () => {
  it('averages decided waits, counts open and undecided ones apart, and change requests (BR64.1)', () => {
    const intent = calcIntent({
      orgKey: ORG_A.orgKey,
      runs: [
        approvedRun('r1', '2026-10-02T00:00:00Z', '2026-10-02T10:00:00Z', {
          stage: 'requirements-analysis',
          waitIntervals: [
            wait('2026-10-02T01:00:00Z', '2026-10-02T03:00:00Z', 'e1'),
            wait('2026-10-02T05:00:00Z', '2026-10-02T09:00:00Z', 'e2'),
            // Ended without a decision (auto-continued): not in the average.
            wait('2026-10-02T09:30:00Z', '2026-10-02T09:45:00Z', null),
          ],
        }),
        run({
          stageRunId: 'r2',
          stage: 'user-stories',
          startedAt: '2026-11-02T00:00:00Z',
          completedAt: null,
          outcome: 'awaiting-approval',
          // Waiting this week: open at the end of the period.
          waitIntervals: [wait('2026-11-02T08:00:00Z', null, null)],
        }),
        run({
          stageRunId: 'r3',
          stage: 'skipped-stage',
          outcome: 'skipped',
          completedAt: '2026-10-03T00:00:00Z',
          waitIntervals: [wait('2026-10-02T00:00:00Z', '2026-10-03T00:00:00Z', 'e3')],
        }),
      ],
      events: [
        event({
          eventId: 'rej',
          occurredAt: '2026-10-02T04:00:00Z',
          stage: 'requirements-analysis',
          kind: 'changes-requested',
          letter: 'R',
        }),
      ],
    });
    const result = analyzeBottleneck({ intents: [intent], orgs: [ORG_A], ...ALL, now: NOW });
    expect(result.byStage).toEqual([
      {
        group: 'stage',
        key: 'requirements-analysis',
        label: 'requirements-analysis',
        closedWaits: 2,
        avgWaitHours: 3,
        openWaits: 0,
        otherClosedWaits: 1,
        changeRequests: 1,
      },
      {
        group: 'stage',
        key: 'user-stories',
        label: 'user-stories',
        closedWaits: 0,
        avgWaitHours: null,
        openWaits: 1,
        otherClosedWaits: 0,
        changeRequests: 0,
      },
    ]);
    expect(result.byOrg).toEqual([
      expect.objectContaining({
        group: 'org',
        key: ORG_A.orgKey,
        label: 'demo-a',
        closedWaits: 2,
        openWaits: 1,
      }),
    ]);
  });

  it('counts a wait still open at the period end, and ranks by average then change requests (BR64.2)', () => {
    const slow = calcIntent({
      intentKey: 'k/slow',
      orgKey: ORG_B.orgKey,
      runs: [
        approvedRun('s1', '2026-10-30T00:00:00Z', '2026-11-02T00:00:00Z', {
          stage: 'b-stage',
          // Decided after the period end: still waiting at the end of October.
          waitIntervals: [wait('2026-10-31T00:00:00Z', '2026-11-01T12:00:00Z', 'e9')],
        }),
        approvedRun('s2', '2026-10-05T00:00:00Z', '2026-10-05T10:00:00Z', {
          stage: 'a-stage',
          waitIntervals: [wait('2026-10-05T00:00:00Z', '2026-10-05T05:00:00Z', 'e8')],
        }),
        approvedRun('s3', '2026-10-06T00:00:00Z', '2026-10-06T10:00:00Z', {
          stage: 'c-stage',
          waitIntervals: [wait('2026-10-06T00:00:00Z', '2026-10-06T05:00:00Z', 'e7')],
        }),
      ],
      events: [
        event({
          eventId: 'r1',
          occurredAt: '2026-10-06T01:00:00Z',
          stage: 'c-stage',
          kind: 'changes-requested',
          letter: 'R',
        }),
      ],
    });
    const result = analyzeBottleneck({ intents: [slow], orgs: [ORG_B], ...OCT, now: NOW });
    expect(
      result.byStage.map((r) => [r.key, r.avgWaitHours, r.openWaits, r.changeRequests]),
    ).toEqual([
      ['c-stage', 5, 0, 1],
      ['a-stage', 5, 0, 0],
      ['b-stage', null, 1, 0],
    ]);
  });
});

describe('quality signals', () => {
  it('fills week buckets with reviews, NOT-READY verdicts and the four severities, approvals only (BR65.1)', () => {
    const findings = (...severities: Array<string | null>) =>
      severities.map((severity, i) => ({
        findingId: `R-${i}`,
        status: 'accepted-risk',
        severity,
        artifact: null,
        note: null,
      }));
    const intent = calcIntent({
      events: [
        event({
          eventId: 'rv1',
          occurredAt: '2026-10-01T03:00:00Z',
          kind: 'review',
          letter: 'RV',
          verdict: 'NOT-READY',
        }),
        event({
          eventId: 'rv2',
          occurredAt: '2026-10-01T04:00:00Z',
          kind: 'review',
          letter: 'RV',
          verdict: 'READY',
        }),
        event({
          eventId: 'ap',
          occurredAt: '2026-10-01T05:00:00Z',
          kind: 'approved',
          letter: 'A',
          findingDispositions: findings('Critical', 'MAJOR', 'minor', 'Minor', 'Low', null),
        }),
        // The separate disposition point repeats the approval's records: not counted again.
        event({
          eventId: 'ap:D',
          occurredAt: '2026-10-01T05:00:00Z',
          kind: 'finding-disposition',
          letter: 'D',
          findingDispositions: findings('Major'),
        }),
        // 14:30Z is Sunday 10-04 23:30 in Seoul: still the first (clipped) week bucket.
        event({
          eventId: 'rv3',
          occurredAt: '2026-10-04T14:30:00Z',
          kind: 'review',
          letter: 'RV',
          verdict: 'NOT-READY',
        }),
        event({
          eventId: 'rv4',
          occurredAt: '2026-10-04T15:30:00Z',
          kind: 'review',
          letter: 'RV',
          verdict: 'READY',
        }),
      ],
      auditTimes: ['2026-10-01T03:00:00Z'],
    });
    const result = analyzeQuality({
      intents: [intent],
      from: '2026-10-01',
      to: '2026-10-31',
      startMs: ms('2026-09-30T15:00:00Z'),
      endMs: ms('2026-10-31T15:00:00Z'),
      now: NOW,
      timeZone: 'Asia/Seoul',
    });
    expect(result.granularity).toBe('week');
    expect(result.coverage).toBe('none');
    expect(result.buckets).toHaveLength(5);
    expect(result.buckets[0]).toMatchObject({
      bucketStart: '2026-10-01',
      bucketEnd: '2026-10-04',
      reviews: 3,
      notReady: 2,
      findingsCritical: 1,
      findingsMajor: 1,
      findingsMinor: 2,
      findingsOther: 2,
    });
    // 15:30Z on 10-04 is 00:30 on Monday 10-05 in Seoul: the second bucket.
    expect(result.buckets[1]).toMatchObject({ bucketStart: '2026-10-05', reviews: 1, notReady: 0 });
  });

  it('uses month buckets from the first activity to now without a period, and is empty without records', () => {
    const intent = calcIntent({
      events: [
        event({
          eventId: 'rv',
          occurredAt: '2026-08-20T00:00:00Z',
          kind: 'review',
          letter: 'RV',
          verdict: 'READY',
        }),
      ],
      auditTimes: ['2026-08-10T00:00:00Z'],
    });
    const all = analyzeQuality({
      intents: [intent],
      from: null,
      to: null,
      ...ALL,
      now: NOW,
      timeZone: 'UTC',
    });
    expect(all.granularity).toBe('month');
    expect(all.buckets.map((b) => [b.bucketStart, b.bucketEnd, b.reviews])).toEqual([
      ['2026-08-10', '2026-08-31', 1],
      ['2026-09-01', '2026-09-30', 0],
      ['2026-10-01', '2026-10-31', 0],
      ['2026-11-01', '2026-11-04', 0],
    ]);
    const none = analyzeQuality({
      intents: [],
      from: null,
      to: null,
      ...ALL,
      now: NOW,
      timeZone: 'UTC',
    });
    expect(none).toEqual({ granularity: 'month', buckets: [], coverage: 'none' });
  });
});

describe('organization comparison', () => {
  it('gives intent counts, the completion rate and the average elapsed time per organization (BR66.1)', () => {
    const done = (key: string, hours: number) =>
      calcIntent({
        intentKey: key,
        orgKey: ORG_A.orgKey,
        status: 'complete',
        runs: [
          approvedRun(
            `${key}-r`,
            '2026-10-01T00:00:00Z',
            new Date(ms('2026-10-01T00:00:00Z') + hours * HOUR).toISOString(),
          ),
        ],
      });
    const intents = [
      done('k/1', 2),
      done('k/2', 4),
      calcIntent({ intentKey: 'k/3', orgKey: ORG_A.orgKey }),
      calcIntent({ intentKey: 'k/4', orgKey: ORG_A.orgKey, status: 'archived' }),
    ];
    const result = compareOrganizations({
      intents,
      orgs: [ORG_B, ORG_A],
      orgOfProject: new Map(),
      judgement: { entries: [], projects: new Map(), states: new Uint8Array(0) },
      now: NOW,
    });
    expect(result.rows).toEqual([
      {
        orgKey: ORG_A.orgKey,
        orgName: 'demo-a',
        intentCount: 3,
        completedCount: 2,
        completionRate: 66.7,
        avgElapsedHours: 3,
        pluginAdoptionRate: null,
        pluginLinesCounted: 0,
        pluginLinesUnknown: 0,
      },
      {
        orgKey: ORG_B.orgKey,
        orgName: 'demo-b',
        intentCount: 0,
        completedCount: 0,
        completionRate: null,
        avgElapsedHours: null,
        pluginAdoptionRate: null,
        pluginLinesCounted: 0,
        pluginLinesUnknown: 0,
      },
    ]);
  });

  it('counts enabled over enabled + installed-disabled + not-applied, unknown apart, not-offered never (BR66.2)', () => {
    const S = PLUGIN_STATE_INDEX;
    // Project p1: 2 entries x 2 lines; project p2: 1 entry x 2 lines (other org).
    const states = Uint8Array.from([
      S.enabled,
      S['installed-disabled'],
      S['not-applied'],
      S.unknown,
      S['not-offered'],
      S.enabled,
    ]);
    const result = compareOrganizations({
      intents: [],
      orgs: [ORG_A, ORG_B],
      orgOfProject: new Map([
        ['p1', ORG_A.orgKey],
        ['p2', ORG_B.orgKey],
      ]),
      judgement: {
        entries: ['x', 'y'],
        projects: new Map([
          ['p1', { lines: ['claude', 'kiro'], base: 0 }],
          ['p2', { lines: ['claude'], base: 4 }],
        ]),
        states,
      },
      now: NOW,
    });
    expect(
      result.rows.map((r) => [
        r.orgKey,
        r.pluginAdoptionRate,
        r.pluginLinesCounted,
        r.pluginLinesUnknown,
      ]),
    ).toEqual([
      [ORG_A.orgKey, 33.3, 3, 1],
      [ORG_B.orgKey, 100, 1, 0],
    ]);
  });
});

describe('learned rule spread', () => {
  const rule = (
    text: string,
    learnedAt: string | null,
    file: RuleLine['file'] = 'project',
  ): RuleLine => ({
    file,
    phase: file === 'phase' ? 'construction' : null,
    heading: 'Corrections',
    text,
    learnedAt,
  });

  it('groups the same normalized text across spaces, counts a space once, and leaves org.md out (BR67.1, BR67.2)', () => {
    expect(comparisonText('  ALWAYS  Ｔｅｓｔ   first.. ')).toBe('always test first');
    const result = analyzeRuleSpread([
      {
        spaceKey: 'p/b',
        label: 'p / b',
        rules: [
          rule('ALWAYS test first.', '2026-10-05'),
          rule('ALWAYS  test first', '2026-10-09', 'team'),
          rule('NEVER log secrets', '2026-10-01', 'org'),
          rule('Not learned', null),
        ],
      },
      {
        spaceKey: 'p/a',
        label: 'p / a',
        rules: [rule('always test first', '2026-10-05', 'phase')],
      },
      { spaceKey: 'p/c', label: 'p / c', rules: [rule('ALWAYS keep notes', '2026-09-01')] },
    ]);
    expect(result.groups).toEqual([
      {
        text: 'always test first',
        spaces: ['p/a', 'p/b'],
        spaceCount: 2,
        firstLearnedAt: '2026-10-05',
        files: ['team', 'project', 'phase'],
      },
      {
        text: 'ALWAYS keep notes',
        spaces: ['p/c'],
        spaceCount: 1,
        firstLearnedAt: '2026-09-01',
        files: ['project'],
      },
    ]);
    expect(result.bySpace).toEqual([
      { spaceKey: 'p/b', label: 'p / b', learnedCount: 2 },
      { spaceKey: 'p/a', label: 'p / a', learnedCount: 1 },
      { spaceKey: 'p/c', label: 'p / c', learnedCount: 1 },
    ]);
  });

  it('finds the sample rule shared by orders and insights, and the sample NOT-READY, Major and Minor (AC5.6.1, AC5.8.1)', async () => {
    open = await u8App(await sampleSnapshot(), { timeZone: 'Asia/Seoul' });
    const spread = (await call(open.app, '/api/v1/analytics/rule-spread')).body
      .data as RuleSpreadAnalytics;
    expect(spread.groups[0]).toMatchObject({
      spaces: ['github.com/demo-data/insights/default', 'github.com/demo-platform/orders/default'],
      spaceCount: 2,
      firstLearnedAt: '2026-10-08',
    });
    const quality = (
      await call(open.app, '/api/v1/analytics/quality?from=2026-10-01&to=2026-10-31')
    ).body.data as QualityAnalytics;
    const sum = (field: 'notReady' | 'findingsMajor' | 'findingsMinor') =>
      quality.buckets.reduce((n, b) => n + b[field], 0);
    expect(quality.granularity).toBe('week');
    expect([sum('notReady'), sum('findingsMajor'), sum('findingsMinor')]).toEqual([1, 1, 2]);
  });
});
