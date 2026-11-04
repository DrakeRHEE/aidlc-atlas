// The U6 routes over a swappable snapshot and the real U3 hierarchy on the real U2 app settings
// in a temporary folder (unit-test-instructions.md: HTTP through Fastify inject with the Origin
// header set by hand, the real createU3 for listProjects()).
import type { FastifyInstance } from 'fastify';
import { createApp } from '../../../src/server/http/app.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { u1Routes } from '../../../src/server/u1-walking-skeleton/routes.ts';
import { createU3, type U3Unit } from '../../../src/server/u3-hierarchy-people/register.ts';
import { createU6, type U6Unit } from '../../../src/server/u6-governance/register.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import {
  openSettingsDouble,
  type SettingsDouble,
} from '../../u3-hierarchy-people/fixtures/settings-double.ts';
import { mutableStore } from './governance-builder.ts';

export const HOST = '127.0.0.1:4780';
export const ORIGIN = `http://${HOST}`;

export interface U6App {
  readonly app: FastifyInstance;
  readonly store: ReturnType<typeof mutableStore>;
  readonly double: SettingsDouble;
  readonly u3: U3Unit;
  readonly u6: U6Unit;
  cleanup(): Promise<void>;
}

export interface U6AppOptions {
  readonly level?: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly now?: () => number;
  readonly appRoot?: string;
}

/** A Fastify app with the U1, U3 and U6 routes. */
export async function u6App(snapshot: Snapshot, options: U6AppOptions = {}): Promise<U6App> {
  const double = await openSettingsDouble({
    dataMode: snapshot.dataMode,
    level: options.level ?? 'info',
  });
  const store = mutableStore(snapshot);
  const logger = double.log.logger;
  const appRoot = options.appRoot ?? APP_ROOT;
  const u3 = createU3({ store, settings: double.settings, appRoot, logger });
  const u6 = createU6({
    store,
    settings: double.settings,
    directory: u3.directory,
    logger,
    env: options.env ?? {},
    appRoot,
    now: options.now ?? (() => Date.parse('2026-11-04T00:00:00Z')),
  });
  const app = await createApp({
    port: 4780,
    logger,
    routes: [{ plugin: u1Routes, options: { store, appVersion: '0.1.0' } }, u3.routes, u6.routes],
  });
  return {
    app,
    store,
    double,
    u3,
    u6,
    cleanup: async () => {
      await app.close();
      double.cleanup();
    },
  };
}

export interface Answer {
  readonly status: number;
  readonly body: {
    data?: unknown;
    meta?: Record<string, unknown>;
    error?: Record<string, unknown>;
  };
  readonly text: string;
  readonly bytes: number;
}

/** One request; `origin: null` leaves the Origin header off; a string payload is sent as is. */
export async function call(
  app: FastifyInstance,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  url: string,
  options: { payload?: object | string; origin?: string | null; contentType?: string } = {},
): Promise<Answer> {
  const origin = options.origin === undefined ? ORIGIN : options.origin;
  const payload =
    options.payload === undefined
      ? undefined
      : typeof options.payload === 'string'
        ? options.payload
        : JSON.stringify(options.payload);
  const res = await app.inject({
    method,
    url,
    headers: {
      host: HOST,
      ...(origin !== null && method !== 'GET' ? { origin } : {}),
      ...(payload !== undefined
        ? { 'content-type': options.contentType ?? 'application/json' }
        : {}),
    },
    ...(payload !== undefined ? { payload } : {}),
  });
  const text = res.body;
  let body: Answer['body'] = {};
  try {
    body = text ? (JSON.parse(text) as Answer['body']) : {};
  } catch {
    body = {};
  }
  return { status: res.statusCode, body, text, bytes: Buffer.byteLength(text) };
}

export const enc = encodeURIComponent;
