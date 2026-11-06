// U14 splitProgressKeys (NFR2.51): the U5 batch rule - no empty piece, at most 50 keys and
// 8,000 characters; a refusal names only the reason, never a key value.
import { describe, expect, it } from 'vitest';
import { splitProgressKeys } from '../../../src/server/u3-hierarchy-people/directory/progress.ts';

describe('U14 splitProgressKeys', () => {
  it('refuses an empty piece in the middle (a,,b)', () => {
    expect(splitProgressKeys('a,,b')).toEqual({ ok: false, reason: 'empty' });
  });

  it('refuses a trailing comma (a,) and a lone comma (,)', () => {
    expect(splitProgressKeys('a,')).toEqual({ ok: false, reason: 'empty' });
    expect(splitProgressKeys(',')).toEqual({ ok: false, reason: 'empty' });
  });

  it('accepts 50 keys and refuses 51', () => {
    const fifty = Array.from({ length: 50 }, (_, i) => `k${i}`);
    expect(splitProgressKeys(fifty.join(','))).toEqual({ ok: true, keys: fifty });
    expect(splitProgressKeys([...fifty, 'k50'].join(','))).toEqual({ ok: false, reason: 'count' });
  });

  it('refuses a value of 8,001 characters and accepts 8,000', () => {
    expect(splitProgressKeys('a'.repeat(8_001))).toEqual({ ok: false, reason: 'length' });
    expect(splitProgressKeys('a'.repeat(4_000) + ',' + 'b'.repeat(3_999)).ok).toBe(true);
  });

  it('keeps the keys in request order, slashes and encoded text untouched', () => {
    expect(splitProgressKeys('org/p/s/261101-b,org/p/s/261101-a')).toEqual({
      ok: true,
      keys: ['org/p/s/261101-b', 'org/p/s/261101-a'],
    });
  });
});
