// U24 card and line display calculation (BR221.3 digits, BR222.1-BR222.3, BR223.1-BR223.2,
// BR226.1-BR226.2; AC1.2.1, AC1.2.3, AC1.3.2, AC2.1.4, AC2.2.1, AC2.2.2, AC2.2.4, AC4.1.1,
// AC4.1.3, AC4.2.1, AC10.3.1; NFR6.241, NFR8.241, NFR9.241): the four assurance rows with their
// periods and links, the four savings states, the basis labels and unit formats (the scope item
// by name, unknown keys left out), the leverage line and the scale pieces left out one by one,
// and the digits. Made-up values only.
import { describe, expect, it } from 'vitest';
import type { SavingsBasisItem, ScaleFacts } from '../../../src/shared/contracts/index.ts';
import {
  assuranceRows,
  basisLines,
  countText,
  joinPieces,
  leverageCell,
  leverageText,
  multiplierText,
  oneDecimalText,
  pctText,
  roundHalfUp,
  savingsView,
  scalePieces,
} from '../../../src/web/u10-value-insights/insights-view.ts';
import { U10_MESSAGES } from '../../../src/web/u10-value-insights/messages.ts';
import {
  hasValueMessage,
  PART_MESSAGES,
} from '../../../src/web/u10-value-insights/part-messages.ts';
import { assuranceItem, ESTIMATED, insights, tOf } from '../fixtures.ts';

describe('lazy part messages (NFR8.241, choice B)', () => {
  it('keep the u10.value. prefix, both languages and no clash with the registered keys', () => {
    // Outside the registry's clash check, so the discipline is checked here instead.
    const keys = Object.keys(PART_MESSAGES.ko);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.every((k) => k.startsWith('u10.value.') && !k.startsWith('u10.visual.'))).toBe(
      true,
    );
    expect(Object.keys(PART_MESSAGES.en).sort()).toEqual([...keys].sort());
    expect(keys.filter((k) => Object.hasOwn(U10_MESSAGES.ko, k))).toEqual([]);
    expect(Object.keys(U10_MESSAGES.en).sort()).toEqual(Object.keys(U10_MESSAGES.ko).sort());
  });
});

const ko = tOf('ko');
const en = tOf('en');
const data = insights();

describe('digits (BR221.3, FD review R-08)', () => {
  it('rounds half-up for both signs and keeps one decimal or a whole number', () => {
    expect([roundHalfUp(2.5), roundHalfUp(-2.5), roundHalfUp(2.4)]).toEqual([3, -3, 2]);
    expect(oneDecimalText(27.66, 'ko')).toBe('27.7');
    expect(oneDecimalText(4, 'ko')).toBe('4');
    expect(oneDecimalText(-0.04, 'en')).toBe('0');
    expect(pctText(95.5, 'ko')).toBe('96');
    expect(countText(1_787, 'en')).toBe('1,787');
    expect(multiplierText(4.25, 'ko')).toBe('×4.3');
  });
});

describe('assurance rows (BR222.1-BR222.3)', () => {
  it('gives the four rows in contract order with half-up integer percentages', () => {
    const rows = assuranceRows(data.assurance, 'ko');
    expect(rows.map((r) => r.key)).toEqual([
      'decision-trace',
      'named-approver',
      'finding-disposition',
      'chain-link',
    ]);
    expect(rows.map((r) => r.pct)).toEqual(['100', '97', '100', '96']);
  });

  it('labels the periods by ASSURANCE_ORG_PERIODS and links search x3, trace x1 (AC4.2.1)', () => {
    const rows = assuranceRows(data.assurance, 'en');
    expect(rows.map((r) => ko(r.periodKey))).toEqual(['최근 8주', '누적', '누적', '누적']);
    expect(rows.map((r) => r.href)).toEqual(['/decisions', '/decisions', '/decisions', '/trace']);
    expect(rows.map((r) => en(r.linkKey))).toEqual(['Search', 'Search', 'Search', 'Trace']);
    expect(en(rows[3]!.labelKey)).toBe('Requirement chain link rate');
  });

  it('leaves only an empty-denominator or missing item without a number (AC4.1.3)', () => {
    const rows = assuranceRows(
      {
        items: [
          assuranceItem('decision-trace', 90),
          { key: 'named-approver', available: false },
          assuranceItem('chain-link', Number.NaN),
        ],
      },
      'ko',
    );
    expect(rows.map((r) => r.pct)).toEqual(['90', null, null, null]);
    expect(assuranceRows(undefined, 'ko').every((r) => r.pct === null)).toBe(true);
  });
});

describe('savings states (BR223.1)', () => {
  it('formats an estimated amount as whole money with its basis (AC2.2.1)', () => {
    const view = savingsView(ESTIMATED, 'ko');
    expect(view).toEqual({
      kind: 'estimated',
      amount: '$2,976',
      basis: [
        { labelKey: 'u10.value.basis.savings.basis.topFrMet', value: '15' },
        { labelKey: 'u10.value.basis.savings.basis.hoursPerTopFr', value: '16h (0.7일)' },
        { labelKey: 'u10.value.basis.savings.basis.humanHours', value: '155.3h (6.5일)' },
        { labelKey: 'u10.value.basis.savings.basis.hourlyRate', value: '$120' },
        { labelKey: 'u10.value.basis.savings.basis.savedHours', value: '84.8h (3.5일)' },
        { labelKey: 'u10.value.basis.savings.scope.cumulative', value: null },
      ],
    });
  });

  it('keeps the unset, currency-mismatch and non-positive states without an amount (AC2.2.2, AC2.1.4, AC2.2.4)', () => {
    expect(savingsView({ state: 'unset' }, 'ko')).toEqual({ kind: 'unset' });
    expect(savingsView({ state: 'currency-mismatch', currency: 'KRW' }, 'ko')).toEqual({
      kind: 'currency-mismatch',
      currency: 'KRW',
    });
    expect(savingsView({ state: 'non-positive', currency: 'USD' }, 'ko')).toEqual({
      kind: 'non-positive',
      basis: [],
    });
    const withBasis = savingsView({ ...ESTIMATED, state: 'non-positive', amountCents: -10 }, 'en');
    expect(withBasis.kind).toBe('non-positive');
    expect(withBasis.kind === 'non-positive' && withBasis.basis[1]?.value).toBe('16h (0.7 days)');
  });

  it('falls back to unavailable instead of throwing on an unknown state or amount (NFR6.241)', () => {
    expect(savingsView({ state: 'estimated', amountCents: Number.NaN }, 'ko')).toEqual({
      kind: 'unavailable',
    });
    expect(savingsView({ state: 'later' } as never, 'ko')).toEqual({ kind: 'unavailable' });
    expect(savingsView(undefined, 'ko')).toEqual({ kind: 'unavailable' });
    expect(savingsView({ state: 'currency-mismatch', currency: 'XYZ' as never }, 'ko')).toEqual({
      kind: 'currency-mismatch',
      currency: '—',
    });
  });
});

describe('basis lines (BR223.2)', () => {
  it('shows the scope item by name only and leaves unknown keys, units and raws out', () => {
    const basis = [
      { labelKey: 'savings.scope.intent', raw: 0, unit: 'count' },
      { labelKey: 'savings.basis.later', raw: 3, unit: 'count' },
      { labelKey: 'savings.basis.topFrMet', raw: 3, unit: 'later' },
      { labelKey: 'savings.basis.humanHours', raw: Number.NaN, unit: 'hours' },
      { labelKey: 'savings.basis.hourlyRate', raw: Number.POSITIVE_INFINITY, unit: 'cents' },
      { labelKey: 'savings.basis.savedHours', raw: 2.5, unit: 'multiplier' },
      { labelKey: 7, raw: 1, unit: 'count' },
      null,
    ] as unknown as SavingsBasisItem[];
    expect(basisLines(basis, 'USD', 'ko')).toEqual([
      { labelKey: 'u10.value.basis.savings.scope.intent', value: null },
      { labelKey: 'u10.value.basis.savings.basis.savedHours', value: '×2.5' },
    ]);
    expect(basisLines(undefined, 'USD', 'ko')).toEqual([]);
    expect(en('u10.value.basis.savings.scope.cumulative')).toBe('Scope: cumulative (not 8 weeks)');
  });

  it('draws a basis label held by the registered bundle too, not only the lazy one (review R-03)', () => {
    // The judgment is "the message exists", over both sources: a label moved from
    // part-messages.ts to messages.ts keeps its item instead of vanishing silently.
    const basis = [
      { labelKey: 'savings.basis.humanHours', raw: 2, unit: 'hours' },
      { labelKey: 'savings.basis.movedToRegistered', raw: 4, unit: 'count' },
    ] as unknown as SavingsBasisItem[];
    const registeredOnly = (key: string): boolean =>
      key === 'u10.value.basis.savings.basis.movedToRegistered';
    expect(basisLines(basis, 'USD', 'ko', registeredOnly)).toEqual([
      { labelKey: 'u10.value.basis.savings.basis.movedToRegistered', value: '4' },
    ]);
    // The shipped judgment answers over the registered AND the lazy bundle.
    expect(hasValueMessage('u10.value.basis.savings.basis.humanHours')).toBe(true);
    expect(hasValueMessage('u10.value.assurance.title')).toBe(true);
    expect(hasValueMessage('u10.value.basis.savings.basis.later')).toBe(false);
  });
});

describe('leverage line and scale pieces (BR226.1-BR226.2)', () => {
  it('writes the leverage with the elapsed hours and days aside (AC1.3.2, AC10.3.1)', () => {
    expect(leverageText(data.leverage, ko, 'ko')).toBe('사람 155.4h → 561.2h (23.4일) 분량 · ×3.6');
    expect(leverageText(data.leverage, en, 'en')).toBe('Human 155.4h → 561.2h (23.4 days) · ×3.6');
  });

  it('leaves the leverage out when it does not hold or a value is missing (AC1.1.2)', () => {
    expect(leverageText({ available: false }, ko, 'ko')).toBeNull();
    expect(leverageText({ ...data.leverage, humanHours: 0 }, ko, 'ko')).toBeNull();
    expect(leverageText({ available: true, humanHours: 1, totalHours: 2 }, ko, 'ko')).toBeNull();
    expect(leverageText({ ...data.leverage, totalHours: Number.NaN }, ko, 'ko')).toBeNull();
    expect(leverageText(undefined, ko, 'ko')).toBeNull();
  });

  // U40 (BR402.3 change line, AC9.4.3): the same values split into the KPI cell's number and
  // its secondary line, with the same checks.
  it('splits the leverage into the cell number and its hours line (U40 BR402.3)', () => {
    expect(leverageCell(data.leverage, ko, 'ko')).toEqual({
      multiplier: '×3.6',
      hours: '사람 155.4h → 561.2h (23.4일) 분량',
    });
    expect(leverageCell(data.leverage, en, 'en')).toEqual({
      multiplier: '×3.6',
      hours: 'Human 155.4h → 561.2h (23.4 days)',
    });
  });

  it('gives no leverage cell when it does not hold or a value is missing (U40 BR402.7)', () => {
    expect(leverageCell({ available: false }, ko, 'ko')).toBeNull();
    expect(leverageCell(undefined, ko, 'ko')).toBeNull();
    expect(leverageCell({ available: true, humanHours: 1, totalHours: 2 }, ko, 'ko')).toBeNull();
    expect(leverageCell({ ...data.leverage, totalHours: Number.NaN }, ko, 'ko')).toBeNull();
  });

  it('gives no leverage cell for a value at or below zero (U40 BR402.7)', () => {
    expect(leverageCell({ ...data.leverage, humanHours: 0 }, ko, 'ko')).toBeNull();
    expect(leverageCell({ ...data.leverage, totalHours: -1 }, ko, 'ko')).toBeNull();
    expect(leverageCell({ ...data.leverage, multiplier: 0 }, ko, 'ko')).toBeNull();
  });

  it('writes the multiplier with one decimal, half-up, in the cell (U40 BR402.3)', () => {
    expect(leverageCell({ ...data.leverage, multiplier: 4.25 }, en, 'en')?.multiplier).toBe('×4.3');
  });

  it('gives the organization scale pieces in order (AC1.2.1)', () => {
    expect(scalePieces(data.scale, 'org', ko, 'ko')).toEqual([
      '완료 인텐트 6',
      '완료 단위 21',
      '상위 FR 15/16',
      '하위 FR 66/67',
      'NFR Met 272',
    ]);
    expect(scalePieces(data.scale, 'intent', en, 'en')).toEqual([
      'Completed units 21',
      'Top FR 15/16',
      'Sub FR 66/67',
      'NFR Met 272',
    ]);
  });

  it('leaves each absent piece out on its own and appends the test metrics (AC1.2.3)', () => {
    const noTrace: ScaleFacts = { completedIntents: 2, completedUnits: 4 };
    expect(scalePieces(noTrace, 'org', ko, 'ko')).toEqual(['완료 인텐트 2', '완료 단위 4']);
    const withTests: ScaleFacts = {
      completedUnits: 7,
      topFr: { met: 0, total: 0 },
      nfrMet: -1,
      testMetrics: { tests: 1_787, coveragePct: 96.66 },
    };
    expect(scalePieces(withTests, 'intent', ko, 'ko')).toEqual([
      '완료 단위 7',
      '시험 1,787 · 커버리지 96.7%',
    ]);
    expect(scalePieces(undefined, 'org', ko, 'ko')).toEqual([]);
    expect(scalePieces(null as never, 'org', ko, 'ko')).toEqual([]);
  });

  it('joins pieces with " · " and gives null for none', () => {
    expect(joinPieces(['a', 'b'])).toBe('a · b');
    expect(joinPieces([])).toBeNull();
  });
});
