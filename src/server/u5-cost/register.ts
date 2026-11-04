// U5 assembly (C13: one route plugin passed to createApp by main.ts): the cost ledger over the
// current snapshot and U3's C11 door, and the C6 routes. Nothing is built at start-up: the
// first cost request builds the bundle (NFR1.45). Only src/server/main.ts imports this file;
// other units use src/server/u5-cost/index.ts (costSummary, BR43.1).
import type { RoutePlugin } from '../http/app.ts';
import type { SnapshotStore } from '../snapshot/index.ts';
import type { DirectoryQuery } from '../u3-hierarchy-people/directory.ts';
import { CostLedger, type CostLogger, type CostQuery, type CostSummaryCents } from './index.ts';
import { u5Routes } from './routes.ts';

export interface U5Options {
  readonly store: SnapshotStore;
  readonly directory: Pick<DirectoryQuery, 'listIntents'>;
  readonly logger: CostLogger;
  /** Time zone of the period dates (tests); default this computer's. */
  readonly timeZone?: string;
  /** Clock of the presets (tests); default the system clock. */
  readonly now?: () => number;
}

export interface U5Unit {
  readonly routes: RoutePlugin;
  readonly ledger: CostLedger;
  /** BR43.1: the cents summary for U7 and U8. */
  costSummary(query: CostQuery): Promise<CostSummaryCents | null>;
}

export function createU5(options: U5Options): U5Unit {
  const ledger = new CostLedger({
    store: options.store,
    directory: options.directory,
    logger: options.logger,
    ...(options.timeZone ? { timeZone: options.timeZone } : {}),
    ...(options.now ? { now: options.now } : {}),
  });
  return {
    routes: { plugin: u5Routes, options: { ledger } },
    ledger,
    costSummary: (query) => ledger.costSummary(query),
  };
}
