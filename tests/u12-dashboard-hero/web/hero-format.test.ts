// U12 hero display texts without a DOM (BR89.3; AC2.1.4-AC2.1.6, AC2.1.8, AC2.1.9; NFR8.21).
import { describe, expect, it } from 'vitest';
import type { HeroMetric } from '../../../src/shared/contracts/index.ts';
import { formatMessage } from '../../../src/web/app-shell/messages.ts';
import {
  heroCardProps,
  heroTableRows,
  isHeroData,
  knownMetrics,
  percentText,
} from '../../../src/web/u8-reports-analytics/hero-format.ts';
import { U8_MESSAGES } from '../../../src/web/u8-reports-analytics/messages.ts';
import {
  automationRate,
  cost,
  emptyHeroData,
  heroData,
  HERO_WEEKS,
  humanShare,
  traceRate,
} from '../fixtures/hero-answer.ts';

const tOf =
  (lang: 'ko' | 'en') =>
  (key: string, params?: Readonly<Record<string, string | number>>): string =>
    formatMessage(U8_MESSAGES[lang][key] ?? key, params);
const t = tOf('ko');
const props = (m: HeroMetric) => heroCardProps(m, HERO_WEEKS, t, 'ko');

describe('U12 hero display texts (BR89.3)', () => {
  it('writes rates as percents with one decimal at most (25%, 37.5%)', () => {
    expect(props(humanShare()).value).toBe('25%');
    expect(props(automationRate()).value).toBe('37.5%');
    expect(percentText(0.12345, 'ko')).toBe('12.3%');
    expect(percentText(1, 'en')).toBe('100%');
  });

  it('AC2.1.8: writes the human-share secondary text in hours ("2.5시간 / 전체 10시간")', () => {
    const p = props(humanShare());
    expect(p.secondary).toBe('사람을 기다린 시간 2.5시간 / 전체 10시간');
    expect(p.label).toBe('사람 차례');
    expect(p.meaning).toBe('전체 경과 중 사람 차례');
    expect(props(traceRate()).secondary).toBe('결정 8건 중 6건 책임자 확인');
    expect(props(automationRate()).secondary).toBe('승인 8건 중 3건 자동 진행');
  });

  // U25 (BR234.5, AC10.2.1): the card's big number drops the cents ("$141.74" -> "$141",
  // "$0.00" -> "$0"); the weeks table below keeps them ("$31.74" in the table test).
  it('AC2.1.6: writes the cost after a dollar sign, "$0" included, as an estimate', () => {
    const p = props(cost());
    expect([p.value, p.secondary, p.label]).toEqual(['$141', '8주 합계', '비용 (추정)']);
    expect(p.status).toBeUndefined();
    const zero = props(cost({ value: '0.00', points: Array(8).fill('0.00') }));
    expect(zero.value).toBe('$0');
    expect(zero.points).toEqual(Array(8).fill(0));
    // U25: grouping and the truncation toward zero of visual-kit moneyWhole; a text that is not
    // a cents amount keeps the earlier "$<text>" form.
    expect(props(cost({ value: '123456.99' })).value).toBe('$123,456');
    expect(props(cost({ value: '-2.50' })).value).toBe('-$2');
    expect(props(cost({ value: '12' })).value).toBe('$12');
  });

  it('AC2.1.4, AC2.1.9: gives "—" and each reason; no cost ever is the no-cost state', () => {
    const cards = knownMetrics(emptyHeroData()).map(props);
    expect(cards.map((c) => c.value)).toEqual([null, null, null, null]);
    expect(cards.map((c) => c.secondary)).toEqual([
      '이 기간에 단계 실행이 없습니다',
      'Claude Code 작업이 없어 비용 정보가 없습니다',
      '이 기간에 사람 결정이 없습니다',
      '이 기간에 승인 기록이 없습니다',
    ]);
    expect(cards[1]!.status).toBe('no-cost');
    expect(cards.filter((c) => c.status !== undefined)).toHaveLength(1);
  });

  it('writes an unknown empty reason as "알 수 없음"', () => {
    const odd = {
      ...humanShare({ value: null }),
      emptyReason: 'no-coffee',
    } as unknown as HeroMetric;
    expect(props(odd).secondary).toBe('알 수 없음');
  });

  it('gives the sparkline percent and dollar numbers, null kept, last point partial', () => {
    expect(props(humanShare()).points).toEqual([null, 10, 20, 30, null, 25, 40, 15]);
    expect(props(cost()).points).toEqual([10, 20, 0, 31.74, 20, 20, 20, 20]);
    expect(props(cost({ points: ['x', null, '1', '1', '1', '1', '1', '1'] })).points[0]).toBeNull();
    expect(props(humanShare()).currentWeekPartial).toBe(true);
    const done = heroCardProps(
      humanShare(),
      [{ weekStart: '2026-11-02', partial: false }],
      t,
      'ko',
    );
    expect(done.currentWeekPartial).toBe(false);
  });

  it('builds the weeks table: "기록 없음" for null and "이번 주(진행 중)" for the last row', () => {
    const rows = heroTableRows(heroData(), t, 'ko');
    expect(rows).toHaveLength(8);
    expect(rows[0]!.week).toBe('2026-09-14 주');
    expect(rows[0]!.cells['human-share']).toBe('기록 없음');
    expect(rows[2]!.cells['automation-rate']).toBe('기록 없음');
    expect(rows[3]!.cells.cost).toBe('$31.74');
    expect(rows[7]!.week).toBe('이번 주(진행 중)');
    expect(rows[7]!.cells['trace-rate']).toBe('100%');
    // An answer that is not four metrics of eight points is not drawn (frontend-components 4).
    expect(isHeroData(heroData())).toBe(true);
    expect(isHeroData(heroData([humanShare()]))).toBe(false);
    expect(isHeroData({ weeks: HERO_WEEKS.slice(1), metrics: heroData().metrics })).toBe(false);
    expect(
      isHeroData(heroData([humanShare({ points: [1] }), cost(), traceRate(), automationRate()])),
    ).toBe(false);
    expect(isHeroData(null)).toBe(false);
  });

  it('has the English texts (NFR8.21)', () => {
    const en = tOf('en');
    const p = heroCardProps(
      humanShare({ numerator: 1234.56, denominator: 5000 }),
      HERO_WEEKS,
      en,
      'en',
    );
    expect(p.label).toBe('Waiting on people');
    expect(p.secondary).toBe('Waited on people 1,234.6 h / elapsed 5,000 h');
    const rows = heroTableRows(heroData(), en, 'en');
    expect([rows[0]!.week, rows[7]!.week, rows[0]!.cells['human-share']]).toEqual([
      'Week of 2026-09-14',
      'This week (so far)',
      'No record',
    ]);
    expect(Object.keys(U8_MESSAGES.en).filter((k) => k.startsWith('u8.hero.'))).toEqual(
      Object.keys(U8_MESSAGES.ko).filter((k) => k.startsWith('u8.hero.')),
    );
  });
});
