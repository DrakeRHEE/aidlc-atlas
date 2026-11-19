// U33 briefing cache entry codec (entities.md BriefingCacheEntry; rules.md BR336.2;
// security-design.md SC-6). Pure: no clock, no file system, no network. A cache file is not
// trusted: it is parsed without a reviver and copied field by field into new objects, so only
// known fields of the right type and size come through.
//   - a root, key, usage, briefing, sentence or evidence object with any other field (the
//     `__proto__`, `constructor` and `prototype` keys included) is `unknown-field`;
//   - another version is `version`; text that is not JSON or a field of the wrong type or size is
//     `corrupt`;
//   - the key id made again from the six key values must equal the file name's stem, else
//     `key-mismatch`.
// U35 (BR354.1, reliability-design.md RD-4): the entry version is 2 with the root field
// `estimatedCostCents` (whole cents or null). A version 1 entry is still read with its own field
// list and comes back with a null cost; any other version is `version`. The encoder writes 2.
import {
  BRIEFING_VERDICTS,
  FACT_UNITS,
  MAX_KEY_LENGTH,
  OUTPUT_LIMITS,
  type BriefingEvidence,
  type BriefingVerdict,
} from '../../../shared/contracts/index.ts';
import { FACT_SOURCES, LABEL_MAX_CODE_POINTS } from './fact-pack.ts';
import { keyIdOf, type BriefingKey } from './key.ts';
import type { VerifiedBriefing, VerifiedSentence } from './verify.ts';

export const CACHE_ENTRY_VERSION = 2;

export interface BriefingCacheEntry {
  readonly version: number;
  readonly key: BriefingKey;
  readonly generatedAt: string;
  /** The pack's reference instant (asOfHour). */
  readonly asOf: string;
  readonly model: string;
  readonly usage: { readonly inputTokens: number; readonly outputTokens: number };
  readonly briefing: VerifiedBriefing;
  /** U35 (BR354.1): worked out once when the entry was made; null when the price is unknown. */
  readonly estimatedCostCents: number | null;
}

export type DiscardReason = 'corrupt' | 'unknown-field' | 'version' | 'key-mismatch';

export type DecodeResult =
  | { readonly ok: true; readonly entry: BriefingCacheEntry }
  | { readonly ok: false; readonly reason: DiscardReason };

const ROOT_FIELDS_V1 = ['version', 'key', 'generatedAt', 'asOf', 'model', 'usage', 'briefing'];
const ROOT_FIELDS = [...ROOT_FIELDS_V1, 'estimatedCostCents'];

/** RD-4: the root field list of a version this codec reads, or null for any other version. */
export function rootFieldsOf(version: unknown): readonly string[] | null {
  if (version === 1) return ROOT_FIELDS_V1;
  if (version === CACHE_ENTRY_VERSION) return ROOT_FIELDS;
  return null;
}
const KEY_FIELDS = ['scopeKind', 'scopeKey', 'lang', 'packHash', 'modelId', 'promptVersion'];
const USAGE_FIELDS = ['inputTokens', 'outputTokens'];
const BRIEFING_FIELDS = [
  'summary',
  'verdict',
  'items',
  'anomalyNotes',
  'nextDecisions',
  'droppedCount',
  'allDropped',
];
const SENTENCE_FIELDS = ['text', 'factIds', 'evidence'];
const EVIDENCE_FIELDS = ['factId', 'label', 'value', 'unit', 'source'];

const PACK_HASH = /^[0-9a-f]{64}$/;
const FACT_ID = /^f-[1-9]\d*$/;
const ENUM_VALUE = /^[a-z][a-z0-9-]{0,39}$/;
const VERDICTS: ReadonlySet<string> = new Set(BRIEFING_VERDICTS);
const UNITS: ReadonlySet<string> = new Set(FACT_UNITS);
const SOURCES: ReadonlySet<string> = new Set(FACT_SOURCES);
/** Summary + items + notes + decisions at their maximum (1 + 5 + 5 + 3). */
const MAX_SENTENCES = 14;

/** Thrown inside the decoder only; the reason leaves as a value. */
class Reject extends Error {
  readonly reason: DiscardReason;
  constructor(reason: DiscardReason) {
    super(reason);
    this.reason = reason;
  }
}

type Plain = Record<string, unknown>;

/** A plain object whose own keys are exactly `fields` (unknown-field / corrupt otherwise). */
function objectOf(value: unknown, fields: readonly string[]): Plain {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Reject('corrupt');
  }
  const own = Object.keys(value);
  if (own.some((k) => !fields.includes(k))) throw new Reject('unknown-field');
  if (fields.some((k) => !Object.hasOwn(value, k))) throw new Reject('corrupt');
  return value as Plain;
}

function text(value: unknown, min: number, max: number): string {
  if (typeof value !== 'string') throw new Reject('corrupt');
  const length = Array.from(value).length;
  if (length < min || length > max) throw new Reject('corrupt');
  return value;
}

function count(value: unknown, max = Number.MAX_SAFE_INTEGER): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0 || (value as number) > max) {
    throw new Reject('corrupt');
  }
  return value as number;
}

/** U35: whole cents at or above 0, or null. */
function costOf(value: unknown): number | null {
  return value === null ? null : count(value);
}

function instant(value: unknown): string {
  const s = text(value, 1, 40);
  if (Number.isNaN(Date.parse(s))) throw new Reject('corrupt');
  return s;
}

function oneOf<T extends string>(value: unknown, allowed: ReadonlySet<string>): T {
  if (typeof value !== 'string' || !allowed.has(value)) throw new Reject('corrupt');
  return value as T;
}

function listOf<T>(value: unknown, max: number, item: (v: unknown) => T): T[] {
  if (!Array.isArray(value) || value.length > max) throw new Reject('corrupt');
  return value.map(item);
}

function keyOf(value: unknown): BriefingKey {
  const k = objectOf(value, KEY_FIELDS);
  const packHash = text(k.packHash, 64, 64);
  if (!PACK_HASH.test(packHash)) throw new Reject('corrupt');
  return {
    // U44 (BR441.3, BR445.1): the org scope's entries (scope key 'org'); the earlier versions of
    // this codec read an org file as corrupt and remove that file only.
    scopeKind: oneOf(k.scopeKind, new Set(['org', 'space', 'intent'])),
    scopeKey: text(k.scopeKey, 1, MAX_KEY_LENGTH),
    lang: oneOf(k.lang, new Set(['ko', 'en'])),
    packHash,
    modelId: text(k.modelId, 1, 200),
    promptVersion: text(k.promptVersion, 1, 64),
  };
}

function evidenceValue(value: unknown): number | boolean | string {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string' && ENUM_VALUE.test(value)) return value;
  throw new Reject('corrupt');
}

function evidenceOf(value: unknown): BriefingEvidence {
  const e = objectOf(value, EVIDENCE_FIELDS);
  const factId = text(e.factId, 3, 12);
  if (!FACT_ID.test(factId)) throw new Reject('corrupt');
  return {
    factId,
    label: text(e.label, 0, LABEL_MAX_CODE_POINTS * 2),
    value: evidenceValue(e.value),
    unit: oneOf(e.unit, UNITS),
    source: oneOf(e.source, SOURCES),
  };
}

function sentenceOf(value: unknown): VerifiedSentence {
  const s = objectOf(value, SENTENCE_FIELDS);
  const factIds = listOf(s.factIds, OUTPUT_LIMITS.factIdsMax, (id) => {
    const v = text(id, 3, 12);
    if (!FACT_ID.test(v)) throw new Reject('corrupt');
    return v;
  });
  return {
    text: text(s.text, 1, OUTPUT_LIMITS.textMax),
    factIds,
    evidence: listOf(s.evidence, OUTPUT_LIMITS.factIdsMax, evidenceOf),
  };
}

function briefingOf(value: unknown): VerifiedBriefing {
  const b = objectOf(value, BRIEFING_FIELDS);
  if (typeof b.allDropped !== 'boolean') throw new Reject('corrupt');
  return {
    summary: b.summary === null ? null : sentenceOf(b.summary),
    verdict: oneOf<BriefingVerdict>(b.verdict, VERDICTS),
    items: listOf(b.items, OUTPUT_LIMITS.items[1], sentenceOf),
    anomalyNotes: listOf(b.anomalyNotes, OUTPUT_LIMITS.anomalyNotes[1], sentenceOf),
    nextDecisions: listOf(b.nextDecisions, OUTPUT_LIMITS.nextDecisions[1], sentenceOf),
    droppedCount: count(b.droppedCount, MAX_SENTENCES),
    allDropped: b.allDropped,
  };
}

/** The file text of an entry (field order fixed by the object literal). */
export function encodeEntry(entry: BriefingCacheEntry): string {
  return JSON.stringify(entry);
}

/** SC-6: a strict copy of a cache file's entry, or why the file is discarded. */
export function decodeEntry(fileName: string, raw: string): DecodeResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: 'corrupt' };
  }
  try {
    // Another version may have other fields: its number is read before the field list.
    const version = (parsed as { version?: unknown } | null)?.version;
    const fields = rootFieldsOf(version);
    if (typeof parsed === 'object' && parsed !== null && fields === null) {
      throw new Reject(version === undefined ? 'corrupt' : 'version');
    }
    const root = objectOf(parsed, fields ?? ROOT_FIELDS);
    const key = keyOf(root.key);
    const usage = objectOf(root.usage, USAGE_FIELDS);
    const entry: BriefingCacheEntry = {
      version: CACHE_ENTRY_VERSION,
      key,
      generatedAt: instant(root.generatedAt),
      asOf: instant(root.asOf),
      model: text(root.model, 1, 200),
      usage: { inputTokens: count(usage.inputTokens), outputTokens: count(usage.outputTokens) },
      briefing: briefingOf(root.briefing),
      // A version 1 entry has no cost: it reads as unknown (BR354.1).
      estimatedCostCents: version === 1 ? null : costOf(root.estimatedCostCents),
    };
    if (`${keyIdOf(key)}.json` !== fileName) return { ok: false, reason: 'key-mismatch' };
    return { ok: true, entry };
  } catch (err) {
    if (err instanceof Reject) return { ok: false, reason: err.reason };
    throw err;
  }
}
