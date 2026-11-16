// U41 wording (NFR4.411; frontend-components.md section 5): every new key has a Korean and an
// English text, the placeholders are the same in both (numbers only in the legend), and the keys
// no screen uses any more are gone from both languages.
import { describe, expect, it } from 'vitest';
import { U5_CHART_MESSAGES } from '../../../src/web/u5-cost/charts/messages.ts';
import { U5_MESSAGES } from '../../../src/web/u5-cost/messages.ts';
import { U8_CHART_MESSAGES } from '../../../src/web/u8-reports-analytics/chart-messages.ts';
import { U8_MESSAGES } from '../../../src/web/u8-reports-analytics/messages.ts';

const NEW: ReadonlyArray<
  readonly [bundle: typeof U5_MESSAGES, key: string, ko: string, en: string]
> = [
  [U5_MESSAGES, 'u5.share.synthetic', '기타(가격 모름)', 'Other (price unknown)'],
  [U5_MESSAGES, 'u5.ranking.column.share', '비중', 'Share'],
  [U8_CHART_MESSAGES, 'u8.heat.legend.fewer', '적음', 'Fewer'],
  [U8_CHART_MESSAGES, 'u8.heat.legend.more', '많음', 'More'],
  [
    U8_CHART_MESSAGES,
    'u8.heat.legend.step',
    '단계 {step}: {from}~{to}건',
    'Level {step}: {from}–{to}',
  ],
  [U8_CHART_MESSAGES, 'u8.heat.legend.stepNone', '단계 {step}: 해당 없음', 'Level {step}: none'],
];

const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();

describe('U41 wording', () => {
  it('adds every new key in Korean and English', () => {
    for (const [bundle, key, ko, en] of NEW) {
      expect([bundle.ko[key], bundle.en[key]], key).toEqual([ko, en]);
    }
  });

  it('keeps the same placeholders in both languages, numbers only in the legend', () => {
    for (const [bundle, key] of NEW) {
      expect(placeholders(bundle.en[key]!), key).toEqual(placeholders(bundle.ko[key]!));
    }
    expect(placeholders(U8_CHART_MESSAGES.ko['u8.heat.legend.step']!)).toEqual([
      'from',
      'step',
      'to',
    ]);
    // The export menu reuses the group label as its text.
    expect([U8_MESSAGES.ko['u8.export.label'], U8_MESSAGES.en['u8.export.label']]).toEqual([
      '내보내기',
      'Export',
    ]);
  });

  it('drops the keys no screen uses any more, in both languages', () => {
    const gone: ReadonlyArray<readonly [typeof U5_MESSAGES, string]> = [
      [U8_CHART_MESSAGES, 'u8.heat.show'],
      [U8_CHART_MESSAGES, 'u8.heat.hide'],
      [U5_CHART_MESSAGES, 'u5.charts.show'],
      [U5_CHART_MESSAGES, 'u5.charts.hide'],
      [U5_MESSAGES, 'u5.ranking.column.context'],
    ];
    expect(gone.filter(([bundle, key]) => key in bundle.ko || key in bundle.en)).toEqual([]);
  });
});
