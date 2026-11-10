// U23 cache key against the hero (BR211.2, BR215.1, BR217.1; review R-01). The REAL U8
// ValueMetrics answers both the hero numbers and U23's core-metric door over the same U4 slot,
// and after each change that needs no new snapshot - a person mapping change and a hero week
// boundary - the U23 answer must equal the hero's again instead of coming from an old slot.
// Every value here is made up (NFR4.231).
import { afterEach, describe, expect, it } from 'vitest';
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import { ValueMetrics } from '../../../src/server/u8-reports-analytics/value-metrics/index.ts';
import { BaselineStore, ValueInsights } from '../../../src/server/u10-value-insights/index.ts';
import {
  openSettingsDouble,
  type SettingsDouble,
} from '../../u3-hierarchy-people/fixtures/settings-double.ts';
import { heroDoors, NOW, TZ } from '../../u12-dashboard-hero/fixtures/hero-doors.ts';
import { doors, event, mutableStore, run, twoIntentSnapshot } from '../fixtures/insights-doors.ts';

const DAY = 24 * 3_600_000;

const doubles: SettingsDouble[] = [];
afterEach(() => {
  for (const d of doubles.splice(0)) d.cleanup();
});

/** Two approved runs with a human wait each: one in the oldest hero week, one in a later one. */
const RUNS: readonly StageRun[] = [
  run({
    stageRunId: 'r-old',
    intentKey: 'k',
    startedAt: '2026-09-15T00:00:00.000Z',
    completedAt: '2026-09-15T10:00:00.000Z',
    outcome: 'approved',
    waitIntervals: [
      { start: '2026-09-15T06:00:00.000Z', end: '2026-09-15T10:00:00.000Z', closedBy: null },
    ],
  }),
  run({
    stageRunId: 'r-new',
    intentKey: 'k',
    startedAt: '2026-10-20T00:00:00.000Z',
    completedAt: '2026-10-20T08:00:00.000Z',
    outcome: 'approved',
    waitIntervals: [
      { start: '2026-10-20T07:00:00.000Z', end: '2026-10-20T08:00:00.000Z', closedBy: null },
    ],
  }),
];

const approval = (eventId: string, personId: string | null): DecisionEvent =>
  event({
    eventId,
    occurredAt: '2026-10-20T08:00:00.000Z',
    intentKey: 'k',
    stageRunId: 'r-new',
    kind: 'approved',
    subkind: 'gate',
    letter: 'A',
    personKey: personId ?? 'unresolved:c0ffee000001',
    personId,
    personBasis: personId === null ? 'unresolved' : 'mapping',
  });

async function both() {
  const state = {
    version: 1,
    events: [approval('e1', 'p-000000000001'), approval('e2', 'p-000000000002')],
    now: NOW,
  };
  const store = mutableStore(twoIntentSnapshot());
  const hero = heroDoors(store, {
    runs: RUNS,
    scopeEvents: () => state.events,
    mappingVersion: () => state.version,
  });
  const core = new ValueMetrics({
    store,
    decisions: hero.decisions,
    cost: hero.cost,
    timeZone: TZ,
    now: () => state.now,
  });
  const rest = doors(store);
  const double = await openSettingsDouble({ level: 'warn' });
  doubles.push(double);
  const insights = new ValueInsights({
    store,
    decisions: {
      view: async () => ({
        snapshotId: store.get().snapshotId,
        mappingVersion: state.version,
        hasIntent: () => false,
        aggregate: () => null,
        full: () => ({ aggregates: new Map() }),
        scopeRuns: () => RUNS,
        scopeEvents: () => state.events,
      }),
    },
    cost: rest.cost,
    directory: rest.directory,
    core,
    trace: rest.trace,
    baseline: new BaselineStore({ settings: double.settings, now: () => state.now }),
    now: () => state.now,
  });
  /** The hero's human-share hours and trace-rate counts, and U23's same four numbers. */
  const read = async () => {
    const heroData = (await core.hero(state.now)).data;
    const share = heroData.metrics.find((m) => m.kind === 'human-share')!;
    const trace = heroData.metrics.find((m) => m.kind === 'trace-rate')!;
    const data = (await insights.insights(null)).data;
    const item = data.assurance.items.find((i) => i.key === 'decision-trace')!;
    return {
      hero: {
        humanHours: share.numerator,
        totalHours: share.denominator,
        traced: trace.numerator,
        human: trace.denominator,
      },
      u23: {
        humanHours: data.leverage.humanHours ?? null,
        totalHours: data.leverage.totalHours ?? null,
        traced: item.numerator ?? null,
        human: item.denominator ?? null,
      },
    };
  };
  return { state, insights, read };
}

describe('U23 and the hero stay equal without a new snapshot (BR217.1, review R-01)', () => {
  it('follows a person mapping change: the decision trace rate moves with the hero', async () => {
    const { state, insights, read } = await both();
    const before = await read();
    expect(before.u23).toEqual(before.hero);
    expect(before.u23.traced).toBe(2);
    // U3 re-links a person: the same snapshot, a new mapping version, one approver unresolved.
    state.version = 2;
    state.events = [approval('e1', 'p-000000000001'), approval('e2', null)];
    const after = await read();
    expect(after.hero.traced).toBe(1);
    expect(after.u23).toEqual(after.hero);
    expect(insights.builds).toBe(2);
  });

  it('follows a hero week boundary: the 8-week window moves with the hero', async () => {
    const { state, insights, read } = await both();
    const before = await read();
    expect(before.u23).toEqual(before.hero);
    // One week later the oldest week (with the r-old run) leaves the 8-week window.
    state.now = NOW + 7 * DAY;
    const after = await read();
    expect(after.hero.humanHours).not.toBe(before.hero.humanHours);
    expect(after.u23).toEqual(after.hero);
    expect(insights.builds).toBe(2);
  });

  it('keeps its slot inside the same week and the same mapping version', async () => {
    const { state, insights, read } = await both();
    await read();
    state.now = NOW + 60_000;
    const again = await read();
    expect(again.u23).toEqual(again.hero);
    expect(insights.builds).toBe(1);
  });
});
