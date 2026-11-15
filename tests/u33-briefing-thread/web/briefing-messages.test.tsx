// U33 lazy wordings (NFR4.331, NFR8.332): the Korean and English bundles carry the same keys, every
// key has the `u11.briefing.` prefix, every source of the fact table and every failure code has a
// wording, and the entry helper keeps its U32 prefix by default. Made-up values.
import { describe, expect, it } from 'vitest';
import { BRIEFING_FAILURE_CODES } from '../../../src/shared/contracts/index.ts';
import { FACT_SOURCES } from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import {
  BRIEFING_MESSAGES,
  BRIEFING_PREFIX,
} from '../../../src/web/u11-briefing/briefing/briefing-messages.ts';
import { bundlesOf, U11_MESSAGES } from '../../../src/web/u11-briefing/messages.ts';

describe('U33 briefing wordings (NFR4.331)', () => {
  it('pairs every Korean key with an English one under the u11.briefing. prefix', () => {
    const ko = Object.keys(BRIEFING_MESSAGES.ko).sort();
    expect(Object.keys(BRIEFING_MESSAGES.en).sort()).toEqual(ko);
    expect(ko.every((k) => k.startsWith(BRIEFING_PREFIX))).toBe(true);
    for (const source of FACT_SOURCES) expect(ko).toContain(`${BRIEFING_PREFIX}source.${source}`);
    for (const code of BRIEFING_FAILURE_CODES) {
      expect(ko).toContain(`${BRIEFING_PREFIX}failed.${code}`);
    }
    const filled = ko.filter((k) => !k.includes('.unit.'));
    for (const key of filled) {
      expect(BRIEFING_MESSAGES.ko[key]).not.toBe('');
      expect(BRIEFING_MESSAGES.en[key]).not.toBe('');
    }
  });

  it('keeps the entry prefix by default and takes another one when given', () => {
    expect(Object.keys(U11_MESSAGES.ko).every((k) => k.startsWith('u11.anomalies.'))).toBe(true);
    expect(bundlesOf({ a: ['가', 'A'] }, 'p.')).toEqual({
      ko: { 'p.a': '가' },
      en: { 'p.a': 'A' },
    });
    expect(bundlesOf({ a: ['가', 'A'] }).ko).toEqual({ 'u11.anomalies.a': '가' });
  });
});
