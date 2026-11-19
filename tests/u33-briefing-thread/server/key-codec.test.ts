// U33 key and cache entry codec (BR336.1, BR336.2; security-design.md SC-6, S7): the key id is the
// first 32 hex of SHA-256 over the JSON array of the six values (a fixed value, no separator
// collision); an entry goes there and back; truncated JSON, an unknown field, a `__proto__` key,
// another version, another key id, and wrong lengths or shapes are refused with their reason
// names. Every value is made up.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  decodeEntry,
  encodeEntry,
  type BriefingCacheEntry,
} from '../../../src/server/u11-briefing/briefing/cache-codec.ts';
import {
  fileNameOf,
  keyIdOf,
  scopeLangKeyOf,
  type BriefingKey,
} from '../../../src/server/u11-briefing/briefing/key.ts';

const key: BriefingKey = {
  scopeKind: 'intent',
  scopeKey: 'github.com/demo/x/default/261101-a',
  lang: 'ko',
  packHash: 'a'.repeat(64),
  modelId: 'fake',
  promptVersion: 'u33-1',
};

const sentence = {
  text: '대기 12시간',
  factIds: ['f-1'],
  evidence: [
    {
      factId: 'f-1',
      label: '261101-a',
      value: 12,
      unit: 'hours',
      source: 'u4.aggregate.waitHours',
    },
  ],
};

// U35 (RD-4): the codec writes entry version 2 with the root field estimatedCostCents.
const entry: BriefingCacheEntry = {
  version: 2,
  key,
  generatedAt: '2026-11-04T09:10:00.000Z',
  asOf: '2026-11-04T09:00:00.000Z',
  model: 'fake',
  usage: { inputTokens: 100, outputTokens: 50 },
  briefing: {
    summary: sentence,
    verdict: 'watch',
    items: [sentence, sentence],
    anomalyNotes: [],
    nextDecisions: [sentence],
    droppedCount: 1,
    allDropped: false,
  },
  estimatedCostCents: null,
};

const name = fileNameOf(keyIdOf(key));
const raw = (): Record<string, unknown> =>
  JSON.parse(encodeEntry(entry)) as Record<string, unknown>;
const reason = (value: unknown, file = name) => {
  const result = decodeEntry(file, typeof value === 'string' ? value : JSON.stringify(value));
  return result.ok ? 'ok' : result.reason;
};

describe('U33 key (BR336.1)', () => {
  it('hashes the JSON array of the six values and keeps 32 hex', () => {
    const expected = createHash('sha256')
      .update(JSON.stringify(['intent', key.scopeKey, 'ko', key.packHash, 'fake', 'u33-1']))
      .digest('hex')
      .slice(0, 32);
    expect(keyIdOf(key)).toBe(expected);
    expect(keyIdOf(key)).toMatch(/^[0-9a-f]{32}$/);
    expect(name).toBe(`${expected}.json`);
  });

  it('never lets two key splits collide and changes with each value', () => {
    const a = keyIdOf({ ...key, scopeKey: 'a|b', modelId: 'c' });
    const b = keyIdOf({ ...key, scopeKey: 'a', modelId: 'b|c' });
    expect(a).not.toBe(b);
    expect(keyIdOf({ ...key, lang: 'en' })).not.toBe(keyIdOf(key));
    expect(keyIdOf({ ...key, promptVersion: 'u33-2' })).not.toBe(keyIdOf(key));
    expect(scopeLangKeyOf('space', 'k', 'en')).toBe('["space","k","en"]');
  });
});

describe('U33 cache entry codec (SC-6)', () => {
  it('decodes what it encoded into new objects', () => {
    const result = decodeEntry(name, encodeEntry(entry));
    expect(result).toEqual({ ok: true, entry });
    if (result.ok) expect(result.entry).not.toBe(entry);
  });

  it('refuses truncated JSON and non-objects as corrupt', () => {
    expect(reason(encodeEntry(entry).slice(0, 40))).toBe('corrupt');
    expect(reason('[1]')).toBe('corrupt');
    expect(reason('"x"')).toBe('corrupt');
  });

  it('refuses an unknown field at the root and deep inside', () => {
    expect(reason({ ...raw(), extra: 1 })).toBe('unknown-field');
    const deep = raw();
    (deep.briefing as Record<string, unknown>).summary = { ...sentence, note: 'x' };
    expect(reason(deep)).toBe('unknown-field');
  });

  it('refuses __proto__, constructor and prototype keys', () => {
    const text = encodeEntry(entry).replace(
      '"version":2,',
      '"version":2,"__proto__":{"polluted":true},',
    );
    expect(reason(text)).toBe('unknown-field');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(reason({ ...raw(), constructor: 1 })).toBe('unknown-field');
    const usage = raw();
    usage.usage = { inputTokens: 1, outputTokens: 1, prototype: 1 };
    expect(reason(usage)).toBe('unknown-field');
  });

  it('refuses another version and a version-less object', () => {
    // U35: version 1 is still read (RD-4), so the "another version" case is now 3.
    expect(reason({ ...raw(), version: 3 })).toBe('version');
    const { version: _v, ...noVersion } = raw();
    expect(reason(noVersion)).toBe('corrupt');
  });

  it('refuses a file whose name is not the key id of its key', () => {
    expect(reason(raw(), `${'0'.repeat(32)}.json`)).toBe('key-mismatch');
    const other = raw();
    (other.key as Record<string, unknown>).lang = 'en';
    expect(reason(other)).toBe('key-mismatch');
  });

  it('refuses wrong lengths and shapes as corrupt', () => {
    const cases: Array<(r: Record<string, unknown>) => void> = [
      (r) => ((r.key as Record<string, unknown>).packHash = 'xyz'),
      // U44 (BR445.1): 'org' is a scope kind now (its round trip is in tests/u44-org-briefing);
      // a kind that is none of the three is still corrupt.
      (r) => ((r.key as Record<string, unknown>).scopeKind = 'team'),
      (r) => (r.generatedAt = 'not a time'),
      (r) => (r.usage = { inputTokens: -1, outputTokens: 0 }),
      (r) => ((r.briefing as Record<string, unknown>).verdict = 'great'),
      (r) => ((r.briefing as Record<string, unknown>).droppedCount = 15),
      (r) => ((r.briefing as Record<string, unknown>).allDropped = 'no'),
      (r) =>
        ((r.briefing as Record<string, unknown>).items = Array.from({ length: 6 }, () => sentence)),
      (r) =>
        ((r.briefing as Record<string, unknown>).summary = { ...sentence, text: '가'.repeat(201) }),
      (r) =>
        ((r.briefing as Record<string, unknown>).summary = {
          ...sentence,
          evidence: [{ ...sentence.evidence[0], value: 'Free text' }],
        }),
      (r) =>
        ((r.briefing as Record<string, unknown>).summary = {
          ...sentence,
          evidence: [{ ...sentence.evidence[0], source: 'made.up' }],
        }),
      (r) => ((r.briefing as Record<string, unknown>).summary = { ...sentence, factIds: ['x'] }),
    ];
    for (const change of cases) {
      const changed = raw();
      change(changed);
      expect(reason(changed)).toBe('corrupt');
    }
  });

  it('keeps a null summary', () => {
    const changed = raw();
    (changed.briefing as Record<string, unknown>).summary = null;
    expect(reason(changed)).toBe('ok');
  });
});
