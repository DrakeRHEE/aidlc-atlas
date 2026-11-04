// BR44.1 field checks of a catalog entry and the BR44.2 re-check when a saved catalog is read
// (security-design.md NFR2.33-NFR2.35). The route schemas check the body's shape only, because
// Fastify's Ajv runs with removeAdditional and coerceTypes and would silently drop or convert
// values instead of refusing them; every field is checked here:
//   - text fields with typeof, trimmed, length limits, no control characters (a description
//     may keep '\n'), no token value of a registered source or AIDLC_ATLAS_* variable;
//   - the harness maps must be plain objects whose keys are the six known harnesses (so
//     `__proto__` is refused) and whose values have the right type;
//   - docLink must be an ASCII http: or https: address without user info (WHATWG URL);
//   - names may not repeat in NFKC + lower case; at most 500 entries.
// Problems come back as { field, reason } with fixed words - never the value sent. Results are
// copied key by key into objects without a prototype. No RegExp is built (NFR2.34).
import {
  HARNESSES,
  isKnownHarness,
  MAX_CATALOG_DESCRIPTION_LENGTH,
  MAX_CATALOG_DOC_LINK_LENGTH,
  MAX_CATALOG_ENTRIES,
  MAX_CATALOG_NAME_LENGTH,
  MAX_CATALOG_TOOL_LENGTH,
  MAX_PLUGIN_ID_LENGTH,
  type CatalogEntry,
  type CatalogFieldReason,
  type KnownHarness,
} from '../../../shared/contracts/index.ts';
import { hasControlChar, isAscii, isPrintableAsciiWord, nfkcLower } from '../rules/text.ts';

export interface FieldProblem {
  readonly field: string;
  readonly reason: CatalogFieldReason;
}

/** A checked entry without its id and time (what a save turns into a CatalogEntry). */
export interface CheckedEntry {
  readonly name: string;
  readonly tool: string;
  readonly harnessAvailability: Readonly<Record<KnownHarness, boolean>>;
  readonly pluginIds: Readonly<Partial<Record<KnownHarness, string>>>;
  readonly description: string | null;
  readonly docLink: string | null;
}

export type EntryCheck =
  | { readonly ok: true; readonly entry: CheckedEntry }
  | { readonly ok: false; readonly fields: readonly FieldProblem[] };

export interface CheckContext {
  /** NFKC + lower-case names of the other entries (the edited one left out). */
  readonly takenNames: ReadonlySet<string>;
  /** Token values that may not appear in any text field (secretValues, BR6.6). */
  readonly secrets: readonly string[];
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

type SafeUrl =
  | { readonly ok: true; readonly href: string }
  | { readonly ok: false; readonly reason: 'not-ascii' | 'not-http-url' | 'has-credentials' };

/** NFR2.34: an ASCII http(s) address without user info, as the WHATWG URL parser reads it. */
export function toSafeHttpUrl(text: string): SafeUrl {
  if (!isAscii(text)) return { ok: false, reason: 'not-ascii' };
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { ok: false, reason: 'not-http-url' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, reason: 'not-http-url' };
  }
  if (url.username !== '' || url.password !== '') return { ok: false, reason: 'has-credentials' };
  return { ok: true, href: url.href };
}

interface TextRule {
  readonly max: number;
  readonly required: boolean;
  readonly allowNewline?: boolean;
  /**
   * Count characters as code points (an emoji is one), not UTF-16 units. Used for the free
   * text fields; docLink and plugin ids are ASCII, where both counts are the same.
   */
  readonly codePoints?: boolean;
}

/** Number of code points ([...text].length), counted without building an array. */
function codePointLength(text: string): number {
  let n = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    // A low surrogate after a high one belongs to the same code point.
    const isLow = code >= 0xdc00 && code <= 0xdfff;
    const prev = i > 0 ? text.charCodeAt(i - 1) : 0;
    if (!(isLow && prev >= 0xd800 && prev <= 0xdbff)) n += 1;
  }
  return n;
}

type TextResult = { value: string | null; problem: CatalogFieldReason | null };

function checkText(raw: unknown, rule: TextRule, secrets: readonly string[]): TextResult {
  const missing: TextResult = { value: null, problem: rule.required ? 'required' : null };
  if (raw === undefined || raw === null) return missing;
  if (typeof raw !== 'string') return { value: null, problem: 'type' };
  const text = raw.trim();
  if (text === '') return missing;
  const length = rule.codePoints ? codePointLength(text) : text.length;
  if (length > rule.max) return { value: null, problem: 'too-long' };
  if (hasControlChar(text, rule.allowNewline ?? false))
    return { value: null, problem: 'control-char' };
  if (secrets.some((s) => text.includes(s))) return { value: null, problem: 'contains-token' };
  return { value: text, problem: null };
}

function checkDocLink(raw: unknown, secrets: readonly string[]): TextResult {
  const text = checkText(raw, { max: MAX_CATALOG_DOC_LINK_LENGTH, required: false }, secrets);
  if (text.problem !== null || text.value === null) return text;
  const url = toSafeHttpUrl(text.value);
  if (!url.ok) return { value: null, problem: url.reason };
  if (url.href.length > MAX_CATALOG_DOC_LINK_LENGTH) return { value: null, problem: 'too-long' };
  return { value: url.href, problem: null };
}

/** Keys of a harness map: every key must be a known harness (unknown-harness otherwise). */
function harnessKeys(raw: unknown, field: string, problems: FieldProblem[]): KnownHarness[] | null {
  if (raw === undefined || raw === null) return [];
  if (!isPlainObject(raw)) {
    problems.push({ field, reason: 'type' });
    return null;
  }
  const keys = Object.keys(raw);
  if (keys.some((k) => !isKnownHarness(k))) {
    // The key itself is never echoed (it is a value the person sent).
    problems.push({ field, reason: 'unknown-harness' });
    return null;
  }
  return keys as KnownHarness[];
}

function checkAvailability(raw: unknown, problems: FieldProblem[]): Record<KnownHarness, boolean> {
  const out = Object.create(null) as Record<KnownHarness, boolean>;
  for (const h of HARNESSES) out[h] = false;
  const keys = harnessKeys(raw, 'harnessAvailability', problems);
  for (const key of keys ?? []) {
    const value = (raw as Record<string, unknown>)[key];
    if (typeof value !== 'boolean')
      problems.push({ field: `harnessAvailability.${key}`, reason: 'type' });
    else out[key] = value;
  }
  return out;
}

function checkPluginIds(
  raw: unknown,
  secrets: readonly string[],
  problems: FieldProblem[],
): Partial<Record<KnownHarness, string>> {
  const out = Object.create(null) as Partial<Record<KnownHarness, string>>;
  const keys = harnessKeys(raw, 'pluginIds', problems);
  for (const key of keys ?? []) {
    const field = `pluginIds.${key}`;
    const text = checkText(
      (raw as Record<string, unknown>)[key],
      { max: MAX_PLUGIN_ID_LENGTH, required: false },
      secrets,
    );
    if (text.problem !== null) problems.push({ field, reason: text.problem });
    else if (text.value !== null && !isPrintableAsciiWord(text.value))
      problems.push({ field, reason: 'not-ascii' });
    else if (text.value !== null) out[key] = text.value;
  }
  return out;
}

/** BR44.1: checks one entry of a save request; every problem is listed. */
export function checkEntry(input: unknown, ctx: CheckContext): EntryCheck {
  if (!isPlainObject(input)) return { ok: false, fields: [{ field: 'entry', reason: 'type' }] };
  const problems: FieldProblem[] = [];
  const add = (field: string, result: TextResult): string | null => {
    if (result.problem !== null) problems.push({ field, reason: result.problem });
    return result.value;
  };
  const name = add(
    'name',
    checkText(
      input.name,
      { max: MAX_CATALOG_NAME_LENGTH, required: true, codePoints: true },
      ctx.secrets,
    ),
  );
  if (name !== null && ctx.takenNames.has(nfkcLower(name))) {
    problems.push({ field: 'name', reason: 'duplicate' });
  }
  const tool = add(
    'tool',
    checkText(
      input.tool,
      { max: MAX_CATALOG_TOOL_LENGTH, required: true, codePoints: true },
      ctx.secrets,
    ),
  );
  const description = add(
    'description',
    checkText(
      input.description,
      {
        max: MAX_CATALOG_DESCRIPTION_LENGTH,
        required: false,
        allowNewline: true,
        codePoints: true,
      },
      ctx.secrets,
    ),
  );
  const docLink = add('docLink', checkDocLink(input.docLink, ctx.secrets));
  const harnessAvailability = checkAvailability(input.harnessAvailability, problems);
  const pluginIds = checkPluginIds(input.pluginIds, ctx.secrets, problems);
  if (problems.length > 0 || name === null || tool === null) {
    return { ok: false, fields: problems };
  }
  return { ok: true, entry: { name, tool, harnessAvailability, pluginIds, description, docLink } };
}

/** BR44.1 too-many: a new entry would make more than 500. */
export const tooMany = (count: number): boolean => count >= MAX_CATALOG_ENTRIES;

const ID_PREFIX = 'cat-';
const ID_LENGTH = 12;

/** 'cat-' + 12 lower-case letters or digits. */
export function isCatalogId(value: unknown): value is string {
  if (typeof value !== 'string' || !value.startsWith(ID_PREFIX)) return false;
  const rest = value.slice(ID_PREFIX.length);
  if (rest.length !== ID_LENGTH) return false;
  for (let i = 0; i < rest.length; i += 1) {
    const code = rest.charCodeAt(i);
    const isDigit = code >= 0x30 && code <= 0x39;
    const isLower = code >= 0x61 && code <= 0x7a;
    if (!isDigit && !isLower) return false;
  }
  return true;
}

const ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

/** A new catalog id from random bytes (tech-stack-decisions.md: node:crypto randomBytes). */
export function catalogIdFrom(bytes: Uint8Array): string {
  let out = ID_PREFIX;
  for (let i = 0; i < ID_LENGTH; i += 1) out += ID_ALPHABET[(bytes[i] ?? 0) % ID_ALPHABET.length];
  return out;
}

const isTime = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v));

export interface ReadCheck {
  readonly entry: CatalogEntry | null;
  /** The saved docLink was not a safe http(s) address and was blanked. */
  readonly linkBlanked: boolean;
}

/**
 * BR44.2: re-checks one saved entry (a hand-edited file may hold anything). An entry failing
 * the checks is left out (null); a bad docLink alone is blanked instead. Names already taken
 * by an earlier entry leave the later one out. Saved token values are not looked for here
 * (U2 refused them at write time).
 */
export function readStoredEntry(raw: unknown, takenNames: Set<string>): ReadCheck {
  const none: ReadCheck = { entry: null, linkBlanked: false };
  if (!isPlainObject(raw) || !isCatalogId(raw.catalogId) || !isTime(raw.updatedAt)) return none;
  const checked = checkEntry(raw, { takenNames, secrets: [] });
  let linkBlanked = false;
  let entry: CheckedEntry;
  if (checked.ok) entry = checked.entry;
  else if (checked.fields.every((f) => f.field === 'docLink')) {
    const again = checkEntry({ ...raw, docLink: null }, { takenNames, secrets: [] });
    if (!again.ok) return none;
    entry = again.entry;
    linkBlanked = true;
  } else return none;
  takenNames.add(nfkcLower(entry.name));
  return {
    entry: Object.freeze({ catalogId: raw.catalogId, ...entry, updatedAt: raw.updatedAt }),
    linkBlanked,
  };
}

/** The saved form of an entry: empty optional fields are not written (BR44.1). */
export function toStored(entry: CatalogEntry): Record<string, unknown> {
  return {
    catalogId: entry.catalogId,
    name: entry.name,
    tool: entry.tool,
    harnessAvailability: { ...entry.harnessAvailability },
    pluginIds: { ...entry.pluginIds },
    ...(entry.description !== null ? { description: entry.description } : {}),
    ...(entry.docLink !== null ? { docLink: entry.docLink } : {}),
    updatedAt: entry.updatedAt,
  };
}
