// U35 settings routes (C53 GET and PUT /api/v1/briefings/settings; functional-design rules.md
// BR355.1-BR355.3, functional-spec.md section 3.1; nfr-design security-design.md SD-7;
// logical-components.md LC-9). Under the shared HTTP boundary: its Host and Origin checks (a PUT
// without this app's Origin is 403 before any route), its security headers, its body limit and
// the C1 error shape. What these routes do themselves:
//   - `cache-control: no-store` on every answer (the plugin's onSend hook);
//   - sample mode has no settings: GET answers `{ sampleMode: true }`, PUT is 409 sample-mode;
//   - PUT: the sent fields over the saved ones (settings-store.ts, settings-rules.ts); a refusal
//     is 400 INVALID_INPUT with details.fields[] of field names and reasons only - never the
//     value that was sent; a success answers the GET shape. Saving never starts a call.
// U36 (rules.md BR361.1-BR361.5, BR362.1-BR362.3, BR363.1, BR368.8; security-design.md SD-3,
// SD-4; reliability-design.md RD-1; logical-components.md LC-11):
//   - the mode is briefingModeOf (the request's data mode and the test-only switch), so the
//     simulation answers the real-mode shape from the test app data folder;
//   - GET adds the switch (on with an empty profile reads off), the count limit, the period, the
//     pack version, the consent state and the recipient with its routing (no account id);
//   - PUT is closed: its names are split into the three recipient fields (U35 mergeUpdate) and the
//     four control fields (mergeControlsUpdate); any other name is 400. Both are judged before
//     anything is written - shapes and key shapes, the empty profile, consentFor against the
//     values after the PUT (409 consent-stale), the consent judgement (409 consent-required) -
//     then `briefing` is written before `briefing-controls`; a failed second write is 500 and
//     leaves the earlier switch and consent, so the recipient alone changed and the next send is
//     stopped by the consent check (needs-renewal).
import type { FastifyPluginAsync } from 'fastify';
import {
  BRIEFING_SETTINGS_FIELDS,
  FACT_KINDS,
  type BriefingConsentView,
  type BriefingSettingsView,
} from '../../../shared/contracts/index.ts';
import { HttpError } from '../../http/errors.ts';
import { metaOf, type Snapshot } from '../../snapshot/index.ts';
import {
  CONTROL_FIELDS,
  consentStateOf,
  isOn,
  mergeControlsUpdate,
  recipientOf,
} from './consent-rules.ts';
import type { BriefingControlsStore } from './controls-store.ts';
import { FACT_PACK_SCHEMA_VERSION } from './fact-pack.ts';
import { briefingModeOf } from './mode.ts';
import { logBriefing, type BriefingLogger } from './service.ts';
import type { BriefingSettingsStore } from './settings-store.ts';
import { PERIOD_DAYS } from './usage-window.ts';

export interface BriefingSettingsRouteOptions {
  readonly settings: BriefingSettingsStore;
  /** U36: the switch, the count limit and the consent (section `briefing-controls`). */
  readonly controls: BriefingControlsStore;
  /** The current snapshot: its data mode decides sample mode, its meta goes into the answer. */
  readonly snapshot: () => Snapshot;
  /** U36 (BR368.8): the test-only switch, read once at start-up by main.ts. */
  readonly fakeFlag?: boolean;
  readonly logger?: BriefingLogger;
  /** U36: the server clock of the consent record (tests pass their own). */
  readonly now?: () => number;
}

export const BRIEFING_SETTINGS_PATH = '/briefings/settings';

/** SD-3: the answer names a refused field only when it is one of the view's own names. */
const VIEW_NAMES: ReadonlySet<string> = new Set([
  'sampleMode',
  'periodDays',
  'packSchemaVersion',
  'consent',
  'recipient',
  'schemaVersion',
]);
const RECIPIENT_FIELDS: ReadonlySet<string> = new Set(BRIEFING_SETTINGS_FIELDS);

const isSample = (options: BriefingSettingsRouteOptions, snapshot: Snapshot): boolean =>
  briefingModeOf({ dataMode: snapshot.dataMode, fakeFlag: options.fakeFlag === true }) === 'sample';

function consentView(options: BriefingSettingsRouteOptions): BriefingConsentView {
  const settings = options.settings.current();
  const { consent } = options.controls.current();
  const judged = consentStateOf(settings, consent, FACT_PACK_SCHEMA_VERSION);
  return {
    ...judged,
    ...(consent === null
      ? {}
      : {
          consentedAt: consent.consentedAt,
          profileName: consent.profileName,
          region: consent.region,
          modelId: consent.modelId,
        }),
  };
}

function viewOf(options: BriefingSettingsRouteOptions, snapshot: Snapshot): BriefingSettingsView {
  if (isSample(options, snapshot)) return { sampleMode: true };
  const settings = options.settings.current();
  const controls = options.controls.current();
  return {
    sampleMode: false,
    ...settings,
    enabled: isOn(controls, settings),
    periodLimit: controls.periodLimit,
    periodDays: PERIOD_DAYS,
    packSchemaVersion: FACT_PACK_SCHEMA_VERSION,
    consent: consentView(options),
    recipient: recipientOf(settings),
  };
}

const invalidInput = (fields: readonly { field: string; reason: string }[]): HttpError =>
  new HttpError(400, 'INVALID_INPUT', { fields: fields.map((f) => ({ ...f })) });

type Plain = Record<string, unknown>;
const isPlain = (v: unknown): v is Plain =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** SD-3: the body's names in their three groups; an unknown name refuses the PUT. */
function splitBody(body: unknown): { recipient: Plain; controls: Plain } {
  if (!isPlain(body)) throw invalidInput([{ field: 'body', reason: 'invalid' }]);
  const recipient: Plain = {};
  const controls: Plain = {};
  const unknown = new Set<string>();
  for (const [name, value] of Object.entries(body)) {
    if (RECIPIENT_FIELDS.has(name)) recipient[name] = value;
    else if (CONTROL_FIELDS.has(name)) controls[name] = value;
    else unknown.add(VIEW_NAMES.has(name) ? name : 'body');
  }
  if (unknown.size > 0) {
    throw invalidInput([...unknown].map((field) => ({ field, reason: 'invalid' })));
  }
  return { recipient, controls };
}

/** C53 PUT: both sections judged, then written in their order (SD-3). */
async function save(options: BriefingSettingsRouteOptions, body: unknown): Promise<void> {
  const parts = splitBody(body);
  const merged = options.settings.check(parts.recipient);
  if (!merged.ok) {
    throw invalidInput(merged.body ? [{ field: 'body', reason: 'invalid' }] : merged.fields);
  }
  const judged = mergeControlsUpdate({
    current: options.controls.current(),
    before: options.settings.current(),
    after: merged.value,
    sent: parts.controls,
    packSchemaVersion: FACT_PACK_SCHEMA_VERSION,
    factKinds: FACT_KINDS,
    now: new Date((options.now ?? Date.now)()).toISOString(),
    secrets: options.settings.tokenValues,
  });
  if (!judged.ok) {
    if (judged.status === 400) throw invalidInput(judged.fields);
    throw new HttpError(409, 'CONFLICT', { reason: judged.reason });
  }
  if (Object.keys(parts.recipient).length > 0) {
    const saved = await options.settings.save(parts.recipient);
    if (!saved.ok) {
      throw invalidInput(saved.body ? [{ field: 'body', reason: 'invalid' }] : saved.fields);
    }
  }
  if (Object.keys(parts.controls).length === 0) return;
  await options.controls.save(judged.value);
  if (judged.recorded) {
    logBriefing(options.logger, {
      event: 'briefing-consent-recorded',
      packSchemaVersion: FACT_PACK_SCHEMA_VERSION,
      routing: recipientOf(merged.value).routing,
    });
  }
}

export const briefingSettingsRoutes: FastifyPluginAsync<BriefingSettingsRouteOptions> = async (
  app,
  options,
) => {
  app.addHook('onSend', async (_req, reply, payload) => {
    reply.header('cache-control', 'no-store');
    return payload;
  });

  app.get(BRIEFING_SETTINGS_PATH, async () => {
    const snapshot = options.snapshot();
    return { data: viewOf(options, snapshot), meta: metaOf(snapshot) };
  });

  app.put(BRIEFING_SETTINGS_PATH, async (req) => {
    if (isSample(options, options.snapshot())) {
      throw new HttpError(409, 'CONFLICT', { reason: 'sample-mode' });
    }
    await save(options, req.body);
    const snapshot = options.snapshot();
    return { data: viewOf(options, snapshot), meta: metaOf(snapshot) };
  });
};
