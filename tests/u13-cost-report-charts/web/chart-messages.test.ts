// U13 lazy chart words (NFR3.42, BR98.1): the cost and report chart bundles hold the same keys
// in Korean and English, none empty, with the same parameters, under the unit's own prefix, and
// no key repeats one of the registration bundles (the catalog merge would hide it).
import { describe, expect, it } from 'vitest';
import { U5_CHART_MESSAGES } from '../../../src/web/u5-cost/charts/messages.ts';
import { U5_MESSAGES } from '../../../src/web/u5-cost/messages.ts';
import { U8_CHART_MESSAGES } from '../../../src/web/u8-reports-analytics/chart-messages.ts';
import { U8_MESSAGES } from '../../../src/web/u8-reports-analytics/messages.ts';

const params = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('U13 chart message bundles', () => {
  for (const [name, bundle, registered, prefix] of [
    ['cost', U5_CHART_MESSAGES, U5_MESSAGES, 'u5.charts.'],
    ['report', U8_CHART_MESSAGES, U8_MESSAGES, 'u8.'],
  ] as const) {
    it(`has the same ${name} chart keys in ko and en, none empty, none registered twice`, () => {
      const ko = Object.keys(bundle.ko).sort();
      expect(Object.keys(bundle.en).sort()).toEqual(ko);
      expect(ko.every((k) => k.startsWith(prefix))).toBe(true);
      for (const key of ko) {
        expect(bundle.ko[key]!.trim().length, key).toBeGreaterThan(0);
        expect(bundle.en[key]!.trim().length, key).toBeGreaterThan(0);
        expect(params(bundle.en[key]!), key).toEqual(params(bundle.ko[key]!));
        expect(Object.hasOwn(registered.ko, key), key).toBe(false);
      }
    });
  }
});
