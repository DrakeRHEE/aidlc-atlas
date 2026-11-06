// U8 assembly (C13: one route plugin passed to createApp by main.ts): the reports door over the
// current snapshot, U4's DecisionIndex, U5's CostLedger, U6's Governance and U3's C11 door (all
// through their doors), the sample reference period U7 read once, and the C8 routes. Nothing
// is built at start-up. Only src/server/main.ts imports this file.
// U12 (C28, infrastructure-specification.md "연결"): the same U4 and U5 instances also fill the
// hero doors, so ValueMetrics is made here beside ReportsAnalytics and passed to the routes.
// U13 (infrastructure-specification.md "연결"): one AuditTimeSlot is made here and given to
// ReportsAnalytics and ValueMetrics; ValueMetrics also gets the U3 directory and the sample
// period for trend() and activity(). main.ts is unchanged (the U4 and U5 instances it passes
// already have these shapes).
import type { RoutePlugin } from '../http/app.ts';
import type { SnapshotStore } from '../snapshot/index.ts';
import { AuditTimeSlot } from './calc/inputs.ts';
import {
  ReportsAnalytics,
  type DirectoryDoor,
  type GovernanceDoor,
  type ReportLogger,
} from './index.ts';
import type { SamplePeriod } from './calc/period.ts';
import { u8Routes } from './routes.ts';
import {
  ValueMetrics,
  type ChartCostDoor,
  type ChartDecisionsDoor,
  type HeroCostDoor,
} from './value-metrics/index.ts';

export interface U8Options {
  readonly store: SnapshotStore;
  /**
   * U4's DecisionIndex (u4.runtime.index): the reports door, the U12 hero door and the U13
   * chart door on one view slot (ChartDecisionsDoor covers DecisionsDoor and HeroDecisionsDoor).
   */
  readonly decisions: ChartDecisionsDoor;
  /** U5's CostLedger (u5.ledger): the reports and chart door and the U12 hero door. */
  readonly cost: ChartCostDoor & HeroCostDoor;
  /** U6's Governance (u6.governance). */
  readonly governance: GovernanceDoor;
  /** U3's C11 door (u3.directory). */
  readonly directory: DirectoryDoor;
  /** U7 loadReportPeriod(appRoot, logger). */
  readonly reportPeriod: Promise<SamplePeriod | null>;
  /** The server's time zone, the same value U4 and U5 got. */
  readonly timeZone: string;
  readonly logger: ReportLogger;
  /** Clock (tests); default the system clock. */
  readonly now?: () => number;
}

export interface U8Unit {
  readonly routes: RoutePlugin;
  readonly reports: ReportsAnalytics;
  /** U12 hero numbers (C28). */
  readonly hero: ValueMetrics;
}

export function createU8(options: U8Options): U8Unit {
  const clock = options.now ? { now: options.now } : {};
  const auditSlot = new AuditTimeSlot();
  const reports = new ReportsAnalytics({
    store: options.store,
    decisions: options.decisions,
    cost: options.cost,
    governance: options.governance,
    directory: options.directory,
    reportPeriod: options.reportPeriod,
    timeZone: options.timeZone,
    logger: options.logger,
    auditSlot,
    ...clock,
  });
  const hero = new ValueMetrics({
    store: options.store,
    decisions: options.decisions,
    cost: options.cost,
    timeZone: options.timeZone,
    logger: options.logger,
    charts: {
      decisions: options.decisions,
      cost: options.cost,
      directory: options.directory,
      reportPeriod: options.reportPeriod,
    },
    auditSlot,
    ...clock,
  });
  return {
    routes: { plugin: u8Routes, options: { reports, hero, logger: options.logger } },
    reports,
    hero,
  };
}
