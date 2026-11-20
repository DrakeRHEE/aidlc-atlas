import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U44 cache entries of the org scope (BR441.3, BR445.1; SD-5; NFR6.444): an org entry (scope kind
// 'org', key 'org', prompt version u44-2 since Build and Test loop-back 2 (u44-1 before), a fact
// of a new source in its evidence) goes there and
// back with the same key id; a FROZEN copy of the U36 - U42 reading rule of the key's scope kind
// and of the source table (copied as text here; this test never calls the parser U44 changes)
// reads that entry as corrupt, so a rollback removes the org file only. Made-up values.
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

// ---- frozen U36-U42 (dc75a79 .. e21ff34) cache-codec rules of the key and the evidence source ----
const U36_SCOPE_KINDS: ReadonlySet<string> = new Set(['space', 'intent']);
const U36_HAS_NEW_SOURCE = (text: string): boolean =>
  text.includes('"u11.spaceStatus.blocked"') || text.includes('"u4.timeline.waitMax"');
/** What an earlier version answers for one file: 'corrupt' or 'kept'. */
function u36Reads(text: string): 'corrupt' | 'kept' {
  const raw = JSON.parse(text) as { key: { scopeKind: unknown; scopeKey: unknown } };
  if (typeof raw.key.scopeKind !== 'string' || !U36_SCOPE_KINDS.has(raw.key.scopeKind)) {
    return 'corrupt';
  }
  return U36_HAS_NEW_SOURCE(text) ? 'corrupt' : 'kept';
}

const sentence = (source: string, value: number) => ({
  text: `대기 ${value}시간`,
  factIds: ['f-1'],
  evidence: [{ factId: 'f-1', label: 'payments', value, unit: 'hours', source }],
});

function entryOf(key: BriefingKey, source = 'u4.timeline.waitMax'): BriefingCacheEntry {
  return {
    version: 2,
    key,
    generatedAt: '2026-11-04T09:10:00.000Z',
    asOf: '2026-11-04T09:00:00.000Z',
    model: 'fake',
    usage: { inputTokens: 100, outputTokens: 50 },
    briefing: {
      summary: sentence(source, 9),
      verdict: 'watch',
      items: [sentence(source, 9), sentence(source, 9), sentence(source, 9)],
      anomalyNotes: [],
      nextDecisions: [],
      droppedCount: 0,
      allDropped: false,
    },
    estimatedCostCents: 12,
  };
}

const ORG_KEY: BriefingKey = {
  scopeKind: 'org',
  scopeKey: 'org',
  lang: 'ko',
  packHash: 'b'.repeat(64),
  modelId: 'fake',
  promptVersion: 'u44-2',
};

describe('U44 org cache entries (BR445.1)', () => {
  it('takes an org entry there and back under its key id; ko and en are two keys', () => {
    const entry = entryOf(ORG_KEY);
    const name = fileNameOf(keyIdOf(ORG_KEY));
    const decoded = decodeEntry(name, encodeEntry(entry));
    expect(decoded).toEqual({ ok: true, entry });
    expect(keyIdOf({ ...ORG_KEY, lang: 'en' })).not.toBe(keyIdOf(ORG_KEY));
    expect(scopeLangKeyOf('org', 'org', 'ko')).toBe('["org","org","ko"]');
    expect(decodeEntry(name, encodeEntry({ ...entry, key: { ...ORG_KEY, scopeKey: '' } }))).toEqual(
      { ok: false, reason: 'corrupt' },
    );
  });

  it('is corrupt to the frozen earlier rules, while a space entry stays readable to them', () => {
    const org = encodeEntry(entryOf(ORG_KEY, 'u4.aggregate.waitHours'));
    const space = encodeEntry(
      entryOf(
        { ...ORG_KEY, scopeKind: 'space', scopeKey: 'k/p/default', promptVersion: 'u33-2' },
        'u4.aggregate.waitHours',
      ),
    );
    const newSource = encodeEntry(
      entryOf({ ...ORG_KEY, scopeKind: 'space', scopeKey: 'k/p/default', promptVersion: 'u33-2' }),
    );
    expect([u36Reads(org), u36Reads(space), u36Reads(newSource)]).toEqual([
      'corrupt',
      'kept',
      'corrupt',
    ]);
  });
});
