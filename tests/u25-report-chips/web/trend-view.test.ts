// U25 report change view without a DOM (BR233.1-BR233.4, NFR6.251, NFR8.251): the seven rows of
// the decision table (0 -> 0 as no change), the chip's period label, the current value in the
// summary card's format for all six metrics, the unpriced cost note, and the chart words.
// U13's deltaText / deltaPrefix / amountText checks moved here (NFR7.252, code-summary.md): each
// state, the signed rounded percent (now drawn by the chip), the unpriced note and the week /
// n-day words are asserted on the new display, with at least as many assertions.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { PeriodDelta } from '../../../src/shared/contracts/index.ts';
import { deltaDisplay } from '../../../src/web/app-shell/visual/delta-format.ts';
import { VISUAL_MESSAGES } from '../../../src/web/app-shell/visual/messages.ts';
import { U8_CHART_MESSAGES } from '../../../src/web/u8-reports-analytics/chart-messages.ts';
import {
  currentValueText,
  periodDeltaToDelta,
  showsUnpricedNote,
  trendPeriodLabel,
  type ChangeView,
} from '../../../src/web/u8-reports-analytics/trend-view.ts';
import { translator } from '../../u13-cost-report-charts/web/i18n-helpers.ts';

const t = translator('ko');
const en = translator('en');
const FACTS = { previousHasData: true, costHasUnpriced: false };
const delta = (overrides: Partial<PeriodDelta> & Pick<PeriodDelta, 'metric'>): PeriodDelta => ({
  current: 0,
  previous: 0,
  change: null,
  isNew: false,
  ...overrides,
});

/** The chip's figure as drawn ("+20%"), or the words' key. */
function shown(view: ChangeView): string {
  if (view.kind === 'words') return view.key;
  const d = deltaDisplay(view.delta);
  return `${d.symbol} ${d.pctText ?? VISUAL_MESSAGES.ko[d.stateKey]}`;
}

describe('periodDeltaToDelta decision table (BR233.2)', () => {
  it('row 6: a rise is an up chip with change x 100 as a relative percent (was "▲ 2개 (+20%)")', () => {
    const d = delta({ metric: 'completedIntents', current: 12, previous: 10, change: 0.2 });
    const view = periodDeltaToDelta(d, FACTS);
    expect(view).toEqual({ kind: 'chip', delta: { state: 'up', pct: 20 } });
    // U38 (BR386.3): the figure carries no sign ("▲ +20%" -> "▲ 20%"); the arrow gives the way.
    expect(shown(view)).toBe('▲ 20%');
    expect(view.kind === 'chip' && view.delta.unit).toBe(undefined);
  });

  it('row 6: a fall is a down chip with a minus sign (was "▼ 3건 (-25%)")', () => {
    const d = delta({ metric: 'decisionCount', current: 9, previous: 12, change: -0.25 });
    // U38 (BR386.3): no sign before the figure ("▼ -25%" -> "▼ 25%", "▲ +23%" -> "▲ 23%").
    expect(shown(periodDeltaToDelta(d, FACTS))).toBe('▼ 25%');
    const cost = delta({ metric: 'costUsd', current: '12.34', previous: '10.00', change: 0.234 });
    expect(shown(periodDeltaToDelta(cost, FACTS))).toBe('▲ 23%');
  });

  it('row 4: a number that was 0 before is a new chip (was "새로 생김", AC6.3.2)', () => {
    const d = delta({ metric: 'inFlightIntents', current: 3, previous: 0, isNew: true });
    expect(periodDeltaToDelta(d, FACTS)).toEqual({ kind: 'chip', delta: { state: 'new' } });
    expect(shown(periodDeltaToDelta(d, FACTS))).toBe('— 신규');
  });

  it('row 5: equal values and two zeros are a none chip (was "변화 없음")', () => {
    const same = delta({ metric: 'waitHours', current: 6.25, previous: 6.25, change: 0 });
    expect(shown(periodDeltaToDelta(same, FACTS))).toBe('— 변화 없음');
    // 0 -> 0 has change null on the server; row 5 comes before row 7.
    expect(shown(periodDeltaToDelta(delta({ metric: 'completedIntents' }), FACTS))).toBe(
      '— 변화 없음',
    );
    const cents = delta({ metric: 'costUsd', current: '1.00', previous: '1.0', change: 0 });
    expect(periodDeltaToDelta(cents, FACTS)).toEqual({ kind: 'chip', delta: { state: 'none' } });
  });

  it('rows 1-3: no earlier data and a missing side keep the words (was "직전 자료 없음" / "—")', () => {
    const d = delta({ metric: 'completedIntents', current: 4, previous: 0 });
    expect(shown(periodDeltaToDelta(d, { ...FACTS, previousHasData: false }))).toBe(
      'u8.trend.noData',
    );
    expect(
      periodDeltaToDelta(delta({ metric: 'costUsd', current: null, previous: '1.00' }), FACTS),
    ).toEqual({ kind: 'words', key: 'u8.trend.none' });
    expect(
      periodDeltaToDelta(delta({ metric: 'costUsd', current: '1.00', previous: null }), FACTS),
    ).toEqual({ kind: 'words', key: 'u8.trend.none' });
    expect(periodDeltaToDelta(null, FACTS)).toEqual({ kind: 'words', key: 'u8.trend.none' });
    // A text that is not a number reads as a missing side, never NaN.
    const odd = delta({ metric: 'costUsd', current: 'x.yz', previous: '1.00', change: 0.5 });
    expect(periodDeltaToDelta(odd, FACTS)).toEqual({ kind: 'words', key: 'u8.trend.none' });
  });

  it('row 7 and a zero change: change null is new, change 0 is none, NaN is new', () => {
    const other = delta({ metric: 'elapsedHours', current: 5, previous: 4, change: null });
    expect(periodDeltaToDelta(other, FACTS)).toEqual({ kind: 'chip', delta: { state: 'new' } });
    const zero = delta({ metric: 'elapsedHours', current: 5, previous: 4, change: 0 });
    expect(periodDeltaToDelta(zero, FACTS)).toEqual({ kind: 'chip', delta: { state: 'none' } });
    const nan = delta({ metric: 'elapsedHours', current: 5, previous: 4, change: Number.NaN });
    expect(periodDeltaToDelta(nan, FACTS)).toEqual({ kind: 'chip', delta: { state: 'new' } });
  });

  it('moves goodDirection over only as up or down (C47 fallback: neutral)', () => {
    const base = { metric: 'costUsd', current: '2.00', previous: '1.00', change: 1 } as const;
    const good = periodDeltaToDelta(delta({ ...base, goodDirection: 'down' }), FACTS);
    expect(good).toEqual({ kind: 'chip', delta: { state: 'up', pct: 100, goodDirection: 'down' } });
    expect(good.kind === 'chip' && deltaDisplay(good.delta).meaning).toBe('delta.bad');
    const odd = delta({ ...base, goodDirection: 'sideways' as 'up' });
    const neutral = periodDeltaToDelta(odd, FACTS);
    expect(neutral.kind === 'chip' && 'goodDirection' in neutral.delta).toBe(false);
    expect(neutral.kind === 'chip' && deltaDisplay(neutral.delta).meaning).toBe('delta.neutral');
  });
});

describe('showsUnpricedNote (BR233.4)', () => {
  it('puts the note on the cost card with a chip or "직전 자료 없음", never with "—" (was "(일부 금액 모름)")', () => {
    const facts = { ...FACTS, costHasUnpriced: true };
    const cost = delta({ metric: 'costUsd', current: '1.00', previous: '1.00', change: 0 });
    expect(showsUnpricedNote(cost, periodDeltaToDelta(cost, facts), facts)).toBe(true);
    const noData = { ...facts, previousHasData: false };
    expect(showsUnpricedNote(cost, periodDeltaToDelta(cost, noData), noData)).toBe(true);
    const missing = delta({ metric: 'costUsd', current: null, previous: '1.00' });
    expect(showsUnpricedNote(missing, periodDeltaToDelta(missing, facts), facts)).toBe(false);
    const other = delta({ metric: 'completedIntents', current: 1, previous: 1, change: 0 });
    expect(showsUnpricedNote(other, periodDeltaToDelta(other, facts), facts)).toBe(false);
    expect(showsUnpricedNote(cost, periodDeltaToDelta(cost, FACTS), FACTS)).toBe(false);
    expect(showsUnpricedNote(null, { kind: 'words', key: 'u8.trend.none' }, facts)).toBe(false);
    expect(t('u8.trend.unpriced')).toBe('(일부 금액 모름)');
  });
});

describe('trendPeriodLabel (BR233.3)', () => {
  it('says 전주 for a Monday-Sunday week after another one, else 직전 n일 (was 전주 대비 / 직전 n일 대비)', () => {
    const week = { from: '2026-10-26', to: '2026-11-01' };
    expect(trendPeriodLabel(t, week, { from: '2026-10-19', to: '2026-10-25' })).toBe('전주');
    expect(
      trendPeriodLabel(
        t,
        { from: '2026-10-01', to: '2026-10-31' },
        { from: '2026-08-31', to: '2026-09-30' },
      ),
    ).toBe('직전 31일');
    expect(trendPeriodLabel(t, week, null)).toBe('직전 7일');
    expect(trendPeriodLabel(en, week, { from: '2026-10-19', to: '2026-10-25' })).toBe('prior week');
    expect(trendPeriodLabel(en, { from: '2025-01-01', to: '2025-12-31' }, null)).toBe(
      'prior 365 days',
    );
  });
});

describe('currentValueText (BR233.1)', () => {
  it('writes the six current values in the summary card formats', () => {
    expect(currentValueText(t, delta({ metric: 'completedIntents', current: 12 }))).toBe('12');
    expect(currentValueText(t, delta({ metric: 'inFlightIntents', current: 0 }))).toBe('0');
    expect(currentValueText(t, delta({ metric: 'decisionCount', current: 431 }))).toBe('431');
    expect(currentValueText(t, delta({ metric: 'elapsedHours', current: 4.54 }))).toBe('4.5시간');
    expect(currentValueText(t, delta({ metric: 'waitHours', current: 6.25 }))).toBe('6.3시간');
    expect(currentValueText(t, delta({ metric: 'costUsd', current: '2976.16' }))).toBe(
      '$2976.16 (추정)',
    );
    expect(currentValueText(en, delta({ metric: 'waitHours', current: 1 }))).toBe('1.0 h');
  });

  it('writes "—" for a missing value, a failed trend and a text that is not a number', () => {
    expect(currentValueText(t, null)).toBe('—');
    expect(currentValueText(t, delta({ metric: 'costUsd', current: null }))).toBe('—');
    expect(currentValueText(t, delta({ metric: 'costUsd', current: 'abc' }))).toBe('—');
  });
});

describe('report chart words (NFR8.251)', () => {
  const REMOVED = ['prefixWeek', 'prefixDays', 'new', 'same', 'count', 'decisions'].map(
    (k) => `u8.trend.${k}`,
  );

  it('has the new keys in ko and en and none of the retired ones', () => {
    for (const lang of ['ko', 'en'] as const) {
      const bundle = U8_CHART_MESSAGES[lang];
      expect(REMOVED.filter((k) => Object.hasOwn(bundle, k))).toEqual([]);
      for (const k of ['u8.trend.period.week', 'u8.trend.period.days', 'u8.trend.noteLabel']) {
        expect(bundle[k]?.length, `${lang} ${k}`).toBeGreaterThan(0);
      }
    }
    expect(t('u8.trend.noteLabel')).toBe('비용 단서 보기');
    expect(en('u8.trend.noteLabel')).toBe('Show the cost note');
  });

  it('leaves no reference to a retired key under src/', () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)],
      );
    const hits = files(join(process.cwd(), 'src')).filter((f) => {
      const text = readFileSync(f, 'utf8');
      return REMOVED.some((k) => text.includes(`'${k}'`));
    });
    expect(hits).toEqual([]);
  });
});
