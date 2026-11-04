// U7 messages (NFR7.17, BR58.1): the u7.* Korean and English bundles have the same keys and no
// empty value, and no U1-U6 message value calls what is not real data '데모' / 'demo' (keys and
// API values keep their names).
import { describe, expect, it } from 'vitest';
import { SHELL_MESSAGES } from '../../../src/web/app-shell/messages.ts';
import { U1_MESSAGES } from '../../../src/web/u1-walking-skeleton/messages.ts';
import { U2_MESSAGES } from '../../../src/web/u2-ingestion/messages.ts';
import { U3_MESSAGES } from '../../../src/web/u3-hierarchy-people/messages.ts';
import { U4_MESSAGES } from '../../../src/web/u4-decisions-time/messages.ts';
import { U5_MESSAGES } from '../../../src/web/u5-cost/messages.ts';
import { U6_MESSAGES } from '../../../src/web/u6-governance/messages.ts';
import { U7_MESSAGES } from '../../../src/web/u7-demo/messages.ts';
import { SCENES } from '../../../src/web/u7-demo/scenes.ts';

describe('U7 messages', () => {
  it('fills the same u7.* keys in Korean and English, scenes included', () => {
    const ko = Object.keys(U7_MESSAGES.ko).sort();
    expect(Object.keys(U7_MESSAGES.en).sort()).toEqual(ko);
    for (const key of ko) {
      expect(key.startsWith('u7.')).toBe(true);
      expect(U7_MESSAGES.ko[key]?.trim(), key).not.toBe('');
      expect(U7_MESSAGES.en[key]?.trim(), key).not.toBe('');
    }
    for (const s of SCENES) {
      for (const key of [s.titleKey, s.notesKey, s.highlightLabelKey]) expect(ko).toContain(key);
    }
  });

  it("calls sample data '샘플' / 'sample' in every U1-U7 message value", () => {
    const bundles = [
      SHELL_MESSAGES,
      U1_MESSAGES,
      U2_MESSAGES,
      U3_MESSAGES,
      U4_MESSAGES,
      U5_MESSAGES,
      U6_MESSAGES,
    ];
    const offenders: string[] = [];
    for (const bundle of bundles) {
      for (const [key, value] of Object.entries(bundle.ko)) {
        if (value.includes('데모')) offenders.push(`ko ${key}`);
      }
      for (const [key, value] of Object.entries(bundle.en)) {
        if (/\bdemo\b/i.test(value)) offenders.push(`en ${key}`);
      }
    }
    // U7 too: no English value calls anything 'Demo' (the walkthrough, the sample data).
    for (const [key, value] of Object.entries(U7_MESSAGES.en)) {
      if (/\bdemo\b/i.test(value)) offenders.push(`en ${key}`);
    }
    expect(offenders).toEqual([]);
    expect(U7_MESSAGES.en['u7.top.start']).toBe('▶ Start walkthrough');
    expect(SHELL_MESSAGES.ko['u1.shell.dataMode.demo']).toBe('데이터: 샘플');
    expect(SHELL_MESSAGES.en['u1.shell.dataMode.demo']).toBe('Data: Sample');
  });
});
