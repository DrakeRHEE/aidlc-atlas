// NFR7.15: every u6.* message exists in Korean and English, with the same placeholders.
import { describe, expect, it } from 'vitest';
import { U6_MESSAGES } from '../../../src/web/u6-governance/messages.ts';

const placeholders = (text: string): string[] => (text.match(/\{\w+\}/g) ?? []).sort();

describe('U6 messages (NFR7.15)', () => {
  it('has the same keys and placeholders in ko and en, all starting with u6.', () => {
    const ko = Object.keys(U6_MESSAGES.ko).sort();
    const en = Object.keys(U6_MESSAGES.en).sort();
    expect(en).toEqual(ko);
    expect(ko.every((k) => k.startsWith('u6.'))).toBe(true);
    for (const key of ko) {
      expect(placeholders(U6_MESSAGES.en[key] ?? ''), key).toEqual(
        placeholders(U6_MESSAGES.ko[key] ?? ''),
      );
      expect((U6_MESSAGES.en[key] ?? '').trim(), key).not.toBe('');
    }
  });
});
