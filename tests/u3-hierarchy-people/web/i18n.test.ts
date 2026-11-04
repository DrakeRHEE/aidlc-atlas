// U3 messages exist in Korean and English (NFR7.8, U2 BR13.5).
import { describe, expect, it } from 'vitest';
import { U3_MESSAGES } from '../../../src/web/u3-hierarchy-people/messages.ts';

describe('U3 message bundles', () => {
  it('defines the same u3.* keys in ko and en, none of them empty', () => {
    const ko = Object.keys(U3_MESSAGES.ko).sort();
    const en = Object.keys(U3_MESSAGES.en).sort();
    expect(en).toEqual(ko);
    expect(ko.length).toBeGreaterThan(100);
    expect(ko.every((k) => k.startsWith('u3.'))).toBe(true);
    const blank = [...Object.entries(U3_MESSAGES.ko), ...Object.entries(U3_MESSAGES.en)].filter(
      ([, v]) => v.trim() === '',
    );
    expect(blank).toEqual([]);
  });
});
