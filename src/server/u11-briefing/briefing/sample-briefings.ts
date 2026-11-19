// U36 fixed sample briefings (functional-design rules.md BR368.1, BR368.4, BR368.5; entities.md
// SampleBriefingFile; nfr-design reliability-design.md RD-4, performance-design.md PD-5;
// logical-components.md LC-3). Pure: the text of demo/briefing-samples.json comes in (U7 reads the
// file, main.ts passes it); nothing is read here. The file is
// `{ schemaVersion: 1, marker: 'atlas-briefing-samples-v1', samples: [...] }`; every sample is
// checked on its own - its scope, language, pack hash and a model-output shape that the verifier
// accepts - so one broken sample is left out and the others stay. Not JSON, another version or
// another marker means no sample at all. The pack hash is kept for the tests (BR368.5) and never
// used to judge at run time: the verifier drops what no longer matches the demo pack.
// U44 (rules.md BR444.1; logical-components.md LC-10): a sample of the org scope has the kind
// 'org' and the key 'org' (the org scope's cache key); an org sample with another key is left out.
import {
  MAX_KEY_LENGTH,
  type BriefingLang,
  type BriefingScopeKind,
} from '../../../shared/contracts/index.ts';
import { scopeLangKeyOf } from './key.ts';
import { checkShape } from './verify.ts';

/** PD-5: the file's marker (SERVER_ONLY_TEXTS keeps it out of every web bundle). */
export const SAMPLE_FILE_MARKER = 'atlas-briefing-samples-v1';
export const SAMPLE_SCHEMA_VERSION = 1;
/** U44 (BR441.3): the one key of the org scope. */
export const ORG_SCOPE_KEY = 'org';

/** entities.md SampleBriefing: one scope and language with a model-shaped output. */
export interface SampleBriefing {
  readonly scope: { readonly kind: BriefingScopeKind; readonly key: string };
  readonly lang: BriefingLang;
  readonly packHash: string;
  readonly output: unknown;
}

/** Why the whole file gave no sample (the `briefing-samples-unreadable` reason). */
export type SampleFileReason = 'not-json' | 'bad-shape' | 'version' | 'marker';

export type SampleParse =
  | {
      readonly ok: true;
      readonly samples: ReadonlyMap<string, SampleBriefing>;
      /** Samples left out (a wrong shape, or a second one of the same scope and language). */
      readonly dropped: number;
    }
  | { readonly ok: false; readonly reason: SampleFileReason };

const SAMPLE_KEYS = ['scope', 'lang', 'packHash', 'output'] as const;
const PACK_HASH = /^[0-9a-f]{64}$/;

type Plain = Record<string, unknown>;
const isPlain = (v: unknown): v is Plain =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const hasExactKeys = (v: Plain, keys: readonly string[]): boolean =>
  Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k));
const isScopedKind = (kind: unknown): kind is 'space' | 'intent' =>
  kind === 'space' || kind === 'intent';

/** The memory key of one sample: the briefing job key of its scope and language. */
export const sampleKeyOf = (kind: BriefingScopeKind, key: string, lang: BriefingLang): string =>
  scopeLangKeyOf(kind, key, lang);

function sampleOf(value: unknown): SampleBriefing | null {
  if (!isPlain(value) || !hasExactKeys(value, SAMPLE_KEYS)) return null;
  const scope = value.scope;
  if (!isPlain(scope) || !hasExactKeys(scope, ['kind', 'key'])) return null;
  if (scope.kind === 'org' ? scope.key !== ORG_SCOPE_KEY : !isScopedKind(scope.kind)) return null;
  if (typeof scope.key !== 'string' || scope.key === '' || scope.key.length > MAX_KEY_LENGTH) {
    return null;
  }
  if (value.lang !== 'ko' && value.lang !== 'en') return null;
  if (typeof value.packHash !== 'string' || !PACK_HASH.test(value.packHash)) return null;
  if (checkShape(value.output) === null) return null;
  return {
    // Checked above: 'org' with the key 'org', or 'space' / 'intent'.
    scope: { kind: scope.kind as BriefingScopeKind, key: scope.key },
    lang: value.lang,
    packHash: value.packHash,
    output: value.output,
  };
}

/** RD-4: the samples of the file text, one by one (BR368.4). */
export function parseSampleFile(text: string): SampleParse {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'not-json' };
  }
  if (!isPlain(raw) || !Array.isArray(raw.samples)) return { ok: false, reason: 'bad-shape' };
  if (raw.schemaVersion !== SAMPLE_SCHEMA_VERSION) return { ok: false, reason: 'version' };
  if (raw.marker !== SAMPLE_FILE_MARKER) return { ok: false, reason: 'marker' };
  const samples = new Map<string, SampleBriefing>();
  let dropped = 0;
  for (const item of raw.samples) {
    const sample = sampleOf(item);
    const key = sample && sampleKeyOf(sample.scope.kind, sample.scope.key, sample.lang);
    if (sample === null || samples.has(key!)) {
      dropped += 1;
      continue;
    }
    samples.set(key!, sample);
  }
  return { ok: true, samples, dropped };
}
