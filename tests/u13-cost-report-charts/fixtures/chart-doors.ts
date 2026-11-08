// U13 test doubles (unit-test-instructions.md): the U4, U5 and U3 doors trend() and activity()
// read, over a swappable store, with ReportsAnalytics and ValueMetrics built on the same doors
// and one AuditTimeSlot (as createU8 does), so a trend can be compared with /reports/summary of
// the same period. The clock is a value the test moves. Made-up values only.
import type { FastifyInstance } from 'fastify';
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { AuditTimeSlot } from '../../../src/server/u8-reports-analytics/calc/inputs.ts';
import {
  ReportsAnalytics,
  type TimelineRead,
} from '../../../src/server/u8-reports-analytics/index.ts';
import { u8Routes } from '../../../src/server/u8-reports-analytics/routes.ts';
import type { TrendCost } from '../../../src/server/u8-reports-analytics/value-metrics/trend.ts';
import { ValueMetrics } from '../../../src/server/u8-reports-analytics/value-metrics/index.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  ALPHA_LISTING,
  EMPTY_JUDGEMENT,
  mutableStore,
} from '../../u8-reports-analytics/fixtures/u8-setup.ts';

/** A zero org-level cost in cents with the hasUnpriced flag trend() reads. */
export const NO_TREND_COST: TrendCost = {
  totalCents: 0,
  excludedIntentCount: 0,
  hasCostEver: false,
  hasUnpriced: false,
  rows: [],
};

export interface ChartCalls {
  decisions: number;
  cost: number;
  directory: number;
}

export interface ChartDoorOptions {
  readonly timelines?: ReadonlyMap<string, TimelineRead>;
  readonly runs?: readonly StageRun[];
  readonly events?: readonly DecisionEvent[];
  /** The cents of a period (default: no cost). */
  readonly costOf?: (from: string, to: string) => TrendCost;
  /** The snapshot id the U4 and U5 doors claim (default the store's). */
  readonly snapshotIdOf?: () => string;
  /** Called after each door's await (swaps the snapshot in the middle of a request). */
  readonly afterAwait?: (door: keyof ChartCalls) => void;
  readonly timeZone?: string;
  readonly reportPeriod?: { from: string; to: string } | null;
}

export interface ChartSetup {
  readonly store: ReturnType<typeof mutableStore>;
  readonly metrics: ValueMetrics;
  readonly reports: ReportsAnalytics;
  readonly calls: ChartCalls;
  readonly log: MemoryLog;
  /** The clock both read; tests move it. */
  readonly clock: { now: number };
}

export function chartSetup(
  snapshot: Snapshot,
  now: number,
  options: ChartDoorOptions = {},
): ChartSetup {
  const store = mutableStore(snapshot);
  const log = memoryLogger('debug');
  const clock = { now };
  const calls: ChartCalls = { decisions: 0, cost: 0, directory: 0 };
  const idOf = options.snapshotIdOf ?? (() => store.get().snapshotId);
  const after = (door: keyof ChartCalls): void => {
    calls[door] += 1;
    options.afterAwait?.(door);
  };
  const decisions = {
    async view() {
      const snapshotId = idOf();
      after('decisions');
      return {
        snapshotId,
        mappingVersion: 1,
        timeline: (key: string) => options.timelines?.get(key) ?? null,
        scopeRuns: () => options.runs ?? [],
        scopeEvents: () => options.events ?? [],
      };
    },
  };
  const cost = {
    async summary(query: { level: 'org'; from?: string; to?: string }) {
      const snapshotId = idOf();
      after('cost');
      const summary = options.costOf?.(query.from ?? '', query.to ?? '') ?? NO_TREND_COST;
      return { summary, view: { snapshot: { snapshotId } } };
    },
    async weekly(weekStarts: readonly string[]) {
      return {
        snapshotId: idOf(),
        hasCostEver: false,
        weeks: weekStarts.map((weekStart) => ({
          weekStart,
          usdCents: 0,
          knownCount: 0,
          unknownCount: 0,
        })),
      };
    },
  };
  const directory = {
    async listProjects() {
      after('directory');
      return [ALPHA_LISTING];
    },
  };
  const timeZone = options.timeZone ?? 'UTC';
  const reportPeriod = Promise.resolve(options.reportPeriod ?? null);
  const auditSlot = new AuditTimeSlot();
  const reports = new ReportsAnalytics({
    store,
    decisions,
    cost,
    governance: {
      async view() {
        return { snapshot: { snapshotId: idOf() }, judgement: EMPTY_JUDGEMENT };
      },
      // U21 (C34): the GovernanceDoor gained aidlcAdoption; this stub answers an empty summary.
      async aidlcAdoption(snapshotId: string) {
        return { snapshotId, plugins: [], projects: [] };
      },
    },
    directory,
    reportPeriod,
    timeZone,
    logger: log.logger,
    now: () => clock.now,
    auditSlot,
  });
  const metrics = new ValueMetrics({
    store,
    decisions,
    cost,
    timeZone,
    logger: log.logger,
    now: () => clock.now,
    charts: { decisions, cost, directory, reportPeriod },
    auditSlot,
  });
  return { store, metrics, reports, calls, log, clock };
}

/** A Fastify app with the U8 routes over the setup (the reports and the chart doors). */
export async function chartApp(setup: ChartSetup): Promise<FastifyInstance> {
  return createApp({
    port: 4780,
    logger: setup.log.logger,
    routes: [
      {
        plugin: u8Routes,
        options: { reports: setup.reports, hero: setup.metrics, logger: setup.log.logger },
      },
    ],
  });
}
