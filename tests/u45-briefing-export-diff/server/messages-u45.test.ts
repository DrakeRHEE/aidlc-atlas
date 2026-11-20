import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U45 wordings (NFR4.451; performance-design.md PD-7): the report section's words are ko / en
// pairs under u11.report. with the same parameters; its four verdict words equal the card's (the
// file repeats them so its chunk never needs the briefing chunk); the card's diff words and the one
// web-u8 entry line are pairs too. No emoji, no Markdown sign. Pure (no DOM).
import { describe, expect, it } from 'vitest';
import { BRIEFING_MESSAGES } from '../../../src/web/u11-briefing/briefing/briefing-messages.ts';
import { REPORT_MESSAGES } from '../../../src/web/u11-briefing/report/report-messages.ts';
import { U8_MESSAGES } from '../../../src/web/u8-reports-analytics/messages.ts';

const params = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('U45 wordings (NFR4.451)', () => {
  it('pairs the report section words in Korean and English with the same parameters', () => {
    const ko = Object.keys(REPORT_MESSAGES.ko).sort();
    expect(Object.keys(REPORT_MESSAGES.en).sort()).toEqual(ko);
    expect(ko.every((k) => k.startsWith('u11.report.'))).toBe(true);
    expect(ko).toHaveLength(24);
    for (const key of ko) {
      expect(REPORT_MESSAGES.ko[key]!.trim().length, key).toBeGreaterThan(0);
      expect(params(REPORT_MESSAGES.en[key]!), key).toEqual(params(REPORT_MESSAGES.ko[key]!));
      expect(`${REPORT_MESSAGES.ko[key]}${REPORT_MESSAGES.en[key]}`, key).not.toMatch(
        /[#*`[\]|]|\p{Extended_Pictographic}/u,
      );
    }
  });

  it('keeps the four verdict words equal to the card words in both languages', () => {
    for (const lang of ['ko', 'en'] as const) {
      for (const verdict of ['on-track', 'watch', 'at-risk', 'unclear']) {
        expect(REPORT_MESSAGES[lang][`u11.report.verdict.${verdict}`]).toBe(
          BRIEFING_MESSAGES[lang][`u11.briefing.verdict.${verdict}`],
        );
      }
    }
  });

  it('pairs the card diff words and the web-u8 entry line', () => {
    for (const key of ['new', 'line', 'none', 'gone', 'gone.name'].map(
      (k) => `u11.briefing.diff.${k}`,
    )) {
      expect([key, params(BRIEFING_MESSAGES.en[key] ?? '')]).toEqual([
        key,
        params(BRIEFING_MESSAGES.ko[key]!),
      ]);
    }
    expect(U8_MESSAGES.ko['u8.briefing.unavailable']).toBe('조직 브리핑을 불러오지 못했습니다');
    expect(U8_MESSAGES.en['u8.briefing.unavailable']).toBe(
      'Could not load the organization briefing',
    );
    // The entry line and the section's unavailable line say the same.
    expect(REPORT_MESSAGES.ko['u11.report.unavailable']).toBe(
      U8_MESSAGES.ko['u8.briefing.unavailable'],
    );
  });
});
