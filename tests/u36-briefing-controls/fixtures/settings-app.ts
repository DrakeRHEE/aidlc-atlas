// U36 settings route harness: a real Fastify app (the shared HTTP boundary with its Host and
// Origin checks) with the real settings routes over the real app settings in a temporary app data
// folder, plus GET / PUT helpers. The data mode, the test-only switch and the clock are the
// test's; the controls section's writes can be failed through a wrapped section store. Made-up
// values.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { DataMode } from '../../../src/shared/contracts/index.ts';
import { openAppSettings, type AppSettings } from '../../../src/server/app-settings/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import { BriefingControlsStore } from '../../../src/server/u11-briefing/briefing/controls-store.ts';
import { briefingSettingsRoutes } from '../../../src/server/u11-briefing/briefing/settings-routes.ts';
import { BriefingSettingsStore } from '../../../src/server/u11-briefing/briefing/settings-store.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  briefingSnapshot,
  HOST,
  ORIGIN,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';

export const URL = '/api/v1/briefings/settings';
export const NOW = Date.parse('2026-11-17T09:00:00.000Z');

export interface SettingsApp {
  readonly app: FastifyInstance;
  readonly dir: string;
  readonly log: MemoryLog;
  readonly settings: BriefingSettingsStore;
  readonly controls: BriefingControlsStore;
  /** Fails every later write of this section (null: writes succeed). */
  failSection(name: string | null): void;
  setSnapshot(next: Snapshot): void;
  close(): Promise<void>;
}

/** The sections of AppSettings with a switch that fails one section's writes. */
function failingSections(base: AppSettings) {
  let failing: string | null = null;
  return {
    sections: {
      readParsedSection: base.readParsedSection.bind(base),
      updateSection: (async (name, parse, defaults, change) => {
        if (name === failing) {
          throw Object.assign(new Error('write failed atlas-test default'), { code: 'EIO' });
        }
        return base.updateSection(name, parse, defaults, change);
      }) as AppSettings['updateSection'],
      recovered: base.recovered.bind(base),
    },
    fail: (name: string | null) => {
      failing = name;
    },
  };
}

export async function settingsApp(
  options: { dataMode?: DataMode; fakeFlag?: boolean; secrets?: readonly string[] } = {},
): Promise<SettingsApp> {
  const dir = mkdtempSync(join(tmpdir(), 'atlas-u36-routes-'));
  const log = memoryLogger('debug');
  const base = await openAppSettings({ dataDir: dir, logger: log.logger, env: {} });
  const { sections, fail } = failingSections(base);
  const settings = await BriefingSettingsStore.open(sections, options.secrets ?? []);
  const controls = await BriefingControlsStore.open(sections, options.secrets ?? []);
  let snapshot = briefingSnapshot({ dataMode: options.dataMode ?? 'real' });
  const app = await createApp({
    port: 4790,
    logger: log.logger,
    routes: [
      {
        plugin: briefingSettingsRoutes,
        options: {
          settings,
          controls,
          snapshot: () => snapshot,
          fakeFlag: options.fakeFlag === true,
          logger: log.logger,
          now: () => NOW,
        },
      },
    ],
  });
  return {
    app,
    dir,
    log,
    settings,
    controls,
    failSection: fail,
    setSnapshot: (next) => {
      snapshot = next;
    },
    close: async () => {
      await app.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

export const getSettings = (app: FastifyInstance) =>
  app.inject({ method: 'GET', url: URL, headers: { host: HOST } });

export const putSettings = (app: FastifyInstance, body: unknown, origin = ORIGIN) =>
  app.inject({
    method: 'PUT',
    url: URL,
    headers: { host: HOST, origin, 'content-type': 'application/json' },
    payload: JSON.stringify(body),
  });
