// U33 BriefingKey (ADR-005; rules.md BR336.1; scalability-design.md section 2). Pure: only
// node:crypto. The key is scope + language + pack hash + model + prompt version; the snapshot id
// is not part of it, so a re-read that changes nothing in the pack keeps the same key.
//   - keyId = the first 32 hex of SHA-256 of the six values as a JSON array (no separator can
//     make two different keys collide);
//   - the running-job and failure index key is the JSON array of (scope kind, scope key, lang).
import { createHash } from 'node:crypto';
import type { BriefingLang, BriefingScopeKind } from '../../../shared/contracts/index.ts';

export interface BriefingKey {
  readonly scopeKind: BriefingScopeKind;
  readonly scopeKey: string;
  readonly lang: BriefingLang;
  readonly packHash: string;
  readonly modelId: string;
  readonly promptVersion: string;
}

export const KEY_ID_LENGTH = 32;

/** BR336.1: the cache file name stem and memory index key. */
export function keyIdOf(key: BriefingKey): string {
  const parts = [
    key.scopeKind,
    key.scopeKey,
    key.lang,
    key.packHash,
    key.modelId,
    key.promptVersion,
  ];
  return createHash('sha256')
    .update(JSON.stringify(parts), 'utf8')
    .digest('hex')
    .slice(0, KEY_ID_LENGTH);
}

/** One running job and one failure record per (scope, language). */
export function scopeLangKeyOf(
  scopeKind: BriefingScopeKind,
  scopeKey: string,
  lang: BriefingLang,
): string {
  return JSON.stringify([scopeKind, scopeKey, lang]);
}

/** The cache file name of a key id. */
export const fileNameOf = (keyId: string): string => `${keyId}.json`;
