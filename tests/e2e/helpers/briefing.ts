// U36 (BR368.8; infrastructure-specification.md section 4): the second e2e server (4782)
// simulates the real-mode briefing controls, which start off. The specs that need a briefing card
// there switch the simulation on before each test with a consent of what the settings answer shows
// (an empty profile gets the made-up name `atlas-e2e-demo`, because an empty profile cannot be
// switched on; the fake port never uses it), and switch it off after each test with a limit of
// 200 and the default recipient - U42 (security-design.md SD-5): an empty profile, us-east-1 and
// the default model, so a profile or Region one spec saved never reaches the next. There is no
// API that removes a consent (BR361.3), so a later spec may find one already given and then reads
// needs-renewal after this reset (it starts from 'none or needs-renewal'). Every value is made
// up; nothing goes outside.
import { expect, type APIRequestContext } from '@playwright/test';
import { E2E_BRIEFING_PORT } from '../../../playwright.config.ts';

export const BRIEFING_ORIGIN = `http://127.0.0.1:${E2E_BRIEFING_PORT}`;
const SETTINGS = `${BRIEFING_ORIGIN}/api/v1/briefings/settings`;
const headers = { origin: BRIEFING_ORIGIN };
export const DEFAULT_MODEL = 'global.anthropic.claude-opus-5-5';
export const E2E_PROFILE = 'atlas-e2e-demo';

interface SettingsView {
  readonly profileName: string;
  readonly region: string;
  readonly modelId: string;
  readonly packSchemaVersion: number;
}

/** The simulation's settings view (the real-mode shape). */
export async function settingsView(request: APIRequestContext): Promise<SettingsView> {
  const res = await request.get(SETTINGS);
  expect(res.status()).toBe(200);
  return ((await res.json()) as { data: SettingsView }).data;
}

/** Switches the simulation on with a consent of the shown recipient and the given limit. */
export async function enableFakeBriefing(
  request: APIRequestContext,
  options: { periodLimit?: number } = {},
): Promise<void> {
  const view = await settingsView(request);
  const profileName = view.profileName === '' ? E2E_PROFILE : view.profileName;
  const res = await request.put(SETTINGS, {
    headers,
    data: {
      profileName,
      enabled: true,
      periodLimit: options.periodLimit ?? 200,
      consentAccepted: true,
      consentFor: {
        profileName,
        region: view.region,
        modelId: view.modelId,
        packSchemaVersion: view.packSchemaVersion,
      },
    },
  });
  expect(res.status()).toBe(200);
}

/** Switches the simulation off with a limit of 200 and the default recipient (SD-5). */
export async function resetFakeBriefing(request: APIRequestContext): Promise<void> {
  const res = await request.put(SETTINGS, {
    headers,
    data: {
      enabled: false,
      periodLimit: 200,
      profileName: '',
      region: 'us-east-1',
      modelId: DEFAULT_MODEL,
    },
  });
  expect(res.status()).toBe(200);
}
