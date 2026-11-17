// U35 cache entry version 2 (BR354.1, reliability-design.md RD-4, NFR6.354): a version 2 entry with
// its cost goes there and back; a version 1 file (the U33 / U34 field list) still reads, with a
// null cost; version 3 is discarded as `version`; an unknown field and a cost of the wrong shape
// are refused. Every value is made up.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import {
  CACHE_ENTRY_VERSION,
  decodeEntry,
  encodeEntry,
  rootFieldsOf,
  type BriefingCacheEntry,
} from '../../../src/server/u11-briefing/briefing/cache-codec.ts';
import { fileNameOf, keyIdOf } from '../../../src/server/u11-briefing/briefing/key.ts';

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

const entry: BriefingCacheEntry = {
  version: CACHE_ENTRY_VERSION,
  key: {
    scopeKind: 'space',
    scopeKey: 'github.com/demo/x/default',
    lang: 'en',
    packHash: 'b'.repeat(64),
    modelId: 'global.anthropic.claude-opus-5-5',
    promptVersion: 'u34-1',
  },
  generatedAt: '2026-11-17T09:10:00.000Z',
  asOf: '2026-11-17T09:00:00.000Z',
  model: 'global.anthropic.claude-opus-5-5',
  usage: { inputTokens: 8_000, outputTokens: 5_000 },
  briefing: {
    summary: sentence,
    verdict: 'on-track',
    items: [sentence, sentence, sentence],
    anomalyNotes: [],
    nextDecisions: [],
    droppedCount: 0,
    allDropped: false,
  },
  estimatedCostCents: 14,
};

const name = fileNameOf(keyIdOf(entry.key));
const raw = (): Record<string, unknown> =>
  JSON.parse(encodeEntry(entry)) as Record<string, unknown>;
const decode = (value: unknown) => decodeEntry(name, JSON.stringify(value));

describe('U35 cache entry version 2 (RD-4)', () => {
  it('writes version 2 and reads the cost back into new objects', () => {
    expect(CACHE_ENTRY_VERSION).toBe(2);
    expect(raw().version).toBe(2);
    expect(raw().estimatedCostCents).toBe(14);
    expect(decodeEntry(name, encodeEntry(entry))).toEqual({ ok: true, entry });
    expect(decode({ ...raw(), estimatedCostCents: null })).toEqual({
      ok: true,
      entry: { ...entry, estimatedCostCents: null },
    });
  });

  it('reads a version 1 entry with its own field list and a null cost (BR354.1)', () => {
    const v1: Record<string, unknown> = { ...raw(), version: 1 };
    delete v1.estimatedCostCents;
    expect(rootFieldsOf(1)).not.toContain('estimatedCostCents');
    const result = decode(v1);
    expect(result).toEqual({
      ok: true,
      entry: { ...entry, version: CACHE_ENTRY_VERSION, estimatedCostCents: null },
    });
    // A version 1 file with the new field is not a version 1 entry.
    expect(decode({ ...raw(), version: 1 })).toEqual({ ok: false, reason: 'unknown-field' });
  });

  it('discards another version and a version 2 entry without its cost', () => {
    expect(decode({ ...raw(), version: 3 })).toEqual({ ok: false, reason: 'version' });
    expect(rootFieldsOf(3)).toBeNull();
    const { estimatedCostCents: _cost, ...noCost } = raw();
    expect(decode(noCost)).toEqual({ ok: false, reason: 'corrupt' });
  });

  it('refuses an unknown field and a cost that is not whole cents or null', () => {
    expect(decode({ ...raw(), costUsd: 0.14 })).toEqual({ ok: false, reason: 'unknown-field' });
    for (const cost of [-1, 1.5, '14', Number.MAX_SAFE_INTEGER + 2]) {
      expect(decode({ ...raw(), estimatedCostCents: cost })).toEqual({
        ok: false,
        reason: 'corrupt',
      });
    }
  });
});
