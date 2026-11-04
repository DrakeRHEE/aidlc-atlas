// The U4 index over a swappable snapshot and the real U3 people state on the real U2 app
// settings in a temporary folder (unit-test-instructions.md: index and race tests use the real
// U3 peopleView and save the mapping table for real).
import type { FastifyInstance } from 'fastify';
import type { DataMode } from '../../../src/shared/contracts/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import type { IntentRecord } from '../../../src/server/record-reader/index.ts';
import { u1Routes } from '../../../src/server/u1-walking-skeleton/routes.ts';
import { createU4, type U4Unit } from '../../../src/server/u4-decisions-time/register.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { createU3, type U3Unit } from '../../../src/server/u3-hierarchy-people/register.ts';
import { DecisionIndex } from '../../../src/server/u4-decisions-time/index.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import {
  openSettingsDouble,
  type SettingsDouble,
} from '../../u3-hierarchy-people/fixtures/settings-double.ts';
import {
  mutableStore,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';

export const SAMPLE_REMOTE = 'https://github.com/demo-sample/shop';

/** A snapshot of the sample project holding the given intents (one space per entry). */
export function sampleSnapshot(
  spaces: Readonly<Record<string, readonly IntentRecord[]>>,
  options: { snapshotId?: string; dataMode?: DataMode; rootPath?: string } = {},
): Snapshot {
  return snapshotOf(
    [
      {
        ...workspace({
          sourceId: 'local-sample',
          remote: SAMPLE_REMOTE,
          spaces: Object.entries(spaces).map(([name, intents]) => spaceRecord(name, [...intents])),
        }),
        ...(options.rootPath ? { rootPath: options.rootPath, realRootPath: options.rootPath } : {}),
      },
    ],
    { snapshotId: options.snapshotId ?? 'snap-u4', dataMode: options.dataMode ?? 'real' },
  );
}

export interface U4Setup {
  readonly store: ReturnType<typeof mutableStore>;
  readonly double: SettingsDouble;
  readonly u3: U3Unit;
  readonly index: DecisionIndex;
  cleanup(): void;
}

export interface U4App {
  readonly app: FastifyInstance;
  readonly store: ReturnType<typeof mutableStore>;
  readonly double: SettingsDouble;
  readonly u3: U3Unit;
  readonly u4: U4Unit;
  cleanup(): Promise<void>;
}

/** A Fastify app with the U1, U3 and U4 routes (HTTP tests through inject). */
export async function u4App(
  snapshot: Snapshot,
  options: { level?: string; timeZone?: string } = {},
): Promise<U4App> {
  const double = await openSettingsDouble({
    dataMode: snapshot.dataMode,
    level: options.level ?? 'info',
  });
  const store = mutableStore(snapshot);
  const logger = double.log.logger;
  const u3 = createU3({ store, settings: double.settings, appRoot: APP_ROOT, logger });
  const u4 = createU4({
    store,
    directory: u3.directory,
    logger,
    timeZone: options.timeZone ?? 'UTC',
  });
  const app = await createApp({
    port: 4780,
    logger,
    routes: [{ plugin: u1Routes, options: { store, appVersion: '0.1.0' } }, u3.routes, u4.routes],
  });
  return {
    app,
    store,
    double,
    u3,
    u4,
    cleanup: async () => {
      await app.close();
      double.cleanup();
    },
  };
}

export async function indexSetup(
  snapshot: Snapshot,
  options: { level?: string; timeZone?: string; now?: () => number } = {},
): Promise<U4Setup> {
  const double = await openSettingsDouble({
    dataMode: snapshot.dataMode,
    level: options.level ?? 'info',
  });
  const store = mutableStore(snapshot);
  const u3 = createU3({
    store,
    settings: double.settings,
    appRoot: APP_ROOT,
    logger: double.log.logger,
  });
  const index = new DecisionIndex({
    store,
    directory: u3.directory,
    logger: double.log.logger,
    timeZone: options.timeZone ?? 'UTC',
    ...(options.now ? { now: options.now } : {}),
  });
  return { store, double, u3, index, cleanup: () => double.cleanup() };
}
