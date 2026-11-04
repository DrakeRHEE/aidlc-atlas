// U5 messages exist in Korean and English (NFR7.13).
import { describe, expect, it } from 'vitest';
import { U5_MESSAGES } from '../../../src/web/u5-cost/messages.ts';

describe('U5 message bundles', () => {
  it('defines the same u5.* keys in ko and en, none of them empty', () => {
    const ko = Object.keys(U5_MESSAGES.ko).sort();
    const en = Object.keys(U5_MESSAGES.en).sort();
    expect(en).toEqual(ko);
    expect(ko.length).toBeGreaterThan(60);
    expect(ko.every((k) => k.startsWith('u5.'))).toBe(true);
    const blank = [...Object.entries(U5_MESSAGES.ko), ...Object.entries(U5_MESSAGES.en)].filter(
      ([, v]) => v.trim() === '',
    );
    expect(blank).toEqual([]);
    // The reasons, the kinds and the period choices are all there (they are built keys).
    for (const k of [
      'u5.reason.unknown-harness',
      'u5.reason.other-harness',
      'u5.reason.no-completed-stage',
      'u5.reason.no-cost-record',
      'u5.kind.org',
      'u5.kind.stage',
      'u5.period.custom',
    ]) {
      expect(ko, k).toContain(k);
    }
  });
});
