// U8 assembly (C13: one route plugin passed to createApp by main.ts): the reports door over the
// current snapshot, U4's DecisionIndex, U5's CostLedger, U6's Governance and U3's C11 door (all
// through their doors), the sample reference period U7 read once, and the C8 routes. Nothing
// is built at start-up. Only src/server/main.ts imports this file.
import type { RoutePlugin } from '../http/app.ts';
import type { SnapshotStore } from '../snapshot/index.ts';
import {
  ReportsAnalytics,
  type CostDoor,
  type DecisionsDoor,
  type DirectoryDoor,
  type GovernanceDoor,
  type ReportLogger,
} from './index.ts';
import type { SamplePeriod } from './calc/period.ts';
import { u8Routes } from './routes.ts';

export interface U8Options {
  readonly store: SnapshotStore;
  /** U4's DecisionIndex (u4.runtime.index). */
  readonly decisions: DecisionsDoor;
  /** U5's CostLedger (u5.ledger). */
  readonly cost: CostDoor;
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
}

export function createU8(options: U8Options): U8Unit {
  const reports = new ReportsAnalytics({
    store: options.store,
    decisions: options.decisions,
    cost: options.cost,
    governance: options.governance,
    directory: options.directory,
    reportPeriod: options.reportPeriod,
    timeZone: options.timeZone,
    logger: options.logger,
    ...(options.now ? { now: options.now } : {}),
  });
  return { routes: { plugin: u8Routes, options: { reports, logger: options.logger } }, reports };
}
