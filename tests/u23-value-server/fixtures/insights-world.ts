// U23 scale world (performance-design.md "측정 설계", NFR1.238): the EXISTING 2,000-intent hero
// fixture (tests/u12-dashboard-hero/fixtures/hero-world.ts - 40,000 stage runs and 100,000
// decision events, all made up with a fixed seed) wired to this unit's five doors:
//   - U8 is the REAL ValueMetrics, so the measured request pays its two real 8-week
//     computations over all 140,000 items (BR211.2, BR216.2);
//   - U4, U5, U3 and U9 are doubles that answer from state prepared in beforeAll, the way
//     those units answer from a slot an earlier request already built (NFR1.235: no record
//     folder is read and the snapshot is never read again);
//   - the baseline is the REAL U2 section window on a temporary app data folder.
// What the measured span therefore contains is this unit's own work: the baseline section
// read, U8's core-metric computation, the aggregate and trace sums, the completed-unit pass,
// the assurance pass over every event and the answer serialization.
import type { FastifyInstance } from 'fastify';
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { aggregateOf } from '../../../src/server/u4-decisions-time/index.ts';
import type { Timeline } from '../../../src/server/u4-decisions-time/index.ts';
import { ValueMetrics } from '../../../src/server/u8-reports-analytics/value-metrics/index.ts';
import {
  BaselineStore,
  ValueInsights,
  type InsightsAggregate,
  type InsightsRun,
} from '../../../src/server/u10-value-insights/index.ts';
import { u10Routes } from '../../../src/server/u10-value-insights/routes.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  openSettingsDouble,
  type SettingsDouble,
} from '../../u3-hierarchy-people/fixtures/settings-double.ts';
import { mutableStore } from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import { heroDoors, NOW, TZ } from '../../u12-dashboard-hero/fixtures/hero-doors.ts';
import { heroWorld, type HeroWorld } from '../../u12-dashboard-hero/fixtures/hero-world.ts';
import { alphaSnapshot } from '../../u8-reports-analytics/fixtures/u8-setup.ts';

export { NOW, TZ };

export interface InsightsWorld {
  readonly world: HeroWorld;
  readonly store: ReturnType<typeof mutableStore>;
  readonly insights: ValueInsights;
  readonly baseline: BaselineStore;
  readonly double: SettingsDouble;
  readonly app: FastifyInstance;
  /** The intent keys of the world, in order (the perf and memory tests read the first ones). */
  readonly intentKeys: readonly string[];
  readonly snapshot: Snapshot;
  cleanup(): Promise<void>;
}

/** One snapshot that carries all 2,000 made-up intent keys of the world. */
function snapshotOfWorld(world: HeroWorld): Snapshot {
  const base = alphaSnapshot([], { snapshotId: 'snap-u23-scale', dataMode: 'real' });
  const intents = world.intentKeys.map((intentKey) => ({
    intentKey,
    spaceKey: 'github.com/demo-scale/p0/default',
    label: intentKey.split('/').pop() as string,
    scope: 'feature',
    status: 'complete',
    currentStage: 'code-generation',
    startedAt: '2026-09-21T00:00:00.000Z',
    harness: 'claude' as const,
    projectKey: 'github.com/demo-scale/p0',
    orgKey: 'github.com/demo-scale',
    orgName: 'demo-scale',
    projectName: 'p0',
    spaceName: 'default',
    phaseProgress: {},
  }));
  const intentByKey: Record<string, (typeof intents)[number]> = {};
  for (const i of intents) intentByKey[i.intentKey] = i;
  return Object.freeze({
    ...base,
    intents,
    index: { ...base.index, intentByKey },
  }) as unknown as Snapshot;
}

/** Runs and events per intent, and the U4 sums of each - built once, outside the measurement. */
function prepare(world: HeroWorld) {
  const runsByIntent = new Map<string, StageRun[]>();
  const eventsByIntent = new Map<string, DecisionEvent[]>();
  for (const run of world.runs) {
    const list = runsByIntent.get(run.intentKey);
    if (list) list.push(run);
    else runsByIntent.set(run.intentKey, [run]);
  }
  for (const e of world.events) {
    const list = eventsByIntent.get(e.intentKey);
    if (list) list.push(e);
    else eventsByIntent.set(e.intentKey, [e]);
  }
  const aggregates = new Map<string, InsightsAggregate>();
  for (const intentKey of world.intentKeys) {
    const timeline = {
      intentKey,
      runs: runsByIntent.get(intentKey) ?? [],
      events: eventsByIntent.get(intentKey) ?? [],
    } as unknown as Timeline;
    aggregates.set(intentKey, aggregateOf(timeline, NOW));
  }
  return { runsByIntent, eventsByIntent, aggregates };
}

const gauge = (numerator: number, denominator: number) => ({
  numerator,
  denominator,
  notApplicable: 0,
  cannotJudge: 0,
  inProgress: 0,
  broken: 0,
});

export async function insightsWorld(world: HeroWorld): Promise<InsightsWorld> {
  const snapshot = snapshotOfWorld(world);
  const store = mutableStore(snapshot);
  const log = memoryLogger('warn');
  const double = await openSettingsDouble({ level: 'warn' });
  const prepared = prepare(world);
  // The real U8 over the hero doors: coreMetrics() computes both windows for real.
  const hero = heroDoors(store, { runs: world.runs, events: world.events, hasCostEver: true });
  const core = new ValueMetrics({
    store,
    decisions: hero.decisions,
    cost: hero.cost,
    timeZone: TZ,
    logger: log.logger,
    now: () => NOW,
  });
  // U9's list summary as its idle build leaves it: one row per intent with full gauges.
  const traceRows = world.intentKeys.map((intentKey) => ({
    intentKey,
    hasTrace: true,
    topFr: gauge(3, 4),
    subFr: gauge(8, 10),
    nfrMet: {
      numerator: 12,
      denominator: 14,
      notMet: 1,
      unverified: 1,
      notApplicable: 0,
      unknown: 0,
    },
  }));
  const pick = <T extends { intentKey: string }>(
    byIntent: ReadonlyMap<string, T[]>,
    all: readonly T[],
    keys?: Iterable<string>,
  ): readonly T[] => {
    if (keys === undefined) return all;
    const out: T[] = [];
    for (const key of keys) for (const item of byIntent.get(key) ?? []) out.push(item);
    return out;
  };
  const baseline = new BaselineStore({ settings: double.settings, now: () => NOW });
  const insights = new ValueInsights({
    store,
    decisions: {
      view: async () => ({
        snapshotId: store.get().snapshotId,
        mappingVersion: 1,
        hasIntent: (intentKey: string) => prepared.aggregates.has(intentKey),
        aggregate: (intentKey: string) => prepared.aggregates.get(intentKey) ?? null,
        full: () => ({ aggregates: prepared.aggregates }),
        scopeRuns: (keys?: Iterable<string>) =>
          pick<StageRun & InsightsRun>(
            prepared.runsByIntent as ReadonlyMap<string, (StageRun & InsightsRun)[]>,
            world.runs as readonly (StageRun & InsightsRun)[],
            keys,
          ),
        scopeEvents: (keys?: Iterable<string>) => pick(prepared.eventsByIntent, world.events, keys),
      }),
    },
    cost: {
      summary: async () => ({
        summary: {
          totalCents: 297_616,
          hasCostEver: true,
          hasUnpriced: true,
          excludedIntentCount: 3,
        },
        view: { snapshot: { snapshotId: store.get().snapshotId } },
      }),
    },
    directory: {
      listIntents: async () =>
        snapshot.intents.map((i) => ({ intentKey: i.intentKey, status: i.status })),
    },
    core,
    trace: {
      list: async () => ({ rows: traceRows, snapshot: { snapshotId: store.get().snapshotId } }),
    },
    baseline,
    logger: log.logger,
    now: () => NOW,
  });
  const app = await createApp({
    // The same port the Host allow list of the shared `call` helper uses.
    port: 4790,
    logger: log.logger,
    routes: [{ plugin: u10Routes, options: { insights, logger: log.logger } }],
  });
  return {
    world,
    store,
    insights,
    baseline,
    double,
    app,
    intentKeys: world.intentKeys,
    snapshot,
    cleanup: async () => {
      await app.close();
      double.cleanup();
    },
  };
}

export { heroWorld };
export type { HeroWorld };
