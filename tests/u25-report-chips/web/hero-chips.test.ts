// U25 hero chip and leverage texts without a DOM (BR234.1-BR234.3, BR234.6, NFR6.251,
// NFR8.251): the chip Delta check (unknown values dropped), the leverage short form at the
// 10,000-hour boundary, every fallback condition, the screen-reader sentence with the same
// numbers, the period-line key, Korean and English.
import { describe, expect, it } from 'vitest';
import type { HeroMetric } from '../../../src/shared/contracts/index.ts';
import { formatMessage } from '../../../src/web/app-shell/messages.ts';
import {
  heroChipDelta,
  heroPeriodKey,
  LEVERAGE_SHORT_FROM,
  leverageTexts,
} from '../../../src/web/u8-reports-analytics/hero-chips.ts';
import { U8_MESSAGES } from '../../../src/web/u8-reports-analytics/messages.ts';
import { cost, humanShare, traceRate } from '../../u12-dashboard-hero/fixtures/hero-answer.ts';

const tOf =
  (lang: 'ko' | 'en') =>
  (key: string, params?: Readonly<Record<string, string | number>>): string =>
    formatMessage(U8_MESSAGES[lang][key] ?? key, params);
const t = tOf('ko');
const en = tOf('en');

const withDelta = (metric: HeroMetric, delta: unknown): HeroMetric =>
  ({ ...metric, delta }) as HeroMetric;

describe('heroChipDelta (BR234.1)', () => {
  it('passes a valid delta on with its pct, goodDirection and pp unit', () => {
    const m = withDelta(humanShare(), { state: 'up', pct: 2.3, unit: 'pp', goodDirection: 'down' });
    expect(heroChipDelta(m)).toEqual({ state: 'up', pct: 2.3, unit: 'pp', goodDirection: 'down' });
    expect(
      heroChipDelta(withDelta(cost(), { state: 'down', pct: -3, goodDirection: 'down' })),
    ).toEqual({ state: 'down', pct: -3, goodDirection: 'down' });
    expect(heroChipDelta(withDelta(traceRate(), { state: 'new' }))).toEqual({ state: 'new' });
  });

  it('drops unknown or broken parts: pct NaN, a sideways direction, a pct unit, a note', () => {
    const m = withDelta(traceRate(), {
      state: 'up',
      pct: Number.NaN,
      goodDirection: 'sideways',
      unit: 'pct',
      noteKey: 'u8.anything',
    });
    expect(heroChipDelta(m)).toEqual({ state: 'up' });
    expect(heroChipDelta(withDelta(traceRate(), { state: 'none', unit: 'bp', pct: '3' }))).toEqual({
      state: 'none',
    });
  });

  it('gives no chip for an old answer, a broken delta or a metric without a value', () => {
    expect(heroChipDelta(humanShare())).toBeNull();
    expect(heroChipDelta(withDelta(humanShare(), null))).toBeNull();
    expect(heroChipDelta(withDelta(humanShare(), 'up'))).toBeNull();
    expect(heroChipDelta(withDelta(humanShare(), { state: 'sideways' }))).toBeNull();
    expect(heroChipDelta(withDelta(humanShare(), { pct: 3 }))).toBeNull();
    expect(
      heroChipDelta(withDelta(humanShare({ value: null }), { state: 'up', pct: 1 })),
    ).toBeNull();
  });
});

describe('leverageTexts (BR234.2, BR234.3)', () => {
  it('writes the long form and the sentence with the same numbers, ko and en', () => {
    const m = humanShare({ numerator: 669, denominator: 2327.4 });
    expect(leverageTexts(m, t, 'ko')).toEqual({
      visible: '사람 669h → 2,327.4h · ×3.5',
      spoken: '사람 669시간으로 2,327.4시간 분량 진행, 3.5배',
    });
    expect(leverageTexts(m, en, 'en')).toEqual({
      visible: 'Human 669 h → 2,327.4 h · ×3.5',
      spoken: '669 hours of people moved 2,327.4 hours of work, 3.5 times',
    });
  });

  it('uses the short form from 10,000 hours on (either number), not below', () => {
    expect(LEVERAGE_SHORT_FROM).toBe(10_000);
    const below = leverageTexts(humanShare({ numerator: 2000, denominator: 9999.9 }), t, 'ko');
    expect(below?.visible).toBe('사람 2,000h → 9,999.9h · ×5');
    const atD = leverageTexts(humanShare({ numerator: 2500, denominator: 10_000 }), t, 'ko');
    expect(atD?.visible).toBe('사람 2,500h → ×4');
    const atN = leverageTexts(humanShare({ numerator: 10_000, denominator: 12_000 }), en, 'en');
    expect(atN?.visible).toBe('Human 10,000 h → ×1.2');
    // The sentence keeps both numbers even when the visible form is short.
    expect(atD?.spoken).toBe('사람 2,500시간으로 10,000시간 분량 진행, 4배');
  });

  it('rounds the multiplier and the hours to one decimal at most', () => {
    const m = humanShare({ numerator: 3, denominator: 10 });
    expect(leverageTexts(m, t, 'ko')?.visible).toBe('사람 3h → 10h · ×3.3');
    const half = humanShare({ numerator: 4, denominator: 14.1 });
    expect(leverageTexts(half, t, 'ko')?.visible).toBe('사람 4h → 14.1h · ×3.5');
  });

  it('gives null (the earlier line stays) whenever the leverage cannot be said', () => {
    expect(leverageTexts(humanShare({ value: null }), t, 'ko')).toBeNull();
    expect(leverageTexts(humanShare({ numerator: 0, denominator: 10 }), t, 'ko')).toBeNull();
    expect(leverageTexts(humanShare({ numerator: 2, denominator: 0 }), t, 'ko')).toBeNull();
    expect(leverageTexts(humanShare({ numerator: -1, denominator: 10 }), t, 'ko')).toBeNull();
    expect(leverageTexts(humanShare({ numerator: null, denominator: 10 }), t, 'ko')).toBeNull();
    expect(
      leverageTexts(humanShare({ numerator: 2, denominator: Number.POSITIVE_INFINITY }), t, 'ko'),
    ).toBeNull();
    expect(
      leverageTexts(humanShare({ numerator: Number.NaN, denominator: 10 }), t, 'ko'),
    ).toBeNull();
    // Only the human-share card speaks of leverage.
    expect(leverageTexts(traceRate(), t, 'ko')).toBeNull();
  });
});

describe('heroPeriodKey (BR234.6)', () => {
  it('names the comparison in the period line only when a chip is shown', () => {
    expect(heroPeriodKey([null, { state: 'new' }, null, null])).toBe('u8.hero.periodWithDelta');
    expect(heroPeriodKey([null, null, null, null])).toBe('u8.hero.period');
    expect(heroPeriodKey([])).toBe('u8.hero.period');
    const params = { mode: '샘플 데이터', timeZone: 'Asia/Seoul' };
    expect(t('u8.hero.periodWithDelta', params)).toBe(
      '최근 8주 · 변화는 직전 8주 대비 · 샘플 데이터 · 서버 시간대 Asia/Seoul',
    );
    expect(en('u8.hero.periodWithDelta', { mode: 'sample data', timeZone: 'UTC' })).toBe(
      'Last 8 weeks · changes vs the prior 8 weeks · sample data · server time zone UTC',
    );
  });
});
