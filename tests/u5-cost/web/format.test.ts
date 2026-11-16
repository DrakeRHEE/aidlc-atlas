// Screen-side helpers without a DOM (BR39.1, BR39.2, BR41.2, BR41.3, NFR2.30, NFR7.12, NFR8.5).
import { describe, expect, it } from 'vitest';
import { formatMessage } from '../../../src/web/app-shell/messages.ts';
import { DATA_NEUTRAL_COLORS } from '../../../src/web/app-shell/visual/theme-values.ts';
import {
  BAR_COLORS,
  choiceRange,
  contrastRatio,
  diffText,
  estimateLine,
  estimateNotes,
  periodText,
  reasonText,
  shareName,
  usdText,
} from '../../../src/web/u5-cost/format.ts';
import { U5_MESSAGES } from '../../../src/web/u5-cost/messages.ts';
import { costPath, intentHref, readCostLocation, scopeOf } from '../../../src/web/u5-cost/paths.ts';

const ko = U5_MESSAGES.ko;
const t = (key: string, params?: Readonly<Record<string, string | number>>) =>
  formatMessage(ko[key] ?? key, params);

describe('U5 screen helpers', () => {
  it('writes amounts with a dollar sign, thousands separators and a minus for differences', () => {
    expect(usdText('6.28')).toBe('$6.28');
    expect(usdText('1234.56')).toBe('$1,234.56');
    expect(usdText('1234567.00')).toBe('$1,234,567.00');
    expect(usdText('0.00')).toBe('$0.00');
    expect(usdText('-0.01')).toBe('−$0.01');
    expect(diffText(t, '-0.01', [])).toBe('반올림 차이 −$0.01');
    expect(diffText(t, '0.00', [])).toBeNull();
    expect(
      diffText(t, '0.05', [{ name: 'x', usd: null, percent: null, partlyUnpriced: true }]),
    ).toBe('나눠 보인 금액과 전체의 차이 $0.05 (반올림·가격 모름 포함)');
  });

  it('names the four reasons and writes the estimate line with the non-zero ones', () => {
    expect(
      (['unknown-harness', 'other-harness', 'no-completed-stage', 'no-cost-record'] as const).map(
        (r) => reasonText(t, r),
      ),
    ).toEqual(['하니스 모름', '다른 하니스', '아직 끝난 단계 없음', '비용 기록 없음']);
    const reasons = {
      'unknown-harness': 2,
      'other-harness': 0,
      'no-completed-stage': 0,
      'no-cost-record': 1,
    };
    expect(estimateLine(t, { excludedIntentCount: 3, excludedByReason: reasons })).toBe(
      '* 추정치 · Claude Code 작업만 · 3건 제외 (하니스 모름 2, 비용 기록 없음 1)',
    );
    expect(
      estimateLine(t, {
        excludedIntentCount: 0,
        excludedByReason: { ...reasons, 'unknown-harness': 0, 'no-cost-record': 0 },
      }),
    ).toBe('* 추정치 · Claude Code 작업만 · 0건 제외');
    expect(estimateNotes(t, { inProgressIntentCount: 2, hasUnpriced: true })).toEqual([
      '진행 중 인텐트 2건 포함',
      '가격을 모르는 모델 포함',
    ]);
  });

  it("shows 'main' as 주 대화 and other names as recorded", () => {
    expect(shareName(t, 'main')).toBe('주 대화');
    expect(shareName(t, '(구분 없음)')).toBe('구분 없음');
    expect(shareName(t, 'opus-5-5')).toBe('opus-5-5');
    expect(shareName(t, '<b>x</b>')).toBe('<b>x</b>');
    expect(formatMessage(U5_MESSAGES.en['u5.share.main']!)).toBe('Main conversation');
  });

  // U41 (BR414.3, NFR2.411): exactly '<synthetic>' gets screen words in both languages.
  it('shows <synthetic> as 기타(가격 모름) / Other (price unknown) and similar names as recorded', () => {
    const en = (key: string) => formatMessage(U5_MESSAGES.en[key] ?? key);
    expect(shareName(t, '<synthetic>')).toBe('기타(가격 모름)');
    expect(shareName(en, '<synthetic>')).toBe('Other (price unknown)');
    expect(
      ['<Synthetic>', '<synthetic> ', 'synthetic', '<synthetic-2>'].map((n) => shareName(t, n)),
    ).toEqual(['<Synthetic>', '<synthetic> ', 'synthetic', '<synthetic-2>']);
  });

  it('encodes keys with &, #, ? and spaces in the addresses and reads them back (NFR2.30)', () => {
    const odd = 'path:/work/a&b #1?/default';
    const href = costPath({
      period: 'custom',
      from: '2026-08-01',
      to: '2026-10-31',
      orgKey: odd,
      page: 2,
    });
    expect(href).toBe(
      `/cost?period=custom&from=2026-08-01&to=2026-10-31&orgKey=${new URLSearchParams({ orgKey: odd }).toString().slice(7)}&page=2`,
    );
    const back = readCostLocation(new URL(href, 'http://x').searchParams);
    expect(back).toMatchObject({ period: 'custom', from: '2026-08-01', orgKey: odd, page: 2 });
    expect(scopeOf(back)).toEqual({ level: 'org', key: odd });
    expect(costPath({ period: 'all', page: 1 })).toBe('/cost');
    expect(costPath({ period: 'thisMonth', from: '2026-01-01' })).toBe('/cost?period=thisMonth');
    expect(intentHref(`${odd}/261001-x`)).toBe(`/intents/${encodeURIComponent(`${odd}/261001-x`)}`);
    expect(readCostLocation(new URLSearchParams('period=bogus&page=-3'))).toEqual({
      period: 'all',
      page: 1,
    });
  });

  it('makes the preset dates in the given time zone at the given instant (NFR8.5)', () => {
    const now = Date.parse('2026-10-31T23:30:00Z');
    expect(choiceRange('thisMonth', { from: null, to: null }, 'Asia/Seoul', now)).toEqual({
      from: '2026-11-01',
      to: '2026-11-01',
    });
    expect(choiceRange('thisMonth', { from: null, to: null }, 'UTC', now)).toEqual({
      from: '2026-10-01',
      to: '2026-10-31',
    });
    expect(choiceRange('lastMonth', { from: null, to: null }, 'UTC', now)).toEqual({
      from: '2026-09-01',
      to: '2026-09-30',
    });
    const custom = { from: '2026-08-01', to: '2026-10-31' };
    expect(choiceRange('custom', custom, 'UTC', now)).toBe(custom);
    expect(periodText(t, custom)).toBe('2026-08-01 ~ 2026-10-31');
    expect(periodText(t, { from: null, to: null })).toBe('전체 기간');
    expect(periodText(t, { from: '2026-08-01', to: null })).toBe('2026-08-01부터');
    expect(periodText(t, { from: null, to: '2026-08-01' })).toBe('2026-08-01까지');
  });

  // U37 (BR374.4, NFR3.373): the bars are the neutral data colour on the data track - var()
  // references that follow the theme; their light and dark values are in theme-values.ts.
  it('keeps the bars at 3:1 or more against the background in light and dark (NFR7.12)', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(BAR_COLORS).toEqual({
      bar: 'var(--atlas-g-data-neutral)',
      background: 'var(--atlas-g-data-track)',
    });
    const [bar, background] = DATA_NEUTRAL_COLORS;
    for (const theme of ['light', 'dark'] as const) {
      expect(contrastRatio(bar![theme], background![theme]), theme).toBeGreaterThanOrEqual(3);
    }
  });
});
