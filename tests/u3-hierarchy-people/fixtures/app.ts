// A Fastify app with the U1 and U3 routes over a swappable snapshot and the real U2 app
// settings on a temporary folder (unit-test-instructions.md: HTTP through Fastify inject).
import type { FastifyInstance } from 'fastify';
import type { DataMode } from '../../../src/shared/contracts/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { loadSnapshot } from '../../../src/server/snapshot/load.ts';
import { listDemoSources } from '../../../src/server/u1-walking-skeleton/demo-sources.ts';
import { u1Routes } from '../../../src/server/u1-walking-skeleton/routes.ts';
import { createU3, type U3Unit } from '../../../src/server/u3-hierarchy-people/register.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { openSettingsDouble, type SettingsDouble } from './settings-double.ts';
import { mutableStore } from './snapshot-builder.ts';

export const HOST = '127.0.0.1:4780';
export const ORIGIN = `http://${HOST}`;

export interface U3App {
  readonly app: FastifyInstance;
  readonly store: ReturnType<typeof mutableStore>;
  readonly double: SettingsDouble;
  readonly u3: U3Unit;
  cleanup(): Promise<void>;
}

/** The fixed demo dataset read like the app does (without the app repository itself). */
export async function demoSnapshot(dataMode: DataMode = 'demo'): Promise<Snapshot> {
  const sources = await listDemoSources(APP_ROOT, { includeSelf: false });
  return (await loadSnapshot(sources, { dataMode, snapshotId: `demo-${dataMode}` })).snapshot;
}

export async function u3App(
  options: { snapshot?: Snapshot; settingsMode?: DataMode; level?: string; appRoot?: string } = {},
): Promise<U3App> {
  const snapshot = options.snapshot ?? (await demoSnapshot());
  const double = await openSettingsDouble({
    dataMode: options.settingsMode ?? snapshot.dataMode,
    level: options.level ?? 'info',
  });
  const store = mutableStore(snapshot);
  const logger = double.log.logger;
  const u3 = createU3({
    store,
    settings: double.settings,
    appRoot: options.appRoot ?? APP_ROOT,
    logger,
  });
  const app = await createApp({
    port: 4780,
    logger,
    routes: [{ plugin: u1Routes, options: { store, appVersion: '0.1.0' } }, u3.routes],
  });
  return {
    app,
    store,
    double,
    u3,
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
  readonly headers: Record<string, unknown>;
  readonly text: string;
}

export async function call(
  app: FastifyInstance,
  method: 'GET' | 'PUT' | 'DELETE',
  url: string,
  payload?: object | string,
  origin: string | null = ORIGIN,
): Promise<Answer> {
  const res = await app.inject({
    method,
    url,
    headers: {
      host: HOST,
      ...(origin !== null && method !== 'GET' ? { origin } : {}),
      ...(typeof payload === 'string' ? { 'content-type': 'application/json' } : {}),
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
  return { status: res.statusCode, body, headers: res.headers, text };
}

export const enc = encodeURIComponent;
