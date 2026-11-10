// U25 hero deltas through ValueMetrics.hero() and GET /metrics/hero (BR231.1-BR231.6; C19
// extension, C47; NFR1.252, NFR7.251): the per-metric delta in the route answer, the comparison
// window's values against the pure calculation at the comparison instant, the earlier fields
// unchanged, no delta without a value, the second U5 answer inside the snapshot check (retry,
// then 409), the cache-hit path computing the comparison last week again, and the report trend
// carrying goodDirection on three metrics only. Server time zone Asia/Seoul; NOW = Wednesday
// 2026-11-04 12:00, so the comparison instant is Wednesday 2026-09-09 12:00 (03:00Z) and the
// comparison weeks are 2026-07-20 ... 2026-09-07. Made-up values only.
import { afterEach, describe, expect, it } from 'vitest';
import type { DecisionEvent, HeroMetric, StageRun } from '../../../src/shared/contracts/index.ts';
import { HeroRetryError } from '../../../src/server/u8-reports-analytics/value-metrics/index.ts';
import { call } from '../../u8-reports-analytics/fixtures/u8-setup.ts';
import {
  alphaSnapshot,
  auditAt,
  intentRecord,
  NOW as CHART_NOW,
} from '../../u8-reports-analytics/fixtures/u8-setup.ts';
import { chartSetup } from '../../u13-cost-report-charts/fixtures/chart-doors.ts';
import {
  event,
  heroApp,
  heroSetup,
  HOUR,
  NOW,
  run,
} from '../../u12-dashboard-hero/fixtures/hero-doors.ts';
import {
  autonomous,
  gate,
  heroOf,
  UNRESOLVED,
} from '../../u12-dashboard-hero/fixtures/hero-inputs.ts';

const HERO = '/api/v1/metrics/hero';
const COMPARE_AT = Date.parse('2026-09-09T03:00:00Z');
const CENTS = { '2026-11-02': 12_000, '2026-09-07': 10_000 } as const;

const apps: { close(): Promise<unknown> }[] = [];
afterEach(async () => {
  for (const app of apps.splice(0)) await app.close();
});

/** Two windows with known numbers: human-share 25% vs 50%, trace 1/2 vs 3/4, auto 1/3 vs 2/5. */
function world(): { runs: StageRun[]; events: DecisionEvent[] } {
  const runs = [
    run({
      stageRunId: 'r-c',
      startedAt: '2026-10-27T00:00:00.000Z',
      completedAt: '2026-10-27T10:00:00.000Z',
      outcome: 'approved',
      waitIntervals: [
        { start: '2026-10-27T07:30:00.000Z', end: '2026-10-27T10:00:00.000Z', closedBy: 'g' },
      ],
    }),
    run({
      stageRunId: 'r-p',
      startedAt: '2026-08-11T00:00:00.000Z',
      completedAt: '2026-08-11T10:00:00.000Z',
      outcome: 'approved',
      waitIntervals: [
        { start: '2026-08-11T05:00:00.000Z', end: '2026-08-11T10:00:00.000Z', closedBy: 'g' },
      ],
    }),
  ];
  const events = [
    gate('c1', '2026-10-28T01:00:00.000Z'),
    gate('c2', '2026-10-28T02:00:00.000Z', UNRESOLVED),
    autonomous('c3', '2026-10-28T03:00:00.000Z'),
    gate('p1', '2026-08-12T01:00:00.000Z'),
    gate('p2', '2026-08-12T02:00:00.000Z'),
    gate('p3', '2026-08-12T03:00:00.000Z'),
    event({ eventId: 'p4', occurredAt: '2026-08-12T04:00:00.000Z', ...UNRESOLVED }),
    autonomous('p5', '2026-08-12T05:00:00.000Z'),
    autonomous('p6', '2026-08-12T06:00:00.000Z'),
  ];
  return { runs, events };
}

const fullWorld = (extra: { now?: () => number } = {}) =>
  heroSetup({ ...world(), hasCostEver: true, cents: CENTS, ...extra });

const byKind = (metrics: readonly HeroMetric[]) => new Map(metrics.map((m) => [m.kind, m]));

describe('U25 hero deltas (BR231.1-BR231.6)', () => {
  it('answers each metric with its delta: rates in points, cost relative, good directions', async () => {
    const setup = fullWorld();
    const app = await heroApp(setup);
    apps.push(app);
    const res = await call(app, HERO);
    expect(res.status).toBe(200);
    const metrics = byKind((res.body.data as { metrics: HeroMetric[] }).metrics);
    expect(metrics.get('human-share')?.delta).toEqual({
      state: 'down',
      pct: -25,
      unit: 'pp',
      goodDirection: 'down',
    });
    expect(metrics.get('cost')?.delta).toEqual({ state: 'up', pct: 20, goodDirection: 'down' });
    expect(metrics.get('trace-rate')?.delta).toEqual({
      state: 'down',
      pct: -25,
      unit: 'pp',
      goodDirection: 'up',
    });
    const auto = metrics.get('automation-rate')?.delta;
    expect(auto).toMatchObject({ state: 'down', unit: 'pp', goodDirection: 'up' });
    expect(auto?.pct).toBeCloseTo((1 / 3 - 0.4) * 100, 10);
  });

  it('computes the comparison window exactly as the pure calculation at the comparison instant', async () => {
    const { runs, events } = world();
    const setup = fullWorld();
    const answer = await setup.metrics.hero();
    const previous = byKind(heroOf(runs, events, { now: COMPARE_AT }).metrics);
    for (const m of answer.data.metrics) {
      if (m.kind === 'cost' || typeof m.value !== 'number') continue;
      const before = previous.get(m.kind)?.value as number;
      expect(m.delta?.pct).toBeCloseTo((m.value - before) * 100, 10);
    }
    expect(previous.get('trace-rate')?.value).toBe(0.75);
    // The second U5 answer asked for the comparison weeks up to the comparison date.
    expect(setup.doors.calls.weekly[1]).toEqual([
      '2026-07-20',
      '2026-07-27',
      '2026-08-03',
      '2026-08-10',
      '2026-08-17',
      '2026-08-24',
      '2026-08-31',
      '2026-09-07',
    ]);
  });

  it('keeps every earlier field of the answer as it was (BR231.5)', async () => {
    const { runs, events } = world();
    const answer = await fullWorld().metrics.hero();
    const cents = [0, 0, 0, 0, 0, 0, 0, CENTS['2026-11-02']];
    const expected = heroOf(runs, events, { cost: { hasCostEver: true, cents } });
    expect(answer.data.weeks).toEqual(expected.weeks);
    expect(answer.data.metrics.map(({ delta: _d, ...rest }) => rest)).toEqual(expected.metrics);
  });

  it('puts no delta on a metric without a value (BR231.3)', async () => {
    const answer = await heroSetup().metrics.hero();
    expect(answer.data.metrics.map((m) => m.value)).toEqual([null, null, null, null]);
    expect(answer.data.metrics.some((m) => 'delta' in m)).toBe(false);
  });

  it('starts over when the comparison cost answer comes from another snapshot', async () => {
    let n = 0;
    // The comparison window's answer is the second weekly() call of each attempt.
    const setup = heroSetup({ costIdOf: () => ((n += 1) === 2 ? 'hero-other' : 'hero-1') });
    expect((await setup.metrics.hero()).snapshot.snapshotId).toBe('hero-1');
    expect(setup.doors.calls.decisions).toBe(2);
    expect(setup.doors.calls.cost).toBe(4);
  });

  it('gives 409 after five comparison cost answers from another snapshot', async () => {
    let n = 0;
    const setup = heroSetup({ costIdOf: () => ((n += 1) % 2 === 0 ? 'hero-other' : 'hero-1') });
    const error = await setup.metrics.hero().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HeroRetryError);
    expect((error as HeroRetryError).statusCode).toBe(409);
    expect(setup.doors.calls.decisions).toBe(5);
    expect(setup.metrics.cacheSize).toBe(0);
  });

  it('computes the comparison last week again on a cache hit as the instant moves on', async () => {
    const later = NOW + 2 * HOUR;
    let now = NOW;
    const base = world();
    // Between the two comparison instants (03:00Z and 05:00Z on 2026-09-09): a traced gate
    // and a one-hour run that starts after the first instant.
    const late = {
      runs: [
        ...base.runs,
        run({
          stageRunId: 'r-late',
          startedAt: '2026-09-09T03:30:00.000Z',
          completedAt: '2026-09-09T04:30:00.000Z',
          outcome: 'approved',
        }),
      ],
      events: [...base.events, gate('p7', '2026-09-09T04:00:00.000Z')],
    };
    const cached = heroSetup({ ...late, hasCostEver: true, cents: CENTS, now: () => now });
    const first = await cached.metrics.hero();
    now = later;
    const second = await cached.metrics.hero();
    expect([first.cached, second.cached]).toEqual([false, true]);
    expect(cached.doors.calls.weekly[3]).toEqual(['2026-09-07']);
    const fresh = await heroSetup({
      ...late,
      hasCostEver: true,
      cents: CENTS,
      now: () => later,
    }).metrics.hero();
    expect(second.data).toEqual(fresh.data);
    // The later gate entered the comparison window: trace 3/4 -> 4/5.
    expect(byKind(first.data.metrics).get('trace-rate')?.delta?.pct).toBeCloseTo(-25, 10);
    expect(byKind(second.data.metrics).get('trace-rate')?.delta?.pct).toBeCloseTo(-30, 10);
  });

  it('puts goodDirection on completed, wait and cost of the report trend only, cached too (C47)', async () => {
    const setup = chartSetup(
      alphaSnapshot(
        [
          intentRecord({
            slug: 'one',
            dirName: '261101-one',
            auditEntries: [auditAt('2026-10-20T01:00:00Z', 1)],
          }),
        ],
        { snapshotId: 'gd-1' },
      ),
      CHART_NOW,
    );
    const period = { from: '2026-10-28', to: '2026-11-03' };
    const first = await setup.metrics.trend(period);
    const directions = Object.fromEntries(
      first.data.deltas.map((d) => [d.metric, d.goodDirection]),
    );
    expect(directions).toEqual({
      completedIntents: 'up',
      inFlightIntents: undefined,
      elapsedHours: undefined,
      waitHours: 'down',
      costUsd: 'down',
      decisionCount: undefined,
    });
    expect(first.data.deltas.filter((d) => 'goodDirection' in d)).toHaveLength(3);
    const second = await setup.metrics.trend(period);
    expect(second.cached).toBe(true);
    expect(second.data.deltas.map((d) => d.goodDirection)).toEqual(
      first.data.deltas.map((d) => d.goodDirection),
    );
  });
});
