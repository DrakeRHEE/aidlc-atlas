// U35 briefing settings rules (functional-design rules.md BR355.1, BR355.2; nfr-design
// security-design.md SD-7, reliability-design.md RD-5; logical-components.md LC-7; C53). Pure: no
// clock, no environment, no file system - main.ts passes the token values to compare once at
// start-up. Three fields only (no key or token field, AC4.3.1):
//   - profileName: empty, or 1-64 of A-Z a-z 0-9 _ . @ + = -, but never exactly `default` (the
//     administrator default profile, team practice Q4 B);
//   - region: 1-32 characters of the Region shape (a 2-4 letter partition prefix);
//   - modelId: 1-128 characters, an optional inference profile prefix, then `anthropic.<name>`.
// Every value is trimmed first; the key shapes are checked before the field shapes, and a value
// that was refused never goes back into an answer or a log.
import {
  BRIEFING_SETTINGS_FIELDS,
  type BriefingSettingsField,
  type BriefingSettingsReason,
} from '../../../shared/contracts/index.ts';
import { DEFAULT_MODEL_ID } from '../../../shared/briefing-models.ts';

export interface BriefingSettingsValue {
  readonly profileName: string;
  readonly region: string;
  readonly modelId: string;
}

/** BR355.1: the values before anything was saved. */
export const DEFAULT_BRIEFING_SETTINGS: BriefingSettingsValue = {
  profileName: '',
  region: 'us-east-1',
  modelId: DEFAULT_MODEL_ID,
};

/** FD Assumptions: U36's fields are ignored in a U35 PUT body (never saved, never refused). */
export const LATER_FIELDS: ReadonlySet<string> = new Set([
  'enabled',
  'periodLimit',
  'consentAccepted',
]);

const PROFILE = /^[A-Za-z0-9_.@+=-]{1,64}$/;
const REGION = /^[a-z]{2,4}(?:-[a-z]{2,12})+-[0-9]{1,2}$/;
const MODEL = /^(?:(?:global|us|eu|apac|jp|au|ca|us-gov)\.)?anthropic\.[A-Za-z0-9.:-]+$/;
const ACCESS_KEY_ID = /(?:AKIA|ASIA)[A-Z0-9]{16}/;
const SECRET_RUN = /[A-Za-z0-9/+=]{40,}/g;
/** Below this length a token value is not compared (the secret-guard.ts limit). */
const MIN_SECRET_LENGTH = 8;

/** The reason a field gives for a wrong shape. */
const SHAPE_REASON: Readonly<Record<BriefingSettingsField, BriefingSettingsReason>> = {
  profileName: 'invalid',
  region: 'unknown-region',
  modelId: 'invalid-model',
};

/** BR355.1: whether one trimmed value has its field's shape (`default` refused). */
export function hasShape(field: BriefingSettingsField, value: string): boolean {
  switch (field) {
    case 'profileName':
      return value === '' || (PROFILE.test(value) && value !== 'default');
    case 'region':
      return value.length <= 32 && REGION.test(value);
    default:
      return value.length <= 128 && MODEL.test(value);
  }
}

/** A 40+ run of the secret key alphabet with an upper case letter, a lower case one and a digit. */
function hasSecretRun(value: string): boolean {
  for (const run of value.match(SECRET_RUN) ?? []) {
    if (/[A-Z]/.test(run) && /[a-z]/.test(run) && /[0-9]/.test(run)) return true;
  }
  return false;
}

/** BR355.2: an access key id, a secret key shape, or a known token value. */
export function isSecretLike(value: string, secrets: readonly string[]): boolean {
  if (ACCESS_KEY_ID.test(value) || hasSecretRun(value)) return true;
  return secrets.some((s) => s.length >= MIN_SECRET_LENGTH && value.includes(s));
}

export interface FieldProblem {
  readonly field: BriefingSettingsField;
  readonly reason: BriefingSettingsReason;
}

export type MergeResult =
  | { readonly ok: true; readonly value: BriefingSettingsValue }
  | { readonly ok: false; readonly body: true }
  | { readonly ok: false; readonly body: false; readonly fields: readonly FieldProblem[] };

const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isField = (name: string): name is BriefingSettingsField =>
  (BRIEFING_SETTINGS_FIELDS as readonly string[]).includes(name);

/**
 * C53 PUT (BR355.1, BR355.2): the sent fields over the saved ones. A body that is not an object
 * or has a name other than the three fields and U36's is `body`; a value of the wrong type or
 * shape is its field's reason; a key-like value in any field refuses the request as secret-like
 * before any shape is looked at.
 */
export function mergeUpdate(
  current: BriefingSettingsValue,
  raw: unknown,
  secrets: readonly string[],
): MergeResult {
  if (!isPlain(raw)) return { ok: false, body: true };
  const names = Object.keys(raw);
  if (names.some((n) => !isField(n) && !LATER_FIELDS.has(n))) return { ok: false, body: true };
  const sent = names.filter(isField);
  const values = new Map<BriefingSettingsField, string | null>(
    sent.map((f) => [f, typeof raw[f] === 'string' ? (raw[f] as string).trim() : null]),
  );
  const secretFields = sent.filter((f) => {
    const v = values.get(f);
    return typeof v === 'string' && isSecretLike(v, secrets);
  });
  if (secretFields.length > 0) {
    return {
      ok: false,
      body: false,
      fields: secretFields.map((field) => ({ field, reason: 'secret-like' })),
    };
  }
  const wrong = sent.filter((f) => {
    const v = values.get(f);
    return v === null || v === undefined || !hasShape(f, v);
  });
  if (wrong.length > 0) {
    return {
      ok: false,
      body: false,
      fields: wrong.map((field) => ({ field, reason: SHAPE_REASON[field] })),
    };
  }
  const next = { ...current };
  for (const f of sent) next[f] = values.get(f) as string;
  return { ok: true, value: next };
}

/**
 * RD-5: the saved section, or null (the section store renames a broken file and starts from the
 * defaults): a schemaVersion other than 1, an unknown field, a value that is not a string, a
 * value outside its shape, or a key-like value. A missing field takes its default.
 */
export function parseBriefingSettings(
  raw: Record<string, unknown>,
  secrets: readonly string[] = [],
): BriefingSettingsValue | null {
  if (raw.schemaVersion !== 1) return null;
  const out: { -readonly [K in BriefingSettingsField]: string } = { ...DEFAULT_BRIEFING_SETTINGS };
  for (const [name, value] of Object.entries(raw)) {
    if (name === 'schemaVersion') continue;
    if (!isField(name) || typeof value !== 'string') return null;
    if (isSecretLike(value, secrets) || !hasShape(name, value)) return null;
    out[name] = value;
  }
  return out;
}
