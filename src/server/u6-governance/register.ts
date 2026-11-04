// U6 assembly (C13: one route plugin passed to createApp by main.ts; reliability-design.md "U6
// 조립 옵션"): the governance door over the current snapshot, U2's app settings (catalog
// sections, token values) and U3's C11 listProjects(), and the C7 routes. Nothing is built at
// start-up: the first request builds the judgement. Only src/server/main.ts imports this file;
// other units use src/server/u6-governance/index.ts (BR53.1).
import type { RoutePlugin } from '../http/app.ts';
import type { SnapshotStore } from '../snapshot/index.ts';
import type { DirectoryQuery } from '../u3-hierarchy-people/directory.ts';
import { Governance, type GovernanceLogger, type GovernanceSettings } from './index.ts';
import { u6Routes } from './routes.ts';

export interface U6Options {
  readonly store: SnapshotStore;
  readonly settings: GovernanceSettings;
  readonly directory: Pick<DirectoryQuery, 'listProjects'>;
  readonly logger: GovernanceLogger;
  /** Where token variable values are looked up (secretValues). */
  readonly env: NodeJS.ProcessEnv;
  /** The app root (holds demo/plugin-catalog.json). */
  readonly appRoot: string;
  /** Clock of intents in progress (tests); default the system clock. */
  readonly now?: () => number;
  readonly slowMs?: number;
}

export interface U6Unit {
  readonly routes: RoutePlugin;
  /** The C7 door for U7 and U8 (status, versions, documents). */
  readonly governance: Governance;
}

export function createU6(options: U6Options): U6Unit {
  const governance = new Governance({
    store: options.store,
    settings: options.settings,
    directory: options.directory,
    logger: options.logger,
    env: options.env,
    appRoot: options.appRoot,
    ...(options.now ? { now: options.now } : {}),
    ...(options.slowMs !== undefined ? { slowMs: options.slowMs } : {}),
  });
  return {
    routes: { plugin: u6Routes, options: { governance, logger: options.logger } },
    governance,
  };
}
