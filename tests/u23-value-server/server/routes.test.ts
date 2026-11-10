// U23 API routes and assembly (C40, C41; BR217.1-BR217.5; NFR2.231-NFR2.236, NFR5.231-232,
// NFR6.233-NFR6.238, NFR7.231). The real Fastify boundary and the real U23 routes over the
// door doubles and the real U2 settings; every value is made up (NFR4.231).
import { readdirSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import {
  VALUE_INSIGHTS_REQUIRED_FIELDS,
  type BaselineData,
  type ValueInsightsData,
} from '../../../src/shared/contracts/index.ts';
import {
  aggregate,
  call,
  coreMetrics,
  event,
  INTENT_ONE,
  INTENT_TWO,
  insightsApp,
  insightsSetup,
  restamp,
  run,
  traceRow,
  twoIntentSnapshot,
  type InsightsSetup,
} from '../fixtures/insights-doors.ts';

const INSIGHTS = '/api/v1/value/insights';
const BASELINE = '/api/v1/value/baseline';

const setups: InsightsSetup[] = [];
const apps: { close(): Promise<unknown> }[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.close();
  for (const s of setups.splice(0)) s.cleanup();
});

/** The app over a scope where every bundle holds. */
async function world(
  overrides: Parameters<typeof insightsSetup>[0] = {},
): Promise<{ setup: InsightsSetup; app: Awaited<ReturnType<typeof insightsApp>> }> {
  const setup = await insightsSetup({
    aggregates: new Map([
      [INTENT_ONE, aggregate({ participants: ['p-one', 'p-two'] })],
      [INTENT_TWO, aggregate({ elapsedHours: 40, waitHours: 10, humanDecisions: 5 })],
    ]),
    runs: [
      run({ stageRunId: 'r1', intentKey: INTENT_ONE, unit: 'u1', outcome: 'approved' }),
      run({ stageRunId: 'r2', intentKey: INTENT_ONE, unit: 'u2', outcome: 'in-progress' }),
      run({ stageRunId: 'r3', intentKey: INTENT_TWO, unit: 'u1', outcome: 'approved' }),
      run({ stageRunId: 'r4', intentKey: INTENT_ONE, unit: null, outcome: 'approved' }),
    ],
    events: [
      event({
        eventId: 'e1',
        occurredAt: '2026-11-01T00:00:00.000Z',
        intentKey: INTENT_ONE,
        kind: 'approved',
        subkind: 'gate',
        letter: 'A',
        findingDispositions: [
          { findingId: 'f1', status: 'Fix requested', severity: null, artifact: null, note: null },
        ],
      }),
      event({
        eventId: 'e2',
        occurredAt: '2026-11-02T00:00:00.000Z',
        intentKey: INTENT_TWO,
        kind: 'approved',
        subkind: 'gate',
        letter: 'A',
        personId: null,
        personBasis: 'unresolved',
      }),
    ],
    intents: [
      { intentKey: INTENT_ONE, status: 'complete' },
      { intentKey: INTENT_TWO, status: 'in-flight' },
    ],
    traceRows: [traceRow(INTENT_ONE), traceRow(INTENT_TWO, { hasTrace: false })],
    cost: {
      totalCents: 297_616,
      hasCostEver: true,
      hasUnpriced: false,
      excludedIntentCount: 0,
    },
    ...overrides,
  });
  setups.push(setup);
  const app = await insightsApp(setup);
  apps.push(app);
  return { setup, app };
}

const dataOf = (body: { data?: unknown }): ValueInsightsData => body.data as ValueInsightsData;

describe('U23 GET /value/insights (C40)', () => {
  it('answers the five bundles with every required field and the existing meta (NFR6.238)', async () => {
    const { app } = await world();
    const answer = await call(app, INSIGHTS);
    expect(answer.status).toBe(200);
    const data = dataOf(answer.body);
    expect(Object.keys(data)).toEqual([...VALUE_INSIGHTS_REQUIRED_FIELDS.ValueInsightsData]);
    expect(Object.keys(data.leverage)).toContain('available');
    expect(data.lead.fragments).toHaveLength(5);
    expect(data.assurance.items).toHaveLength(4);
    expect(answer.body.meta).toMatchObject({
      dataMode: 'real',
      snapshotId: 'snap-u23',
      partial: false,
    });
    expect(answer.body.meta?.readAt).toBeTypeOf('string');
  });

  it('computes the organization scope from the hero window and the cumulative figures', async () => {
    const { app } = await world();
    const data = dataOf((await call(app, INSIGHTS)).body);
    // Leverage: the hero's 8-week hours, and the delta against the previous window.
    expect(data.leverage.humanHours).toBe(155);
    expect(data.leverage.multiplier).toBeCloseTo(561 / 155, 10);
    expect(data.leverage.delta?.state).toBe('up');
    // Scale: one complete intent, two units whose every run was approved.
    expect(data.scale.completedIntents).toBe(1);
    expect(data.scale.completedUnits).toBe(2);
    expect(data.scale.topFr).toEqual({ met: 3, total: 4 });
    expect(data.scale.nfrMet).toBe(12);
    // Lead: two people over both intents, the hero's human decisions, the period cost.
    const fragment = (key: string) => data.lead.fragments.find((f) => f.key === key)!;
    expect(fragment('people').raw).toBe(2);
    expect(fragment('decisions').raw).toBe(907);
    expect(fragment('decisions').note).toBe('partial-trace');
    expect(fragment('cost').raw).toBe(297_616);
    // Assurance: the hero trace rate, one named approver of two gate approvals.
    const item = (key: string) => data.assurance.items.find((i) => i.key === key)!;
    expect(item('decision-trace')).toMatchObject({ numerator: 900, denominator: 907 });
    expect(item('named-approver')).toMatchObject({ numerator: 1, denominator: 2 });
    expect(item('finding-disposition')).toMatchObject({ numerator: 1, denominator: 1 });
    expect(item('chain-link')).toMatchObject({ numerator: 3, denominator: 4 });
  });

  it('computes an intent scope from that intent alone and leaves the delta out (BR217.5, BR216.3)', async () => {
    const { app, setup } = await world();
    const answer = await call(app, `${INSIGHTS}?intentKey=${encodeURIComponent(INTENT_TWO)}`);
    expect(answer.status).toBe(200);
    const data = dataOf(answer.body);
    expect(data.leverage.humanHours).toBe(10);
    expect(data.leverage.multiplier).toBe(4);
    expect(data.leverage.delta).toBeUndefined();
    expect(data.scale.completedIntents).toBe(0);
    expect(data.scale.completedUnits).toBe(1);
    // That intent has no trace records, so the FR and NFR pieces are absent (BR212.2).
    expect(data.scale.topFr).toBeUndefined();
    expect(data.assurance.items.find((i) => i.key === 'chain-link')?.available).toBe(false);
    // The intent scope reads no core-metric window at all.
    expect(setup.doors.calls.core).toBe(0);
  });

  it('answers 404 for an intent key this snapshot does not carry (NFR6.236)', async () => {
    const { app, setup } = await world();
    const answer = await call(app, `${INSIGHTS}?intentKey=github.com/x/y/default/999999-none`);
    expect(answer.status).toBe(404);
    expect(answer.body.error?.code).toBe('NOT_FOUND');
    expect(answer.body.data).toBeUndefined();
    // Nothing was read: the key is refused before any door (NFR1.235).
    expect(setup.doors.calls.decisions).toBe(0);
    expect(setup.doors.calls.trace).toBe(0);
  });

  it('answers 409 READ_IN_PROGRESS when the snapshot keeps changing (BR217.2, NFR6.233)', async () => {
    let n = 0;
    const { app, setup } = await world({
      afterAwait: (door) => {
        if (door === 'decisions') {
          n += 1;
          setup.store.set(restamp(setup.store.get(), `snap-u23-${n}`));
        }
      },
    });
    const answer = await call(app, INSIGHTS);
    expect(answer.status).toBe(409);
    expect(answer.body.error?.code).toBe('READ_IN_PROGRESS');
    expect(setup.doors.calls.decisions).toBe(5);
  });

  it('reads each door exactly once per computed answer and reuses the slot (BR217.1, NFR1.234)', async () => {
    const { app, setup } = await world();
    await call(app, INSIGHTS);
    expect(setup.doors.calls).toEqual({
      decisions: 1,
      core: 1,
      cost: 1,
      directory: 1,
      trace: 1,
    });
    const again = await call(app, INSIGHTS);
    expect(again.status).toBe(200);
    expect(setup.insights.builds).toBe(1);
    // Review R-01: a hit reads only the U4 view (its mappingVersion is a key component); the
    // four other doors are not read again.
    expect(setup.doors.calls).toEqual({
      decisions: 2,
      core: 1,
      cost: 1,
      directory: 1,
      trace: 1,
    });
  });

  it('computes again after a person mapping change or a hero week boundary (BR217.1, review R-01)', async () => {
    let version = 1;
    let week = '2026-11-09';
    const { app, setup } = await world({
      mappingVersion: () => version,
      weekStart: () => week,
    });
    await call(app, INSIGHTS);
    await call(app, INSIGHTS);
    expect(setup.insights.builds).toBe(1);
    version = 2;
    await call(app, INSIGHTS);
    expect(setup.insights.builds).toBe(2);
    week = '2026-11-16';
    await call(app, INSIGHTS);
    expect(setup.insights.builds).toBe(3);
    // The intent scope's key has no week: a week boundary alone keeps its slot.
    const url = `${INSIGHTS}?intentKey=${encodeURIComponent(INTENT_ONE)}`;
    await call(app, url);
    week = '2026-11-23';
    await call(app, url);
    expect(setup.insights.builds).toBe(4);
  });

  it('computes again after the snapshot or the baseline changed (BR217.1)', async () => {
    const { app, setup } = await world();
    await call(app, INSIGHTS);
    setup.store.set(restamp(setup.store.get(), 'snap-u23-next'));
    await call(app, INSIGHTS);
    expect(setup.insights.builds).toBe(2);
    await setup.baseline.save('real', { hourlyRate: 100, currency: 'USD', hoursPerTopFr: 10 });
    await call(app, INSIGHTS);
    expect(setup.insights.builds).toBe(3);
  });

  it('says no-store on every answer of both paths (NFR5.232)', async () => {
    const { app } = await world();
    for (const url of [INSIGHTS, BASELINE]) {
      expect((await call(app, url)).headers['cache-control']).toBe('no-store');
    }
    const saved = await call(app, BASELINE, {
      method: 'PUT',
      payload: { hourlyRate: 150, currency: 'USD', hoursPerTopFr: 40 },
    });
    expect(saved.headers['cache-control']).toBe('no-store');
    const refused = await call(app, BASELINE, {
      method: 'PUT',
      payload: { hourlyRate: 0, currency: 'USD', hoursPerTopFr: 40 },
    });
    expect(refused.headers['cache-control']).toBe('no-store');
  });

  it('refuses an unknown query name and an over-long key (NFR2.232)', async () => {
    const { app } = await world();
    expect((await call(app, `${INSIGHTS}?scope=org`)).status).toBe(400);
    expect((await call(app, `${INSIGHTS}?intentKey=`)).status).toBe(400);
    expect((await call(app, `${BASELINE}?intentKey=x`)).status).toBe(400);
    const long = `${INSIGHTS}?intentKey=${'k'.repeat(5000)}`;
    expect((await call(app, long)).status).toBe(400);
  });

  it('carries only numbers, enum values and ISO texts - no person and no record text (BR217.3)', async () => {
    const { app } = await world();
    const answer = await call(app, INSIGHTS);
    expect(answer.text).not.toContain('Kim Minji');
    expect(answer.text).not.toContain('p-one');
    expect(answer.text).not.toContain('Fix requested');
    expect(answer.text).not.toContain('demo-real');
  });

  it('answers the empty-scope shape instead of an error (NFR6.231, NFR6.235, BR214.5)', async () => {
    const setupOptions = {
      aggregates: new Map(),
      runs: [],
      events: [],
      intents: [],
      traceRows: [],
      cost: null,
      core: coreMetrics({
        current: { humanHours: 0, totalHours: 0, traced: 0, human: 0 },
        previous: { humanHours: 0, totalHours: 0, traced: 0, human: 0 },
      }),
    };
    const { app } = await world(setupOptions);
    const answer = await call(app, INSIGHTS);
    expect(answer.status).toBe(200);
    const data = dataOf(answer.body);
    expect(data.leverage).toEqual({ available: false });
    expect(data.scale).toEqual({ completedIntents: 0, completedUnits: 0 });
    // Review R-08: 0 active people drops that fragment too, so all five are unavailable.
    expect(data.lead.fragments.find((f) => f.key === 'people')).toEqual({
      key: 'people',
      available: false,
    });
    expect(data.lead.fragments).toHaveLength(5);
    expect(data.lead.fragments.every((f) => f.available === false)).toBe(true);
    expect(data.assurance.items.every((i) => i.available === false)).toBe(true);
    expect(data.savings).toEqual({ state: 'unset' });
  });

  it('logs counts and times only, never a query value or a figure (NFR2.235)', async () => {
    const { app, setup } = await world();
    await call(app, `${INSIGHTS}?intentKey=${encodeURIComponent(INTENT_ONE)}`);
    const built = setup.log.lines().filter((l) => l.event === 'insights-built');
    expect(built).toHaveLength(1);
    expect(built[0]).toMatchObject({ scope: 'intent', cached: false });
    const text = JSON.stringify(setup.log.lines());
    expect(text).not.toContain(INTENT_ONE);
    expect(text).not.toContain('297616');
  });
});

describe('U23 GET and PUT /value/baseline (C41)', () => {
  it('answers unset in real mode and the sample default in demo mode (BR213.6)', async () => {
    const { app } = await world();
    const real = await call(app, BASELINE);
    expect(real.status).toBe(200);
    expect(real.body.data).toEqual({ set: false });
    const { app: demoApp } = await world({ snapshot: twoIntentSnapshot({ dataMode: 'demo' }) });
    const demo = await call(demoApp, BASELINE);
    expect((demo.body.data as BaselineData).set).toBe(true);
    expect((demo.body.data as BaselineData).hourlyRate).toBeGreaterThan(0);
  });

  it('saves the three values and answers them back with an updatedAt', async () => {
    const { app } = await world();
    const saved = await call(app, BASELINE, {
      method: 'PUT',
      payload: { hourlyRate: 150, currency: 'USD', hoursPerTopFr: 40 },
    });
    expect(saved.status).toBe(200);
    expect(saved.body.data).toMatchObject({ set: true, hourlyRate: 150, currency: 'USD' });
    expect((saved.body.data as BaselineData).updatedAt).toBe('2026-11-10T01:00:00.000Z');
    expect((await call(app, BASELINE)).body.data).toEqual(saved.body.data);
  });

  it('turns a saved baseline into an estimated saving at once (BR213.1, BR217.1)', async () => {
    const { app } = await world();
    expect(dataOf((await call(app, INSIGHTS)).body).savings.state).toBe('unset');
    await call(app, BASELINE, {
      method: 'PUT',
      payload: { hourlyRate: 150, currency: 'USD', hoursPerTopFr: 40 },
    });
    const savings = dataOf((await call(app, INSIGHTS)).body).savings;
    // 3 top FRs met x 40 h - 30 h cumulative human time = 90 h; x 150 x 100 = 1,350,000 cents.
    expect(savings.state).toBe('estimated');
    expect(savings.amountCents).toBe(1_350_000);
    expect(savings.basis?.at(-1)?.labelKey).toBe('savings.scope.cumulative');
  });

  it('answers currency-mismatch for a KRW baseline (AC2.1.4)', async () => {
    const { app } = await world();
    await call(app, BASELINE, {
      method: 'PUT',
      payload: { hourlyRate: 90000, currency: 'KRW', hoursPerTopFr: 40 },
    });
    expect(dataOf((await call(app, INSIGHTS)).body).savings).toEqual({
      state: 'currency-mismatch',
      currency: 'KRW',
    });
  });

  it('refuses a value with 400 and one reason per field (AC2.1.2, BR213.4)', async () => {
    const { app } = await world();
    const answer = await call(app, BASELINE, {
      method: 'PUT',
      payload: { hourlyRate: 0, currency: 'USD', hoursPerTopFr: -2 },
    });
    expect(answer.status).toBe(400);
    expect(answer.body.error?.code).toBe('INVALID_INPUT');
    expect(answer.body.error?.details?.fields).toEqual([
      { field: 'hourlyRate', reason: 'not-positive' },
      { field: 'hoursPerTopFr', reason: 'not-positive' },
    ]);
    expect((await call(app, BASELINE)).body.data).toEqual({ set: false });
  });

  it('refuses an unknown field, a wrong type and a currency outside the list (NFR2.232)', async () => {
    const { app } = await world();
    const extra = await call(app, BASELINE, {
      method: 'PUT',
      payload: { hourlyRate: 150, currency: 'USD', hoursPerTopFr: 40, note: 'x' },
    });
    expect(extra.status).toBe(400);
    const typed = await call(app, BASELINE, {
      method: 'PUT',
      payload: { hourlyRate: '150', currency: 'USD', hoursPerTopFr: 40 },
    });
    expect(typed.status).toBe(400);
    const currency = await call(app, BASELINE, {
      method: 'PUT',
      payload: { hourlyRate: 150, currency: 'EUR', hoursPerTopFr: 40 },
    });
    expect(currency.status).toBe(400);
    const missing = await call(app, BASELINE, {
      method: 'PUT',
      payload: { hourlyRate: 150, currency: 'USD' },
    });
    expect(missing.status).toBe(400);
  });

  it('reports a shape violation as the fixed field body with reason invalid, never the sent name (review R-05)', async () => {
    const { app } = await world();
    const answer = await call(app, BASELINE, {
      method: 'PUT',
      payload: { hourlyRate: 150, currency: 'USD', hoursPerTopFr: 40, secretNote7: 'x' },
    });
    expect(answer.status).toBe(400);
    expect(answer.body.error?.code).toBe('INVALID_INPUT');
    expect(answer.body.error?.details?.fields).toEqual([{ field: 'body', reason: 'invalid' }]);
    expect(answer.text).not.toContain('secretNote7');
    const query = await call(app, `${INSIGHTS}?secretNote7=1`);
    expect(query.body.error?.details?.fields).toEqual([{ field: 'query', reason: 'invalid' }]);
    expect(query.text).not.toContain('secretNote7');
  });

  it('logs the refused field names only, never the values sent (NFR2.236)', async () => {
    const { app, setup } = await world();
    await call(app, BASELINE, {
      method: 'PUT',
      payload: { hourlyRate: 0, currency: 'EUR', hoursPerTopFr: 7 },
    });
    const line = setup.log.lines().find((l) => l.event === 'baseline-rejected');
    expect(line).toMatchObject({ fields: ['hourlyRate', 'currency'] });
    expect(JSON.stringify(line)).not.toContain('EUR');
  });

  it('refuses a wrong Host, a missing Origin, a wrong content-type and a large body (NFR2.231)', async () => {
    const { app } = await world();
    const host = await call(app, BASELINE, { headers: { host: 'example.com' } });
    expect(host.status).toBe(403);
    const origin = await call(app, BASELINE, {
      method: 'PUT',
      payload: { hourlyRate: 150, currency: 'USD', hoursPerTopFr: 40 },
      omitOrigin: true,
    });
    expect(origin.status).toBe(403);
    expect(origin.body.error?.code).toBe('FORBIDDEN_ORIGIN');
    const contentType = await call(app, BASELINE, {
      method: 'PUT',
      raw: 'hourlyRate=150',
      contentType: 'application/x-www-form-urlencoded',
    });
    expect(contentType.status).toBe(415);
    const big = await call(app, BASELINE, {
      method: 'PUT',
      raw: JSON.stringify({ hourlyRate: 150, currency: 'USD', pad: 'x'.repeat(70 * 1024) }),
    });
    expect(big.status).toBe(413);
    expect((await call(app, BASELINE)).body.data).toEqual({ set: false });
  });

  it('leaves the data folder and the record sources untouched while reading (NFR5.231, NFR5.232)', async () => {
    const { app, setup } = await world();
    const before = readdirSync(setup.double.dataDir).sort();
    await call(app, INSIGHTS);
    await call(app, BASELINE);
    await call(app, `${INSIGHTS}?intentKey=${encodeURIComponent(INTENT_ONE)}`);
    expect(readdirSync(setup.double.dataDir).sort()).toEqual(before);
    // The reads asked for no source at all: the doors hold every value (NFR1.235).
    expect(setup.store.get().sources.every((s) => s.status === 'ok')).toBe(true);
  });
});
