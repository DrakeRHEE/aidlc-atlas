// U36 settings routes (C53; BR361.1-BR361.5, BR362.1-BR362.3, BR363.1, BR366.6, BR368.8;
// security-design.md SD-3, NFR2.363, NFR2.367) over the shared HTTP boundary: the GET view in real
// mode, in sample mode and in the simulation; the PUT matrix - switch on without a consent (409,
// file as it was), on with the consent (recorded with the server clock, one consent line), a stale
// consentFor (409), the same recipient off and on again, the model changed while on (409 without
// a consent, 200 with one), a change while off (needs-renewal), a limit-only PUT in needs-renewal,
// the limit values 0 / 1.5 / 201, the empty profile, a body that writes `consent`, and sample mode
// (409); a failed second section write (500, the switch and the consent stay); another Origin
// (403). Made-up values in temporary app data folders.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { briefingSnapshot } from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { OPUS, PROFILE } from '../fixtures/controls-setup.ts';
import {
  getSettings,
  NOW,
  putSettings,
  settingsApp,
  type SettingsApp,
} from '../fixtures/settings-app.ts';

const apps: SettingsApp[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.close();
});

async function appOf(options: Parameters<typeof settingsApp>[0] = {}) {
  const a = await settingsApp(options);
  apps.push(a);
  return a;
}

const SINGLE = 'anthropic.claude-opus-5-5';
const forOf = (modelId = OPUS, profileName = PROFILE, region = 'us-east-1') => ({
  profileName,
  region,
  modelId,
  packSchemaVersion: 3,
});
const fileOf = (a: SettingsApp, name: string) =>
  existsSync(join(a.dir, `${name}.json`))
    ? (JSON.parse(readFileSync(join(a.dir, `${name}.json`), 'utf8')) as Record<string, unknown>)
    : null;

/** A real-mode app with a profile and the switch on (consent recorded). */
async function onApp() {
  const a = await appOf();
  await putSettings(a.app, { profileName: PROFILE });
  const res = await putSettings(a.app, {
    enabled: true,
    consentAccepted: true,
    consentFor: forOf(),
  });
  expect(res.statusCode).toBe(200);
  return a;
}

describe('U36 GET /briefings/settings (C53)', () => {
  it('adds the switch, limit, period, pack version, consent and recipient in real mode', async () => {
    const a = await appOf();
    const res = await getSettings(a.app);
    expect(res.statusCode).toBe(200);
    expect(res.json().data).toEqual({
      sampleMode: false,
      profileName: '',
      region: 'us-east-1',
      modelId: OPUS,
      enabled: false,
      periodLimit: 20,
      periodDays: 1,
      packSchemaVersion: 3,
      consent: { state: 'none' },
      recipient: {
        profileName: '',
        region: 'us-east-1',
        modelId: OPUS,
        routing: 'global',
        crossRegion: true,
      },
    });
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('answers sampleMode in sample mode and the real shape in the simulation (BR368.8)', async () => {
    const sample = await appOf({ dataMode: 'demo' });
    expect((await getSettings(sample.app)).json().data).toEqual({ sampleMode: true });
    const put = await putSettings(sample.app, { enabled: false });
    expect([put.statusCode, put.json().error.details.reason]).toEqual([409, 'sample-mode']);
    const simulated = await appOf({ dataMode: 'demo', fakeFlag: true });
    expect((await getSettings(simulated.app)).json().data).toMatchObject({
      sampleMode: false,
      enabled: false,
    });
    const real = await appOf({ dataMode: 'real', fakeFlag: true });
    expect((await getSettings(real.app)).json().data.sampleMode).toBe(false);
  });
});

describe('U36 PUT /briefings/settings: switch and consent (BR361.2, BR362.1)', () => {
  it('refuses switching on without a consent and writes nothing (409 consent-required)', async () => {
    const a = await appOf();
    await putSettings(a.app, { profileName: PROFILE });
    const res = await putSettings(a.app, { enabled: true });
    expect([res.statusCode, res.json().error.details.reason]).toEqual([409, 'consent-required']);
    expect(fileOf(a, 'briefing-controls')).toBeNull();
  });

  it('records the consent with the server clock and turns on, with one consent line', async () => {
    const a = await onApp();
    const view = (await getSettings(a.app)).json().data;
    expect(view.enabled).toBe(true);
    expect(view.consent).toEqual({
      state: 'valid',
      consentedAt: new Date(NOW).toISOString(),
      profileName: PROFILE,
      region: 'us-east-1',
      modelId: OPUS,
    });
    const saved = fileOf(a, 'briefing-controls');
    expect(saved).toMatchObject({ schemaVersion: 1, enabled: true, periodLimit: 20 });
    expect((saved!.consent as { factKinds: string[] }).factKinds).toHaveLength(10);
    const lines = a.log.lines().filter((l) => l.event === 'briefing-consent-recorded');
    expect(lines.map((l) => [l.packSchemaVersion, l.routing, l.level])).toEqual([
      [3, 'global', 30],
    ]);
  });

  it('answers consent-stale when the modal showed another recipient, and saves nothing', async () => {
    const a = await appOf();
    await putSettings(a.app, { profileName: PROFILE });
    const res = await putSettings(a.app, {
      enabled: true,
      consentAccepted: true,
      consentFor: forOf(SINGLE),
    });
    expect([res.statusCode, res.json().error.details.reason]).toEqual([409, 'consent-stale']);
    expect(fileOf(a, 'briefing-controls')).toBeNull();
  });

  it('turns off keeping the consent, and on again with the same recipient without asking', async () => {
    const a = await onApp();
    expect((await putSettings(a.app, { enabled: false })).json().data).toMatchObject({
      enabled: false,
      consent: { state: 'valid' },
    });
    expect((await putSettings(a.app, { enabled: true })).statusCode).toBe(200);
  });

  it('asks for a consent when the model changes while on, and records it in the same PUT', async () => {
    const a = await onApp();
    const refused = await putSettings(a.app, { modelId: SINGLE });
    expect([refused.statusCode, refused.json().error.details.reason]).toEqual([
      409,
      'consent-required',
    ]);
    expect(fileOf(a, 'briefing')?.modelId).toBe(OPUS);
    const ok = await putSettings(a.app, {
      modelId: SINGLE,
      consentAccepted: true,
      consentFor: forOf(SINGLE),
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().data).toMatchObject({
      modelId: SINGLE,
      consent: { state: 'valid', modelId: SINGLE },
      recipient: { routing: 'single', crossRegion: false },
    });
  });

  it('saves a change while off (needs-renewal) and a limit-only PUT in needs-renewal', async () => {
    const a = await onApp();
    await putSettings(a.app, { enabled: false });
    const off = await putSettings(a.app, { region: 'eu-west-3' });
    expect(off.json().data.consent).toMatchObject({ state: 'needs-renewal', changed: ['region'] });
    const limit = await putSettings(a.app, { periodLimit: 5 });
    expect([limit.statusCode, limit.json().data.periodLimit]).toEqual([200, 5]);
    const on = await putSettings(a.app, { enabled: true });
    expect(on.statusCode).toBe(409);
  });
});

describe('U36 PUT /briefings/settings: refusals (BR366.6, BR361.2, SD-3)', () => {
  it('gives the limit reasons, the empty profile and a closed body as 400 with names only', async () => {
    const a = await appOf();
    const fields = async (body: unknown) => ({
      fields: (await putSettings(a.app, body)).json().error.details.fields,
    });
    expect(await fields({ periodLimit: 0 })).toEqual({
      fields: [{ field: 'periodLimit', reason: 'not-positive' }],
    });
    expect(await fields({ periodLimit: 1.5 })).toEqual({
      fields: [{ field: 'periodLimit', reason: 'invalid' }],
    });
    expect(await fields({ periodLimit: 201 })).toEqual({
      fields: [{ field: 'periodLimit', reason: 'invalid' }],
    });
    expect(
      await fields({ enabled: true, consentAccepted: true, consentFor: forOf(OPUS, '') }),
    ).toEqual({ fields: [{ field: 'profileName', reason: 'empty' }] });
    expect(await fields({ consent: { state: 'valid' } })).toEqual({
      fields: [{ field: 'consent', reason: 'invalid' }],
    });
    expect(await fields({ whatever: 1, recipient: {} })).toEqual({
      fields: [
        { field: 'body', reason: 'invalid' },
        { field: 'recipient', reason: 'invalid' },
      ],
    });
    expect(await fields({ region: 'nowhere' })).toEqual({
      fields: [{ field: 'region', reason: 'unknown-region' }],
    });
    expect(await fields([])).toEqual({ fields: [{ field: 'body', reason: 'invalid' }] });
    expect((await putSettings(a.app, { periodLimit: 200 })).json().data.periodLimit).toBe(200);
    expect(fileOf(a, 'briefing-controls')?.periodLimit).toBe(200);
  });

  it('answers 500 when the second section fails, keeping the earlier switch and consent (RD-1)', async () => {
    const a = await onApp();
    a.failSection('briefing-controls');
    const res = await putSettings(a.app, {
      modelId: SINGLE,
      consentAccepted: true,
      consentFor: forOf(SINGLE),
    });
    expect(res.statusCode).toBe(500);
    a.failSection(null);
    const view = (await getSettings(a.app)).json().data;
    expect(view).toMatchObject({ modelId: SINGLE, enabled: true });
    expect(view.consent).toMatchObject({ state: 'needs-renewal', changed: ['modelId'] });
    expect(a.log.text()).not.toContain('atlas-test default');
  });

  it('refuses a PUT from another Origin before the route (403), and follows a mode change', async () => {
    const a = await appOf();
    const res = await putSettings(a.app, { periodLimit: 3 }, 'http://evil.example');
    expect(res.statusCode).toBe(403);
    expect(fileOf(a, 'briefing-controls')).toBeNull();
    a.setSnapshot(briefingSnapshot({ dataMode: 'demo' }));
    expect((await getSettings(a.app)).json().data).toEqual({ sampleMode: true });
  });
});
