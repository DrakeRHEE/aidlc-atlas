// U36 rollback safety (reliability-design.md RD-2, NFR6.365): after the switch, the consent and
// the count limit are all saved, the app data folder's briefing.json is judged by a FROZEN copy of
// the U35 reading rules (8fc4196 settings-rules.ts: exactly four keys, version 1, the three field
// shapes and the key-shape check, copied as text here - this test never calls the parser U36
// changes), so a rollback to U35 reads it as it was; the two new sections are registered to U36.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { SECTION_OWNERS } from '../../../src/server/app-settings/index.ts';
import { OPUS, PROFILE } from '../fixtures/controls-setup.ts';
import { putSettings, settingsApp, type SettingsApp } from '../fixtures/settings-app.ts';

// ---- frozen U35 (8fc4196) reading rules of briefing.json --------------------------------------
const U35_PROFILE = /^[A-Za-z0-9_.@+=-]{1,64}$/;
const U35_REGION = /^[a-z]{2,4}(?:-[a-z]{2,12})+-[0-9]{1,2}$/;
const U35_MODEL = /^(?:(?:global|us|eu|apac|jp|au|ca|us-gov)\.)?anthropic\.[A-Za-z0-9.:-]+$/;
const U35_ACCESS_KEY_ID = /(?:AKIA|ASIA)[A-Z0-9]{16}/;
const U35_SECRET_RUN = /[A-Za-z0-9/+=]{40,}/g;
const U35_KEYS = ['modelId', 'profileName', 'region', 'schemaVersion'];

function u35SecretLike(value: string): boolean {
  if (U35_ACCESS_KEY_ID.test(value)) return true;
  for (const run of value.match(U35_SECRET_RUN) ?? []) {
    if (/[A-Z]/.test(run) && /[a-z]/.test(run) && /[0-9]/.test(run)) return true;
  }
  return false;
}

function u35Reads(raw: Record<string, unknown>): boolean {
  if (raw.schemaVersion !== 1) return false;
  if (JSON.stringify(Object.keys(raw).sort()) !== JSON.stringify(U35_KEYS)) return false;
  const values = [raw.profileName, raw.region, raw.modelId];
  if (values.some((v) => typeof v !== 'string' || u35SecretLike(v))) return false;
  const [profileName, region, modelId] = values as [string, string, string];
  const profileOk =
    profileName === '' || (U35_PROFILE.test(profileName) && profileName !== 'default');
  return (
    profileOk &&
    region.length <= 32 &&
    U35_REGION.test(region) &&
    modelId.length <= 128 &&
    U35_MODEL.test(modelId)
  );
}

const apps: SettingsApp[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.close();
});

describe('U36 rollback (RD-2)', () => {
  it('leaves briefing.json readable by the frozen U35 rules after every U36 save', async () => {
    const a = await settingsApp();
    apps.push(a);
    const steps: unknown[] = [
      { profileName: PROFILE, region: 'eu-west-3' },
      {
        enabled: true,
        periodLimit: 7,
        consentAccepted: true,
        consentFor: {
          profileName: PROFILE,
          region: 'eu-west-3',
          modelId: OPUS,
          packSchemaVersion: 3,
        },
      },
      { periodLimit: 150 },
      { enabled: false },
    ];
    // Review R-04: the frozen rules read briefing.json after every one of the saves.
    const readable: boolean[] = [];
    for (const body of steps) {
      expect((await putSettings(a.app, body)).statusCode).toBe(200);
      readable.push(u35Reads(JSON.parse(readFileSync(join(a.dir, 'briefing.json'), 'utf8'))));
    }
    expect(readable).toEqual([true, true, true, true]);
    const raw = JSON.parse(readFileSync(join(a.dir, 'briefing.json'), 'utf8'));
    expect(raw).toEqual({
      schemaVersion: 1,
      profileName: PROFILE,
      region: 'eu-west-3',
      modelId: OPUS,
    });
    expect(u35Reads(raw)).toBe(true);
    expect(u35Reads({ ...raw, enabled: true })).toBe(false);
    const controls = JSON.parse(readFileSync(join(a.dir, 'briefing-controls.json'), 'utf8'));
    expect(controls).toMatchObject({ schemaVersion: 1, enabled: false, periodLimit: 150 });
  });

  it('registers the two new sections to U36 (C10 owners)', () => {
    expect(SECTION_OWNERS['briefing-controls']).toBe('u36-briefing-controls');
    expect(SECTION_OWNERS['briefing-usage']).toBe('u36-briefing-controls');
    expect(SECTION_OWNERS.briefing).toBe('u35-bedrock-client');
  });
});
