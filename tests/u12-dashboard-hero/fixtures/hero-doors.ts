// U12 test doubles (unit-test-instructions.md "대역과 시험 데이터"): the two doors ValueMetrics
// reads (logical-components.md section 4 - HeroDecisionsDoor, HeroCostDoor) over a swappable
// store, and a ValueMetrics over them with the clock and time zone injected. Made-up values.
import type { FastifyInstance } from 'fastify';
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { u8Routes } from '../../../src/server/u8-reports-analytics/routes.ts';
import {
  ValueMetrics,
  type HeroCostDoor,
  type HeroDecisionsDoor,
} from '../../../src/server/u8-reports-analytics/value-metrics/index.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  alphaSnapshot,
  mutableStore,
  u8Double,
} from '../../u8-reports-analytics/fixtures/u8-setup.ts';

export {
  event,
  question,
  approval,
  rejection,
  run,
} from '../../u4-decisions-time/fixtures/time-inputs.ts';

/** The server time zone of most U12 tests. */
export const TZ = 'Asia/Seoul';
/** 2026-11-04 (Wednesday) 12:00 in Seoul: the tests' "now". */
export const NOW = Date.parse('2026-11-04T03:00:00Z');
export const HOUR = 3_600_000;
/** The eight Seoul weeks at NOW, oldest first. */
export const WEEK_STARTS = [
  '2026-09-14',
  '2026-09-21',
  '2026-09-28',
  '2026-10-05',
  '2026-10-12',
  '2026-10-19',
  '2026-10-26',
  '2026-11-02',
] as const;

export interface DoorCalls {
  decisions: number;
  cost: number;
  scopeRuns: number;
  /** The weekStarts of each weekly() call. */
  weekly: string[][];
}

export interface HeroDoorOptions {
  readonly runs?: readonly StageRun[];
  readonly events?: readonly DecisionEvent[];
  /** Mapping version the U4 slot claims (default 1). */
  readonly mappingVersion?: () => number;
  /** Known cents per weekStart (missing = 0). */
  readonly cents?: Readonly<Record<string, number>>;
  /** Unpriced stages per weekStart (missing = 0). */
  readonly unknown?: Readonly<Record<string, number>>;
  readonly hasCostEver?: boolean;
  /** Computes the weekly answer itself (scale tests: the real U5 weekly sums). */
  readonly costOf?: (
    weekStarts: readonly string[],
    lastDay: string,
  ) => Omit<Awaited<ReturnType<HeroCostDoor['weekly']>>, 'snapshotId'>;
  /** The snapshot id each door claims (default the store's current one). */
  readonly decisionsIdOf?: () => string;
  readonly costIdOf?: () => string;
  /** Called after each door's await (to swap the snapshot in the middle of a request). */
  readonly afterAwait?: (door: 'decisions' | 'cost') => void;
  /** Called when the slot's runs are read (after the snapshot comparison). */
  readonly onScopeRuns?: () => void;
  /** Replaces the slot's events (a throwing one for the cache tests). */
  readonly scopeEvents?: () => readonly DecisionEvent[];
}

export interface HeroDoors {
  readonly decisions: HeroDecisionsDoor;
  readonly cost: HeroCostDoor;
  readonly calls: DoorCalls;
}

export function heroDoors(store: { get(): Snapshot }, options: HeroDoorOptions = {}): HeroDoors {
  const calls: DoorCalls = { decisions: 0, cost: 0, scopeRuns: 0, weekly: [] };
  const runs = options.runs ?? [];
  const events = options.events ?? [];
  return {
    calls,
    decisions: {
      async view() {
        const snapshotId = options.decisionsIdOf?.() ?? store.get().snapshotId;
        const mappingVersion = options.mappingVersion?.() ?? 1;
        calls.decisions += 1;
        options.afterAwait?.('decisions');
        return {
          snapshotId,
          mappingVersion,
          scopeRuns: () => {
            calls.scopeRuns += 1;
            options.onScopeRuns?.();
            return runs;
          },
          scopeEvents: options.scopeEvents ?? (() => events),
        };
      },
    },
    cost: {
      async weekly(weekStarts, lastDay) {
        const snapshotId = options.costIdOf?.() ?? store.get().snapshotId;
        calls.cost += 1;
        calls.weekly.push([...weekStarts]);
        options.afterAwait?.('cost');
        if (options.costOf) return { snapshotId, ...options.costOf(weekStarts, lastDay) };
        return {
          snapshotId,
          hasCostEver: options.hasCostEver ?? false,
          weeks: weekStarts.map((weekStart) => ({
            weekStart,
            usdCents: options.cents?.[weekStart] ?? 0,
            knownCount: options.cents?.[weekStart] ? 1 : 0,
            unknownCount: options.unknown?.[weekStart] ?? 0,
          })),
        };
      },
    },
  };
}

export interface HeroSetup {
  readonly store: ReturnType<typeof mutableStore>;
  readonly metrics: ValueMetrics;
  readonly doors: HeroDoors;
  readonly log: MemoryLog;
}

/** ValueMetrics over the doubles (Seoul and NOW unless given). */
export function heroSetup(
  options: HeroDoorOptions & {
    snapshot?: Snapshot;
    timeZone?: string;
    now?: () => number;
    slowMs?: number;
  } = {},
): HeroSetup {
  const store = mutableStore(options.snapshot ?? alphaSnapshot([], { snapshotId: 'hero-1' }));
  const log = memoryLogger('debug');
  const doors = heroDoors(store, options);
  const metrics = new ValueMetrics({
    store,
    decisions: doors.decisions,
    cost: doors.cost,
    timeZone: options.timeZone ?? TZ,
    logger: log.logger,
    now: options.now ?? (() => NOW),
    ...(options.slowMs !== undefined ? { slowMs: options.slowMs } : {}),
  });
  return { store, metrics, doors, log };
}

/** A Fastify app with the U8 routes: the reports over the U8 doubles, the hero over these. */
export async function heroApp(setup: HeroSetup): Promise<FastifyInstance> {
  const reports = u8Double(setup.store.get(), { timeZone: setup.metrics.timeZone }).reports;
  return createApp({
    port: 4780,
    logger: setup.log.logger,
    routes: [
      { plugin: u8Routes, options: { reports, hero: setup.metrics, logger: setup.log.logger } },
    ],
  });
}

/** The same snapshot under another id. */
export const restamp = (s: Snapshot, snapshotId: string): Snapshot =>
  Object.freeze({ ...s, snapshotId });
