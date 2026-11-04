// U3 assembly: the stores, the result cache, the C2/C4 routes and the C11 door (C13: each unit
// adds its routes as one plugin; main.ts passes it to createApp). Nothing is computed at
// start-up: the hierarchy and people are built on the first request (NFR1.1).
import type { RoutePlugin } from '../http/app.ts';
import type { SnapshotStore } from '../snapshot/index.ts';
import { U3Cache } from './cache.ts';
import { createDirectoryQuery, type DirectoryQuery } from './directory.ts';
import { AssignmentStore } from './directory/assignments.ts';
import { MappingStore } from './people/mapping-store.ts';
import { u3Routes, type U3Runtime } from './routes.ts';
import type { U3Logger, U3Settings } from './settings-port.ts';

export interface U3Options {
  readonly store: SnapshotStore;
  readonly settings: U3Settings;
  /** The app root (holds demo/people-mapping.json). */
  readonly appRoot: string;
  readonly logger: U3Logger;
  /** Time zone for local start dates (tests); default this computer's. */
  readonly timeZone?: string;
}

export interface U3Unit {
  readonly routes: RoutePlugin;
  /** C11 for later units (U4, U5, U6, U8). */
  readonly directory: DirectoryQuery;
  readonly runtime: U3Runtime;
}

export function createU3(options: U3Options): U3Unit {
  const assignments = new AssignmentStore({ settings: options.settings, logger: options.logger });
  const mapping = new MappingStore({
    settings: options.settings,
    logger: options.logger,
    appRoot: options.appRoot,
  });
  const cache = new U3Cache({
    store: options.store,
    assignments,
    mapping,
    logger: options.logger,
    ...(options.timeZone ? { timeZone: options.timeZone } : {}),
  });
  const runtime: U3Runtime = {
    store: options.store,
    settings: options.settings,
    cache,
    assignments,
    mapping,
  };
  return {
    routes: { plugin: u3Routes, options: { u3: runtime } },
    directory: createDirectoryQuery(cache),
    runtime,
  };
}
