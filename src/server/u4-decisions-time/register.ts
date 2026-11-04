// U4 assembly (C13: one route plugin passed to createApp by main.ts): the event index over the
// current snapshot and U3's C11 door, and the C5 routes. Nothing is built at start-up: the
// first request of a key builds what it needs (NFR1.35).
import type { RoutePlugin } from '../http/app.ts';
import type { SnapshotStore } from '../snapshot/index.ts';
import type { DirectoryQuery } from '../u3-hierarchy-people/directory.ts';
import { DecisionIndex } from './index.ts';
import { u4Routes, type U4Runtime } from './routes.ts';
import type { TimelineLogger } from './timeline/types.ts';

export interface U4Options {
  readonly store: SnapshotStore;
  readonly directory: DirectoryQuery;
  readonly logger: TimelineLogger;
  /** Time zone of the search dates (tests); default this computer's. */
  readonly timeZone?: string;
}

export interface U4Unit {
  readonly routes: RoutePlugin;
  readonly runtime: U4Runtime;
}

export function createU4(options: U4Options): U4Unit {
  const index = new DecisionIndex({
    store: options.store,
    directory: options.directory,
    logger: options.logger,
    ...(options.timeZone ? { timeZone: options.timeZone } : {}),
  });
  const runtime: U4Runtime = { store: options.store, directory: options.directory, index };
  return { routes: { plugin: u4Routes, options: { u4: runtime } }, runtime };
}
