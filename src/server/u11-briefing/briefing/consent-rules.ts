// U36 consent rules (functional-design rules.md BR361.1-BR361.3, BR362.1-BR362.3, BR363.1,
// BR366.6; nfr-design security-design.md SD-3, reliability-design.md RD-1; logical-components.md
// LC-1; C53). Pure: no clock, no environment, no file system - the caller passes the server's
// instant and the token values. The section `briefing-controls` (version 1) holds the switch, the
// period count limit and the last consent; U35's `briefing` section keeps the recipient.
//   - parseControls: the saved section, or null (broken: renamed beside, the defaults - off);
//   - consentStateOf: none / valid / needs-renewal by the four recipient values (Q1 A);
//   - isOn: the switch as the service reads it - on with an empty profile name is off;
//   - mergeControlsUpdate: the PUT's control fields over the saved ones, in the SD-3 order (shape
//     and key shapes, empty profile, consentFor against the values after the PUT, the consent
//     judgement), so a refused PUT writes nothing.
import {
  BRIEFING_CONSENT_FIELDS,
  type BriefingConsentField,
  type BriefingConsentState,
  type BriefingRecipientView,
  type BriefingSettingsReason,
} from '../../../shared/contracts/index.ts';
import { routingOf } from '../../../shared/briefing-routing.ts';
import { hasShape, isSecretLike, type BriefingSettingsValue } from './settings-rules.ts';
import { DEFAULT_PERIOD_LIMIT, MAX_PERIOD_LIMIT } from './usage-window.ts';

export { routingOf };

/** C53 (entities.md ConsentRecord): the last consent, one only (a new one replaces it). */
export interface ConsentRecord {
  readonly consentedAt: string;
  readonly profileName: string;
  readonly region: string;
  readonly modelId: string;
  readonly packSchemaVersion: number;
  /** What the consent modal listed (kept for the record; never used to judge). */
  readonly factKinds: readonly string[];
}

/** entities.md BriefingControls (section `briefing-controls`, version 1). */
export interface BriefingControlsValue {
  readonly enabled: boolean;
  readonly periodLimit: number;
  readonly consent: ConsentRecord | null;
}

/** BR361.1: no file means off, the default limit and no consent. */
export const DEFAULT_CONTROLS: BriefingControlsValue = {
  enabled: false,
  periodLimit: DEFAULT_PERIOD_LIMIT,
  consent: null,
};

/** SD-3: the PUT fields the controls take (the other three are U35's mergeUpdate). */
export const CONTROL_FIELDS: ReadonlySet<string> = new Set([
  'enabled',
  'periodLimit',
  'consentAccepted',
  'consentFor',
]);

const CONTROLS_KEYS: ReadonlySet<string> = new Set([
  'schemaVersion',
  'enabled',
  'periodLimit',
  'consent',
]);
const CONSENT_KEYS = [
  'consentedAt',
  'profileName',
  'region',
  'modelId',
  'packSchemaVersion',
  'factKinds',
] as const;
const FACT_KIND = /^[a-z][a-z-]{0,39}$/;
const MAX_FACT_KINDS = 20;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

type Plain = Record<string, unknown>;
const isPlain = (v: unknown): v is Plain =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const hasExactKeys = (v: Plain, keys: readonly string[]): boolean =>
  Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k));
const isLimit = (v: unknown): v is number =>
  Number.isInteger(v) && (v as number) >= 1 && (v as number) <= MAX_PERIOD_LIMIT;
const isVersion = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1;

/** The recipient text of one field: a string of its U35 shape, not empty, not key-like. */
function recipientText(
  field: 'profileName' | 'region' | 'modelId',
  value: unknown,
  secrets: readonly string[],
): value is string {
  return (
    typeof value === 'string' &&
    value !== '' &&
    !isSecretLike(value, secrets) &&
    hasShape(field, value)
  );
}

function parseConsent(raw: unknown, secrets: readonly string[]): ConsentRecord | null {
  if (!isPlain(raw) || !hasExactKeys(raw, CONSENT_KEYS)) return null;
  const at = raw.consentedAt;
  if (typeof at !== 'string' || !ISO.test(at) || Number.isNaN(Date.parse(at))) return null;
  for (const field of ['profileName', 'region', 'modelId'] as const) {
    if (!recipientText(field, raw[field], secrets)) return null;
  }
  if (!isVersion(raw.packSchemaVersion)) return null;
  const kinds = raw.factKinds;
  if (!Array.isArray(kinds) || kinds.length > MAX_FACT_KINDS) return null;
  if (!kinds.every((k) => typeof k === 'string' && FACT_KIND.test(k))) return null;
  return {
    consentedAt: at,
    profileName: raw.profileName as string,
    region: raw.region as string,
    modelId: raw.modelId as string,
    packSchemaVersion: raw.packSchemaVersion,
    factKinds: [...(kinds as string[])],
  };
}

/**
 * BR361.1, NFR2.364: the saved controls, or null - a version other than 1, an unknown field, a
 * value of the wrong type or range, or a consent text outside its U35 shape or key-like. A missing
 * field takes its default (a file without `consent` has none).
 */
export function parseControls(
  raw: Record<string, unknown>,
  secrets: readonly string[] = [],
): BriefingControlsValue | null {
  if (raw.schemaVersion !== 1) return null;
  if (Object.keys(raw).some((k) => !CONTROLS_KEYS.has(k))) return null;
  const enabled = raw.enabled ?? DEFAULT_CONTROLS.enabled;
  const periodLimit = raw.periodLimit ?? DEFAULT_CONTROLS.periodLimit;
  if (typeof enabled !== 'boolean' || !isLimit(periodLimit)) return null;
  if (raw.consent === undefined || raw.consent === null) {
    return { enabled, periodLimit, consent: null };
  }
  const consent = parseConsent(raw.consent, secrets);
  return consent === null ? null : { enabled, periodLimit, consent };
}

/** BR361.1: the switch as read - on with an empty profile name (a hand-edited file) is off. */
export const isOn = (controls: BriefingControlsValue, settings: BriefingSettingsValue): boolean =>
  controls.enabled && settings.profileName !== '';

export interface ConsentJudgement {
  readonly state: BriefingConsentState;
  /** needs-renewal only: what differs, in BRIEFING_CONSENT_FIELDS order. */
  readonly changed?: readonly BriefingConsentField[];
}

/** BR362.2: the consent state of the current recipient and pack version. */
export function consentStateOf(
  settings: BriefingSettingsValue,
  consent: ConsentRecord | null,
  packSchemaVersion: number,
): ConsentJudgement {
  if (consent === null) return { state: 'none' };
  const now = { ...settings, packSchemaVersion };
  const changed = BRIEFING_CONSENT_FIELDS.filter((f) => consent[f] !== now[f]);
  return changed.length === 0 ? { state: 'valid' } : { state: 'needs-renewal', changed };
}

/** BR363.1 (C53 recipient): the saved recipient with its routing; no account id (Q2 A). */
export function recipientOf(settings: BriefingSettingsValue): BriefingRecipientView {
  const routing = routingOf(settings.modelId);
  return {
    profileName: settings.profileName,
    region: settings.region,
    modelId: settings.modelId,
    routing,
    crossRegion: routing !== 'single',
  };
}

/** The 400 field of a controls problem (the U35 shape plus the U36 names). */
export interface ControlsProblem {
  readonly field: 'enabled' | 'periodLimit' | 'consentAccepted' | 'consentFor' | 'profileName';
  readonly reason: BriefingSettingsReason;
}

export type ControlsMerge =
  | {
      readonly ok: true;
      readonly value: BriefingControlsValue;
      /** A consent was recorded by this PUT (the `briefing-consent-recorded` line). */
      readonly recorded: boolean;
    }
  | { readonly ok: false; readonly status: 400; readonly fields: readonly ControlsProblem[] }
  | {
      readonly ok: false;
      readonly status: 409;
      readonly reason: 'consent-required' | 'consent-stale';
    };

export interface ControlsMergeInput {
  readonly current: BriefingControlsValue;
  /** The recipient before and after U35's mergeUpdate of the same PUT. */
  readonly before: BriefingSettingsValue;
  readonly after: BriefingSettingsValue;
  /** The PUT body's control fields only (CONTROL_FIELDS). */
  readonly sent: Readonly<Record<string, unknown>>;
  readonly packSchemaVersion: number;
  readonly factKinds: readonly string[];
  /** The server's instant of the PUT (ISO). */
  readonly now: string;
  readonly secrets: readonly string[];
}

const fail = (field: ControlsProblem['field'], reason: BriefingSettingsReason): ControlsMerge => ({
  ok: false,
  status: 400,
  fields: [{ field, reason }],
});

/** BR366.6: an integer from 1 to MAX_PERIOD_LIMIT. */
function limitProblem(value: unknown): BriefingSettingsReason | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) return 'invalid';
  if (value < 1) return 'not-positive';
  return value > MAX_PERIOD_LIMIT ? 'invalid' : null;
}

/** BR362.1: the consentFor body - exactly the four values, each of its shape. */
function consentForOf(value: unknown, secrets: readonly string[]): ConsentFor | 'secret' | null {
  if (!isPlain(value) || !hasExactKeys(value, BRIEFING_CONSENT_FIELDS)) return null;
  const texts = [value.profileName, value.region, value.modelId];
  if (texts.some((t) => typeof t === 'string' && isSecretLike(t, secrets))) return 'secret';
  if (!texts.every((t) => typeof t === 'string') || !isVersion(value.packSchemaVersion)) {
    return null;
  }
  return value as unknown as ConsentFor;
}

type ConsentFor = Readonly<Record<BriefingConsentField, string | number>>;

/** The shape step of SD-3 (1): each sent control field of its type and range. */
function shapeProblem(
  sent: Readonly<Record<string, unknown>>,
  secrets: readonly string[],
): ControlsMerge | ConsentFor | null {
  if (sent.enabled !== undefined && typeof sent.enabled !== 'boolean') {
    return fail('enabled', 'invalid');
  }
  if (sent.periodLimit !== undefined) {
    const reason = limitProblem(sent.periodLimit);
    if (reason !== null) return fail('periodLimit', reason);
  }
  if (sent.consentAccepted !== undefined && typeof sent.consentAccepted !== 'boolean') {
    return fail('consentAccepted', 'invalid');
  }
  if (sent.consentFor === undefined) return null;
  const consentFor = consentForOf(sent.consentFor, secrets);
  if (consentFor === 'secret') return fail('consentFor', 'secret-like');
  return consentFor ?? fail('consentFor', 'invalid');
}

const sameRecipient = (a: BriefingSettingsValue, b: BriefingSettingsValue): boolean =>
  a.profileName === b.profileName && a.region === b.region && a.modelId === b.modelId;

/** BR362.1: the consent the PUT records, or the 400 / 409 that refuses it. */
function recordedConsent(
  input: ControlsMergeInput,
  enabledAfter: boolean,
  consentFor: ConsentFor | null,
): ConsentRecord | ControlsMerge {
  if (!enabledAfter) return fail('consentAccepted', 'invalid');
  if (consentFor === null) return fail('consentFor', 'invalid');
  const after = { ...input.after, packSchemaVersion: input.packSchemaVersion };
  if (BRIEFING_CONSENT_FIELDS.some((f) => consentFor[f] !== after[f])) {
    return { ok: false, status: 409, reason: 'consent-stale' };
  }
  return {
    consentedAt: input.now,
    profileName: input.after.profileName,
    region: input.after.region,
    modelId: input.after.modelId,
    packSchemaVersion: input.packSchemaVersion,
    factKinds: [...input.factKinds],
  };
}

const isMerge = (v: unknown): v is ControlsMerge =>
  isPlain(v) && typeof (v as { ok?: unknown }).ok === 'boolean';

/**
 * C53 PUT (BR361.2, BR361.3, BR362.1, BR362.3, BR366.6; SD-3): the sent control fields over the
 * saved ones. The consent is judged only when the PUT turns the switch on, or changes the
 * recipient while it stays on; switching off and a limit-only PUT are always saved.
 */
export function mergeControlsUpdate(input: ControlsMergeInput): ControlsMerge {
  const { current, sent } = input;
  const shaped = shapeProblem(sent, input.secrets);
  if (shaped !== null && isMerge(shaped)) return shaped;
  const consentFor = shaped;
  const enabledAfter = (sent.enabled as boolean | undefined) ?? current.enabled;
  if (enabledAfter && input.after.profileName === '') return fail('profileName', 'empty');
  let consent = current.consent;
  let recorded = false;
  if (sent.consentAccepted === true) {
    const made = recordedConsent(input, enabledAfter, consentFor);
    if (isMerge(made)) return made;
    consent = made;
    recorded = true;
  }
  const turnsOn = enabledAfter && !current.enabled;
  const changesWhileOn =
    enabledAfter && current.enabled && !sameRecipient(input.before, input.after);
  if (turnsOn || changesWhileOn) {
    const judged = consentStateOf(input.after, consent, input.packSchemaVersion);
    if (judged.state !== 'valid') return { ok: false, status: 409, reason: 'consent-required' };
  }
  const periodLimit = (sent.periodLimit as number | undefined) ?? current.periodLimit;
  return { ok: true, value: { enabled: enabledAfter, periodLimit, consent }, recorded };
}
