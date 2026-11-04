// U4 messages exist in Korean and English (NFR7.11).
import { describe, expect, it } from 'vitest';
import { U4_MESSAGES } from '../../../src/web/u4-decisions-time/messages.ts';

describe('U4 message bundles', () => {
  it('defines the same u4.* keys in ko and en, none of them empty', () => {
    const ko = Object.keys(U4_MESSAGES.ko).sort();
    const en = Object.keys(U4_MESSAGES.en).sort();
    expect(en).toEqual(ko);
    expect(ko.length).toBeGreaterThan(100);
    expect(ko.every((k) => k.startsWith('u4.'))).toBe(true);
    const blank = [...Object.entries(U4_MESSAGES.ko), ...Object.entries(U4_MESSAGES.en)].filter(
      ([, v]) => v.trim() === '',
    );
    expect(blank).toEqual([]);
  });
});
