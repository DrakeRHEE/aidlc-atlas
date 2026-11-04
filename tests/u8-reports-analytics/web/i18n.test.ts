// U8 messages (NFR7.19, BR58.1): Korean and English hold the same u8.* keys with no empty text,
// and what is not real data is called 샘플 / sample (never 데모 / demo).
import { describe, expect, it } from 'vitest';
import { U8_MESSAGES } from '../../../src/web/u8-reports-analytics/messages.ts';

describe('U8 messages', () => {
  it('has the same u8.* keys in Korean and English, none empty', () => {
    const ko = Object.keys(U8_MESSAGES.ko).sort();
    const en = Object.keys(U8_MESSAGES.en).sort();
    expect(en).toEqual(ko);
    expect(ko.every((k) => k.startsWith('u8.'))).toBe(true);
    for (const lang of ['ko', 'en'] as const) {
      for (const [key, text] of Object.entries(U8_MESSAGES[lang])) {
        expect(text.trim().length, `${lang} ${key}`).toBeGreaterThan(0);
      }
    }
    // The parameters of each message are the same in both languages.
    const params = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const key of ko) {
      expect(params(U8_MESSAGES.en[key]!), key).toEqual(params(U8_MESSAGES.ko[key]!));
    }
  });

  it('calls sample data 샘플 / sample, never 데모 / demo (BR58.1)', () => {
    expect(U8_MESSAGES.ko['u8.dataMode.demo']).toBe('샘플');
    expect(U8_MESSAGES.en['u8.dataMode.demo']).toBe('Sample');
    expect(U8_MESSAGES.ko['u8.period.sample']).toBe('샘플 기준 기간');
    expect(Object.values(U8_MESSAGES.ko).some((t) => t.includes('데모'))).toBe(false);
    expect(Object.values(U8_MESSAGES.en).some((t) => /\bdemo\b/i.test(t))).toBe(false);
  });
});
