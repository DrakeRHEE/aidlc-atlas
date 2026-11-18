// U36 consent rules (BR361.1-BR361.3, BR362.1-BR362.3, BR363.1, BR366.6; security-design.md SD-3):
// the three consent states and each of the four `changed` values, the three routings (an unknown
// prefix is never one Region), the PUT judgement of every case the design names (switch on without
// a consent, a stale consentFor, an empty profile, a limit-only PUT, switching off, the recipient
// changed while on), and a saved file that holds a key-like value. Every value is made up.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONTROLS,
  consentStateOf,
  isOn,
  mergeControlsUpdate,
  parseControls,
  recipientOf,
  type BriefingControlsValue,
  type ConsentRecord,
  type ControlsMergeInput,
} from '../../../src/server/u11-briefing/briefing/consent-rules.ts';
import type { BriefingSettingsValue } from '../../../src/server/u11-briefing/briefing/settings-rules.ts';

const OPUS = 'global.anthropic.claude-opus-5-5';
const NOW = '2026-11-17T09:00:00.000Z';
const KEY_ID = ['AKIA', 'ATLASFAKEEXAMPLE'].join('');
const settings: BriefingSettingsValue = {
  profileName: 'atlas-test',
  region: 'us-east-1',
  modelId: OPUS,
};
const consent: ConsentRecord = {
  consentedAt: '2026-11-16T09:00:00.000Z',
  profileName: 'atlas-test',
  region: 'us-east-1',
  modelId: OPUS,
  packSchemaVersion: 3,
  factKinds: ['intent-status', 'anomaly'],
};
const forOf = (s: BriefingSettingsValue, v = 3) => ({ ...s, packSchemaVersion: v });

function input(
  sent: Record<string, unknown>,
  current: BriefingControlsValue = DEFAULT_CONTROLS,
  after: BriefingSettingsValue = settings,
  before: BriefingSettingsValue = settings,
): ControlsMergeInput {
  return {
    current,
    before,
    after,
    sent,
    packSchemaVersion: 3,
    factKinds: ['intent-status', 'anomaly'],
    now: NOW,
    secrets: [],
  };
}

describe('U36 consent state (BR362.2)', () => {
  it('is none without a record and valid when the four values match', () => {
    expect(consentStateOf(settings, null, 3)).toEqual({ state: 'none' });
    expect(consentStateOf(settings, consent, 3)).toEqual({ state: 'valid' });
  });

  it('is needs-renewal with the one value that differs, for each of the four', () => {
    const cases: Array<[Partial<BriefingSettingsValue>, number, string]> = [
      [{ profileName: 'atlas-other' }, 3, 'profileName'],
      [{ region: 'eu-west-3' }, 3, 'region'],
      [{ modelId: 'us.anthropic.claude-opus-5-5' }, 3, 'modelId'],
      [{}, 4, 'packSchemaVersion'],
    ];
    for (const [change, version, field] of cases) {
      expect(consentStateOf({ ...settings, ...change }, consent, version)).toEqual({
        state: 'needs-renewal',
        changed: [field],
      });
    }
  });

  it('reads on with an empty profile name as off (BR361.1)', () => {
    const on = { ...DEFAULT_CONTROLS, enabled: true };
    expect(isOn(on, settings)).toBe(true);
    expect(isOn(on, { ...settings, profileName: '' })).toBe(false);
    expect(isOn(DEFAULT_CONTROLS, settings)).toBe(false);
  });
});

describe('U36 recipient routing (BR363.1)', () => {
  it('names global, geography (known and unknown prefixes) and single', () => {
    const of = (modelId: string) => recipientOf({ ...settings, modelId });
    expect(of(OPUS)).toMatchObject({ routing: 'global', crossRegion: true });
    expect(of('us.anthropic.claude-opus-5-5')).toMatchObject({
      routing: 'geography',
      crossRegion: true,
    });
    expect(of('xx.anthropic.claude-opus-5-5').routing).toBe('geography');
    expect(of('anthropic.claude-opus-5-5')).toMatchObject({
      routing: 'single',
      crossRegion: false,
    });
    expect(Object.keys(of(OPUS))).not.toContain('accountId');
  });
});

describe('U36 controls PUT judgement (BR361.2, BR362.1, BR362.3, SD-3)', () => {
  it('refuses switching on without a consent (409 consent-required)', () => {
    expect(mergeControlsUpdate(input({ enabled: true }))).toEqual({
      ok: false,
      status: 409,
      reason: 'consent-required',
    });
  });

  it('records the consent of the values after the PUT, with the server instant', () => {
    const merged = mergeControlsUpdate(
      input({ enabled: true, consentAccepted: true, consentFor: forOf(settings) }),
    );
    expect(merged).toEqual({
      ok: true,
      recorded: true,
      value: {
        enabled: true,
        periodLimit: 20,
        consent: { ...consent, consentedAt: NOW },
      },
    });
  });

  it('answers consent-stale when consentFor differs from the values after the PUT', () => {
    const stale = mergeControlsUpdate(
      input({
        enabled: true,
        consentAccepted: true,
        consentFor: forOf({ ...settings, modelId: 'anthropic.claude-opus-5-5' }),
      }),
    );
    expect(stale).toEqual({ ok: false, status: 409, reason: 'consent-stale' });
    const oldVersion = mergeControlsUpdate(
      input({ enabled: true, consentAccepted: true, consentFor: forOf(settings, 2) }),
    );
    expect(oldVersion).toEqual({ ok: false, status: 409, reason: 'consent-stale' });
  });

  it('refuses consentAccepted while off, a missing or wrong consentFor, and an empty profile', () => {
    expect(
      mergeControlsUpdate(input({ consentAccepted: true, consentFor: forOf(settings) })),
    ).toEqual({
      ok: false,
      status: 400,
      fields: [{ field: 'consentAccepted', reason: 'invalid' }],
    });
    expect(mergeControlsUpdate(input({ enabled: true, consentAccepted: true }))).toEqual({
      ok: false,
      status: 400,
      fields: [{ field: 'consentFor', reason: 'invalid' }],
    });
    expect(
      mergeControlsUpdate(
        input({ enabled: true, consentAccepted: true, consentFor: { profileName: 'x' } }),
      ),
    ).toEqual({ ok: false, status: 400, fields: [{ field: 'consentFor', reason: 'invalid' }] });
    expect(
      mergeControlsUpdate(
        input({
          enabled: true,
          consentAccepted: true,
          consentFor: forOf({ ...settings, profileName: KEY_ID }),
        }),
      ),
    ).toEqual({ ok: false, status: 400, fields: [{ field: 'consentFor', reason: 'secret-like' }] });
    const empty = { ...settings, profileName: '' };
    expect(
      mergeControlsUpdate(
        input({ enabled: true, consentAccepted: true, consentFor: forOf(empty) }, undefined, empty),
      ),
    ).toEqual({ ok: false, status: 400, fields: [{ field: 'profileName', reason: 'empty' }] });
  });

  it('saves switching off, a limit-only PUT in needs-renewal and the same recipient switched on again', () => {
    const on: BriefingControlsValue = { enabled: true, periodLimit: 20, consent };
    const off = mergeControlsUpdate(input({ enabled: false }, on));
    expect(off).toEqual({ ok: true, recorded: false, value: { ...on, enabled: false } });
    const renewal = { ...on, consent: { ...consent, packSchemaVersion: 2 } };
    expect(mergeControlsUpdate(input({ periodLimit: 5 }, renewal))).toMatchObject({
      ok: true,
      value: { enabled: true, periodLimit: 5 },
    });
    const again = mergeControlsUpdate(input({ enabled: true }, { ...on, enabled: false }));
    expect(again).toEqual({ ok: true, recorded: false, value: on });
  });

  it('asks for a consent when the recipient changes while on, and not while off (BR362.3)', () => {
    const on: BriefingControlsValue = { enabled: true, periodLimit: 20, consent };
    const changed = { ...settings, modelId: 'anthropic.claude-opus-5-5' };
    expect(mergeControlsUpdate(input({}, on, changed))).toEqual({
      ok: false,
      status: 409,
      reason: 'consent-required',
    });
    expect(
      mergeControlsUpdate(
        input({ consentAccepted: true, consentFor: forOf(changed) }, on, changed),
      ),
    ).toMatchObject({ ok: true, recorded: true, value: { consent: { modelId: changed.modelId } } });
    const offNow = { ...on, enabled: false };
    expect(mergeControlsUpdate(input({}, offNow, changed))).toMatchObject({ ok: true });
  });

  it('checks the limit and the types: 0 not-positive, 1.5 and 201 invalid, 200 saved (BR366.6)', () => {
    const reason = (periodLimit: unknown) => {
      const merged = mergeControlsUpdate(input({ periodLimit }));
      return merged.ok ? merged.value.periodLimit : merged.status === 400 ? merged.fields[0] : null;
    };
    expect(reason(0)).toEqual({ field: 'periodLimit', reason: 'not-positive' });
    expect(reason(1.5)).toEqual({ field: 'periodLimit', reason: 'invalid' });
    expect(reason(201)).toEqual({ field: 'periodLimit', reason: 'invalid' });
    expect(reason('7')).toEqual({ field: 'periodLimit', reason: 'invalid' });
    expect(reason(200)).toBe(200);
    expect(mergeControlsUpdate(input({ enabled: 'yes' }))).toMatchObject({ status: 400 });
    expect(mergeControlsUpdate(input({ consentAccepted: 1 }))).toMatchObject({ status: 400 });
  });
});

describe('U36 saved controls (BR361.1, NFR2.364)', () => {
  it('reads the defaults, a full file, and refuses unknown fields, wrong values and key-like texts', () => {
    expect(parseControls({ schemaVersion: 1 })).toEqual(DEFAULT_CONTROLS);
    const full = { schemaVersion: 1, enabled: true, periodLimit: 7, consent };
    expect(parseControls(full)).toEqual({ enabled: true, periodLimit: 7, consent });
    expect(parseControls({ ...full, consent: null })?.consent).toBeNull();
    expect(parseControls({ schemaVersion: 2 })).toBeNull();
    expect(parseControls({ ...full, recipient: {} })).toBeNull();
    expect(parseControls({ ...full, periodLimit: 0 })).toBeNull();
    expect(parseControls({ ...full, enabled: 'true' })).toBeNull();
    expect(parseControls({ ...full, consent: { ...consent, profileName: KEY_ID } })).toBeNull();
    expect(parseControls({ ...full, consent: { ...consent, extra: 1 } })).toBeNull();
    expect(
      parseControls({ ...full, consent: { ...consent, consentedAt: 'yesterday' } }),
    ).toBeNull();
    expect(parseControls({ ...full, consent: { ...consent, packSchemaVersion: 0 } })).toBeNull();
    expect(
      parseControls({ ...full, consent: { ...consent, factKinds: ['NOT A KIND'] } }),
    ).toBeNull();
    expect(parseControls({ ...full, consent: { ...consent, factKinds: 'anomaly' } })).toBeNull();
    expect(parseControls({ ...full, consent: { ...consent, region: 'nowhere' } })).toBeNull();
    expect(parseControls(full, ['atlas-test'])).toBeNull();
  });
});
