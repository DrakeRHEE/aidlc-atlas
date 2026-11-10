// U13 report change texts (BR96.3, AC6.3.1-AC6.3.3): the known metrics, and the sparkline's
// points and accessible name with week names.
// U25 (BR233.2, BR233.5; NFR7.252): deltaText, deltaPrefix and amountText left trend-format.ts
// with the change line. What their tests checked - each state (rise, fall, new, no change incl.
// 0 -> 0, no earlier data, "—" for a missing side), the rounded percent with its sign, the
// unpriced cost note and the week / n-day period words - is checked by
// tests/u25-report-chips/web/trend-view.test.ts on the new display (current value + chip or
// words), with at least as many assertions; the difference amounts ("2개", "$2.34") are no
// longer drawn (BR233.5). The checks of the functions that stay are here, unchanged.
import { describe, expect, it } from 'vitest';
import type { TrendWeek } from '../../../src/shared/contracts/index.ts';
import {
  daysOf,
  isTrendMetric,
  isWholeWeek,
  numberOf,
  sparkLabel,
  sparkPoints,
  weekName,
} from '../../../src/web/u8-reports-analytics/trend-format.ts';
import { translator } from './i18n-helpers.ts';

const t = translator('ko');

describe('U13 known trend metrics (BR96.3)', () => {
  it('knows the six metrics and no other name', () => {
    expect(isTrendMetric('costUsd')).toBe(true);
    expect(isTrendMetric('futureMetric')).toBe(false);
  });

  // U25: the period helpers that stay here (trend-view.ts calls them for the chip's period
  // label) keep their own checks in this owner folder, so the U13-scoped run still covers
  // trend-format.ts whole.
  it('counts the days of a range and tells a Monday-Sunday week (BR96.3)', () => {
    expect(daysOf({ from: '2026-10-26', to: '2026-11-01' })).toBe(7);
    expect(daysOf({ from: '2026-10-01', to: '2026-10-31' })).toBe(31);
    expect(isWholeWeek({ from: '2026-10-26', to: '2026-11-01' })).toBe(true);
    expect(isWholeWeek({ from: '2026-10-27', to: '2026-11-02' })).toBe(false);
    expect(isWholeWeek({ from: '2026-10-26', to: '2026-10-31' })).toBe(false);
  });

  it('reads a cost text as cents and keeps numbers and null', () => {
    expect(numberOf('costUsd', '12.34')).toBe(1234);
    expect(numberOf('costUsd', '12.5')).toBe(1250);
    expect(numberOf('costUsd', '7')).toBe(700);
    expect(numberOf('completedIntents', 3)).toBe(3);
    expect(numberOf('waitHours', null)).toBeNull();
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
