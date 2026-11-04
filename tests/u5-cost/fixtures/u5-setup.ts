// The U5 ledger and routes over a swappable snapshot and the real U3 hierarchy on the real U2
// app settings in a temporary folder (unit-test-instructions.md: cache, snapshot-match and
// organization tests use the real createU3 and AppSettings).
import type { FastifyInstance } from 'fastify';
import { createApp } from '../../../src/server/http/app.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { u1Routes } from '../../../src/server/u1-walking-skeleton/routes.ts';
import { createU3, type U3Unit } from '../../../src/server/u3-hierarchy-people/register.ts';
import { createU5, type U5Unit } from '../../../src/server/u5-cost/register.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import {
  openSettingsDouble,
  type SettingsDouble,
} from '../../u3-hierarchy-people/fixtures/settings-double.ts';
import { mutableStore } from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';

export interface U5App {
  readonly app: FastifyInstance;
  readonly store: ReturnType<typeof mutableStore>;
  readonly double: SettingsDouble;
  readonly u3: U3Unit;
  readonly u5: U5Unit;
  cleanup(): Promise<void>;
}

export interface U5AppOptions {
  readonly level?: string;
  readonly timeZone?: string;
  readonly now?: () => number;
}

/** A Fastify app with the U1, U3 and U5 routes (HTTP tests through inject). */
export async function u5App(snapshot: Snapshot, options: U5AppOptions = {}): Promise<U5App> {
  const double = await openSettingsDouble({
    dataMode: snapshot.dataMode,
    level: options.level ?? 'info',
  });
  const store = mutableStore(snapshot);
  const logger = double.log.logger;
  const u3 = createU3({ store, settings: double.settings, appRoot: APP_ROOT, logger });
  const u5 = createU5({
    store,
    directory: u3.directory,
    logger,
    timeZone: options.timeZone ?? 'UTC',
    now: options.now ?? (() => Date.parse('2026-11-04T00:00:00Z')),
  });
  const app = await createApp({
    port: 4780,
    logger,
    routes: [{ plugin: u1Routes, options: { store, appVersion: '0.1.0' } }, u3.routes, u5.routes],
  });
  return {
    app,
    store,
    double,
    u3,
    u5,
    cleanup: async () => {
      await app.close();
      double.cleanup();
    },
  };
}
