// U13 report change texts (BR96.3, AC6.3.1-AC6.3.3): arrows with the unit and the rounded
// percent, new / no change / no earlier data / "—", the unpriced cost note, the lead words, and
// the sparkline's points and accessible name with week names.
import { describe, expect, it } from 'vitest';
import type { PeriodDelta, TrendWeek } from '../../../src/shared/contracts/index.ts';
import {
  amountText,
  deltaPrefix,
  deltaText,
  isTrendMetric,
  sparkLabel,
  sparkPoints,
  weekName,
} from '../../../src/web/u8-reports-analytics/trend-format.ts';
import { translator } from './i18n-helpers.ts';

const t = translator('ko');
const FACTS = { previousHasData: true, costHasUnpriced: false };
const delta = (overrides: Partial<PeriodDelta> & Pick<PeriodDelta, 'metric'>): PeriodDelta => ({
  current: 0,
  previous: 0,
  change: null,
  isNew: false,
  ...overrides,
});

describe('U13 deltaText (BR96.3)', () => {
  it('writes "▲ 2개 (+20%)" for 12 against 10 (AC6.3.3)', () => {
    const d = delta({ metric: 'completedIntents', current: 12, previous: 10, change: 0.2 });
    expect(deltaText(t, d, FACTS)).toBe('▲ 2개 (+20%)');
    expect(deltaText(translator('en'), d, FACTS)).toBe('▲ 2 (+20%)');
  });

  it('writes ▼ with a minus sign for a fall', () => {
    const d = delta({ metric: 'decisionCount', current: 9, previous: 12, change: -0.25 });
    expect(deltaText(t, d, FACTS)).toBe('▼ 3건 (-25%)');
  });

  it('keeps one decimal for hours and two for dollars', () => {
    expect(amountText(t, 'elapsedHours', 4.54)).toBe('4.5시간');
    expect(amountText(t, 'costUsd', 1)).toBe('$0.01');
    const cost = delta({ metric: 'costUsd', current: '12.34', previous: '10.00', change: 0.234 });
    expect(deltaText(t, cost, FACTS)).toBe('▲ $2.34 (+23%)');
  });

  it('says 새로 생김 for a number that was 0 before (AC6.3.2)', () => {
    const d = delta({ metric: 'inFlightIntents', current: 3, previous: 0, isNew: true });
    expect(deltaText(t, d, FACTS)).toBe('새로 생김');
  });

  it('says 변화 없음 for equal values and for two zeros', () => {
    expect(
      deltaText(t, delta({ metric: 'waitHours', current: 6.25, previous: 6.25, change: 0 }), FACTS),
    ).toBe('변화 없음');
    expect(deltaText(t, delta({ metric: 'completedIntents' }), FACTS)).toBe('변화 없음');
  });

  it('says 직전 자료 없음 without earlier data, and "—" when a side is missing', () => {
    const d = delta({ metric: 'completedIntents', current: 4, previous: 0 });
    expect(deltaText(t, d, { ...FACTS, previousHasData: false })).toBe('직전 자료 없음');
    expect(deltaText(t, delta({ metric: 'costUsd', current: null, previous: '1.00' }), FACTS)).toBe(
      '—',
    );
    expect(deltaText(t, delta({ metric: 'costUsd', current: '1.00', previous: null }), FACTS)).toBe(
      '—',
    );
  });

  it('adds (일부 금액 모름) to the cost when an amount is unknown', () => {
    const d = delta({ metric: 'costUsd', current: '1.00', previous: '1.00', change: 0 });
    expect(deltaText(t, d, { ...FACTS, costHasUnpriced: true })).toBe('변화 없음 (일부 금액 모름)');
    const other = delta({ metric: 'completedIntents', current: 1, previous: 1, change: 0 });
    expect(deltaText(t, other, { ...FACTS, costHasUnpriced: true })).toBe('변화 없음');
  });

  it('leads with 전주 대비 for a Monday-Sunday week after another one, else 직전 n일 대비', () => {
    const week = { from: '2026-10-26', to: '2026-11-01' };
    expect(deltaPrefix(t, week, { from: '2026-10-19', to: '2026-10-25' })).toBe('전주 대비');
    expect(
      deltaPrefix(
        t,
        { from: '2026-10-01', to: '2026-10-31' },
        { from: '2026-08-31', to: '2026-09-30' },
      ),
    ).toBe('직전 31일 대비');
    expect(deltaPrefix(t, week, null)).toBe('직전 7일 대비');
    expect(isTrendMetric('costUsd')).toBe(true);
    expect(isTrendMetric('futureMetric')).toBe(false);
  });
});

describe('U13 sparkline texts (BR96.3, AC6.3.1)', () => {
  const weeks: TrendWeek[] = Array.from({ length: 8 }, (_, i) => ({
    weekStart: new Date(Date.parse('2026-09-07T00:00:00Z') + i * 7 * 86_400_000)
      .toISOString()
      .slice(0, 10),
    partial: i === 7,
    metrics: {
      completedIntents: i,
      inFlightIntents: 0,
      elapsedHours: 0,
      waitHours: 0,
      costUsd: i === 0 ? null : `${i}.50`,
      decisionCount: 0,
    },
  }));

  it('gives eight points (dollars for the cost) and names every week with its value', () => {
    expect(sparkPoints(weeks, 'costUsd')).toEqual([null, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5]);
    const label = sparkLabel(t, 'completedIntents', weeks, '2026-10-26');
    expect(label.startsWith('완료 인텐트, 최근 8주: 9월 7일 주 0, 9월 14일 주 1')).toBe(true);
    expect(label.endsWith('10월 26일 주 (이번 주, 진행 중) 7')).toBe(true);
    expect(sparkLabel(t, 'costUsd', weeks, '2026-10-26')).toContain(
      '9월 7일 주 기록 없음, 9월 14일 주 $1.50',
    );
    // A partial week that is not this week was cut by the period end.
    expect(weekName(t, weeks[7]!, '2026-11-02')).toBe('10월 26일 주 (기간 끝에서 잘린 주)');
    expect(weekName(t, weeks[0]!, '2026-11-02')).toBe('9월 7일 주');
  });
});
