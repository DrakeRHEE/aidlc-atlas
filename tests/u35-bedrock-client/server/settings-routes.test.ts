// U35 settings routes over the shared HTTP boundary (C53; BR355.1-BR355.3; security-design.md SD-7):
// GET gives the defaults in real mode, PUT saves the sent fields (and only those), each of the four
// 400 reasons comes back with field names only - never the value - with `default` as invalid,
// sample mode has no settings (GET sampleMode only, PUT 409), a PUT from another Origin is 403,
// and the two routes are added. Made-up values in a temporary app data folder.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import type { DataMode } from '../../../src/shared/contracts/index.ts';
import { openAppSettings } from '../../../src/server/app-settings/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import { BriefingControlsStore } from '../../../src/server/u11-briefing/briefing/controls-store.ts';
import { briefingSettingsRoutes } from '../../../src/server/u11-briefing/briefing/settings-routes.ts';
import { BriefingSettingsStore } from '../../../src/server/u11-briefing/briefing/settings-store.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  briefingSnapshot,
  HOST,
  ORIGIN,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';

const URL = '/api/v1/briefings/settings';
const KEY_ID = ['AKIA', 'ATLASFAKEEXAMPLE'].join('');
const OPUS = 'global.anthropic.claude-opus-5-5';

const apps: FastifyInstance[] = [];
const dirs: string[] = [];
afterEach(async () => {
  for (const app of apps.splice(0)) await app.close();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/**
 * U36 (C53): the real-mode view adds the switch (off), the default limit, the period, the pack
 * version, no consent and the recipient with its routing.
 */
const u36View = (r: { profileName: string; region: string; modelId: string }) => ({
  sampleMode: false,
  ...r,
  enabled: false,
  periodLimit: 20,
  periodDays: 1,
  packSchemaVersion: 3,
  consent: { state: 'none' },
  recipient: { ...r, routing: 'global', crossRegion: true },
});

async function appOf(dataMode: DataMode = 'real') {
  const dir = mkdtempSync(join(tmpdir(), 'atlas-u35-routes-'));
  dirs.push(dir);
  const log = memoryLogger('debug');
  const sections = await openAppSettings({ dataDir: dir, logger: log.logger, env: {} });
  const settings = await BriefingSettingsStore.open(sections, []);
  // U36 (LC-11): the routes take the controls store too (the switch, the limit, the consent).
  const controls = await BriefingControlsStore.open(sections, []);
  const snapshot = briefingSnapshot({ dataMode });
  const app = await createApp({
    port: 4790,
    logger: log.logger,
    routes: [
      { plugin: briefingSettingsRoutes, options: { settings, controls, snapshot: () => snapshot } },
    ],
  });
  apps.push(app);
  return { app, log };
}

const get = (app: FastifyInstance) =>
  app.inject({ method: 'GET', url: URL, headers: { host: HOST } });
const put = (app: FastifyInstance, body: unknown, origin = ORIGIN) =>
  app.inject({
    method: 'PUT',
    url: URL,
    headers: { host: HOST, origin, 'content-type': 'application/json' },
    payload: JSON.stringify(body),
  });

describe('U35 GET and PUT /briefings/settings (C53)', () => {
  it('answers the defaults in real mode with no-store', async () => {
    const { app } = await appOf();
    const res = await get(app);
    expect(res.statusCode).toBe(200);
    expect(res.json().data).toEqual(
      u36View({ profileName: '', region: 'us-east-1', modelId: OPUS }),
    );
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('saves the sent fields only and answers the GET shape', async () => {
    const { app } = await appOf();
    const first = await put(app, { profileName: 'atlas-briefing' });
    expect(first.statusCode).toBe(200);
    expect(first.json().data).toMatchObject({ sampleMode: false, profileName: 'atlas-briefing' });
    // U36 (C53, BR361.2): `enabled` is saved now (true needs a consent), and the view adds the
    // switch, the limit, the period, the pack version, the consent and the recipient.
    const second = await put(app, { region: 'eu-west-3', enabled: false });
    expect(second.json().data).toEqual(
      u36View({ profileName: 'atlas-briefing', region: 'eu-west-3', modelId: OPUS }),
    );
    expect((await get(app)).json().data).toEqual(second.json().data);
  });

  it('answers each 400 reason with field names only, never the value sent', async () => {
    const { app, log } = await appOf();
    const wrong = await put(app, { profileName: 'has space', region: 'mars-x', modelId: 'gpt-x' });
    expect(wrong.statusCode).toBe(400);
    expect(wrong.json().error).toMatchObject({
      code: 'INVALID_INPUT',
      details: {
        fields: [
          { field: 'profileName', reason: 'invalid' },
          { field: 'region', reason: 'unknown-region' },
          { field: 'modelId', reason: 'invalid-model' },
        ],
      },
    });
    const secret = await put(app, { profileName: KEY_ID });
    expect(secret.json().error.details.fields).toEqual([
      { field: 'profileName', reason: 'secret-like' },
    ]);
    for (const text of ['has space', 'mars-x', 'gpt-x', KEY_ID]) {
      expect(wrong.body + secret.body + JSON.stringify(log.lines())).not.toContain(text);
    }
    expect((await put(app, ['x'])).json().error.details.fields).toEqual([
      { field: 'body', reason: 'invalid' },
    ]);
  });

  it('refuses the default profile name as invalid and keeps the saved value', async () => {
    const { app } = await appOf();
    await put(app, { profileName: 'atlas-briefing' });
    const res = await put(app, { profileName: 'default' });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.details.fields).toEqual([{ field: 'profileName', reason: 'invalid' }]);
    expect((await get(app)).json().data.profileName).toBe('atlas-briefing');
  });

  it('has no settings in sample mode: GET sampleMode only, PUT 409 sample-mode', async () => {
    const { app } = await appOf('demo');
    expect((await get(app)).json().data).toEqual({ sampleMode: true });
    const res = await put(app, { profileName: 'atlas-briefing' });
    expect(res.statusCode).toBe(409);
    expect(res.json().error).toMatchObject({
      code: 'CONFLICT',
      details: { reason: 'sample-mode' },
    });
  });

  it('refuses a PUT from another Origin before the route (403)', async () => {
    const { app } = await appOf();
    const res = await put(app, { profileName: 'atlas-briefing' }, 'http://evil.example.invalid');
    expect(res.statusCode).toBe(403);
    expect((await get(app)).json().data.profileName).toBe('');
  });

  it('adds the two routes', async () => {
    const { app } = await appOf();
    expect(app.hasRoute({ method: 'GET', url: URL })).toBe(true);
    expect(app.hasRoute({ method: 'PUT', url: URL })).toBe(true);
    expect(app.hasRoute({ method: 'POST', url: URL })).toBe(false);
  });
});
