// U32 wordings (NFR4.321; performance-design.md section 6): the entry messages and the lazy
// part messages come in ko / en pairs with the same keys and no empty value, keep the
// `u11.anomalies.` prefix, name every kind, severity and evidence the server sends, carry no
// emoji, and the lazy keys clash with no registered bundle.
import { describe, expect, it } from 'vitest';
import {
  ANOMALY_KINDS,
  ANOMALY_SEVERITIES,
  ANOMALY_EVIDENCE_UNITS,
} from '../../../src/shared/contracts/index.ts';
import { SHELL_MESSAGES } from '../../../src/web/app-shell/messages.ts';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { U11_MESSAGES } from '../../../src/web/u11-briefing/messages.ts';
import { PART_MESSAGES } from '../../../src/web/u11-briefing/part-messages.ts';

const EVIDENCE = [
  'dwellDays',
  'waitHours',
  'longWaits',
  'changeRequests',
  'costCents',
  'spaceMedianCents',
  'ratio',
  'brokenLinks',
  'unnamedApprovals',
  'openFindings',
  'decisionRows',
];

describe('U32 messages (NFR4.321)', () => {
  it('pairs ko and en with the same keys, no empty value and the u11.anomalies. prefix', () => {
    for (const bundles of [U11_MESSAGES, PART_MESSAGES]) {
      expect(Object.keys(bundles.en).sort()).toEqual(Object.keys(bundles.ko).sort());
      for (const lang of ['ko', 'en'] as const) {
        for (const [key, value] of Object.entries(bundles[lang])) {
          expect(key.startsWith('u11.anomalies.'), key).toBe(true);
          expect(value.trim(), `${lang} ${key}`).not.toBe('');
          expect(/\p{Extended_Pictographic}/u.test(value), `${lang} ${key}`).toBe(false);
        }
      }
    }
    expect(Object.keys(U11_MESSAGES.ko)).toEqual([
      'u11.anomalies.loading',
      'u11.anomalies.failed',
      'u11.anomalies.retry',
    ]);
  });

  it('names every kind, severity, evidence and unit, and clashes with no registered key', () => {
    const ko = PART_MESSAGES.ko;
    for (const kind of ANOMALY_KINDS) expect(ko[`u11.anomalies.kind.${kind}`], kind).toBeTruthy();
    for (const s of ANOMALY_SEVERITIES) expect(ko[`u11.anomalies.severity.${s}`], s).toBeTruthy();
    for (const e of EVIDENCE) expect(ko[`u11.anomalies.evidence.${e}`], e).toBeTruthy();
    for (const u of ANOMALY_EVIDENCE_UNITS.filter((x) => x !== 'cents'))
      expect(ko[`u11.anomalies.unit.${u}`], u).toBeTruthy();
    const registered = new Set([
      ...Object.keys(SHELL_MESSAGES.ko),
      ...loadRegistrations().flatMap((r) => Object.keys(r.messages.ko)),
    ]);
    expect(Object.keys(ko).filter((k) => registered.has(k))).toEqual([]);
    expect(registered.has('u11.anomalies.loading')).toBe(true);
  });
});
