// U33 sentence numbers (AC3.2.1, AC3.2.2; BR333.2): every row of the functional-spec.md section
// 4.6 table, then the edges of masking, extraction and rounding. Every value is made up.
import { describe, expect, it } from 'vitest';
import type { FactUnit } from '../../../src/shared/contracts/index.ts';
import {
  candidatesOf,
  extractNumbers,
  maskText,
  numberMatches,
  roundAt,
  sentenceNumbersMatch,
} from '../../../src/server/u11-briefing/briefing/numbers.ts';

const LABEL = '261112-briefing-style-guide';
const keeps = (text: string, value: number, unit: FactUnit, labels: string[] = [LABEL]) =>
  sentenceNumbersMatch(text, [{ value, unit }], labels);

describe('U33 numbers - the section 4.6 table (BR333.2)', () => {
  it.each([
    ['12.3시간', 12.34, 'hours', true],
    ['12시간', 12.34, 'hours', true],
    ['13시간', 12.34, 'hours', false],
    ['3일', 72, 'hours', true],
    ['72시간', 72, 'hours', true],
    ['1.5일', 36, 'hours', true],
    ['40%', 0.4, 'ratio', true],
    ['40%', 40, 'pct', true],
    ['40', 40, 'pct', true],
    ['5.2%p', 5.2, 'pp', true],
    ['5.2%p', 5.2, 'pct', false],
    ['12.5% 줄었다', -12.5, 'pct', true],
    ['−12.5%', -12.5, 'pct', true],
    ['$4.76', 476, 'cents', true],
    ['4.76달러', 476, 'cents', true],
    ['476', 476, 'cents', true],
    ['1,234건', 1234, 'count', true],
    ['1.2만 건', 12000, 'count', true],
    ['1만 2천 건', 12000, 'count', true],
    ['12k', 12000, 'count', true],
    ['두 번', 2, 'count', true],
    ['two', 2, 'count', true],
    ['3~5건', 3, 'count', false],
    ['세 건', 3, 'count', true],
    [`${LABEL}는 진행 중`, 7, 'count', true],
    ['U33 단위, f-12, v0.4', 7, 'count', true],
    ['2026-11-15 기준, 11월 15일, 14:30에', 7, 'count', true],
    ['15일째', 15, 'days', true],
    ['1.2.3 판', 7, 'count', true],
  ] as const)('"%s" with %s %s keeps: %s', (text, value, unit, kept) => {
    expect(keeps(text, value, unit)).toBe(kept);
  });
});

const keepsAll = (text: string, values: readonly number[]) =>
  sentenceNumbersMatch(
    text,
    values.map((value) => ({ value, unit: 'count' })),
    [LABEL],
  );

// functional-spec.md section 4.6 change note (2026-11-15, code review R-01 and R-02), and the
// reviewer's repro sentences.
describe('U33 numbers - the 2026-11-15 change table (review R-01, R-02)', () => {
  it.each([
    ['3/10 단계', [3, 10], true],
    ['7/10 완료', [3, 10], false],
    ['11/15에', [3], false],
    ['5/9 단계', [5, 9], true],
    ['2/3 단계', [3], false],
    ['열두 개', [12], true],
    ['a dozen', [12], true],
    ['twelve', [12], true],
    ['스무 개', [3], false],
    ['삼백 건', [3], false],
    ['두 배', [3], false],
    ['eleven items', [3], false],
    ['열두 개의', [3], false],
    ['열한 건', [3], false],
    ['세 배', [3], true],
    ['twenty items', [3], false],
    ['a dozen items', [3], false],
    ['９９ 건', [99], true],
    ['９９ 건', [3], false],
    ['٩٩ 건', [99], false],
    ['10만큼 늘었다', [10], true],
    ['천천히 3건', [3], true],
    ['3천천히', [3], true],
    ['no one is waiting', [7], true],
    ['each one of them, one another', [7], true],
    ['one item', [1], true],
    ['one item', [3], false],
    ['스물다섯 명', [25], true],
    ['아흔아홉 번', [99], true],
    ['이천오백 건', [2500], true],
    ['삼백 건', [300], true],
    ['ninety items and a hundred', [90, 100], true],
  ] as const)('"%s" with %j keeps: %s', (text, values, kept) => {
    expect(keepsAll(text, values)).toBe(kept);
  });

  it('reads native and Sino-Korean numerals with 배 among the counting words', () => {
    const values = (text: string) => extractNumbers(text).map((n) => n.value);
    const native = '열한 건, 스무 개, 쉰 번, 예순두 곳, 일흔 회, 여든 단계, 두 배';
    expect(values(native)).toEqual([11, 20, 50, 62, 70, 80, 2]);
    expect(values('십 건, 삼백 건, 천 회, 이천오백 배, 사 건')).toEqual([10, 300, 1000, 2500]);
  });

  it('marks a non-ASCII decimal digit as unreadable, which never matches', () => {
    const [mark] = extractNumbers('٣ 건');
    expect(mark?.kind).toBe('unreadable');
    expect(numberMatches(mark!, candidatesOf([{ value: 3, unit: 'count' }]))).toBe(false);
  });
});

describe('U33 numbers - masking and extraction edges', () => {
  it('masks a label wherever it appears, longest first, and ignores one-character labels', () => {
    expect(maskText('a-1 a-12 a-1', ['a-12', 'a-1']).trim()).toBe('');
    expect(maskText('3 3', ['3'])).toBe('3 3');
  });

  // Review R-01: 11/15 is no longer masked (N/M gives two numbers); years, months, year dates
  // with slashes and letter-prefixed numbers still are.
  it('masks years, months, year dates and letter-prefixed numbers, but not N/M', () => {
    expect(extractNumbers(maskText('2026년 11월, 2026/11/15, 11/15, x-3, 단계-2, 3', []))).toEqual([
      { value: 11, exp: 0, kind: 'plain' },
      { value: 15, exp: 0, kind: 'plain' },
      { value: 3, exp: 0, kind: 'plain' },
    ]);
  });

  it('reads percent kinds, multipliers and their precision', () => {
    expect(extractNumbers('5%p 6% 1.2k 3천 2만')).toEqual([
      { value: 5, exp: 0, kind: 'pp' },
      { value: 6, exp: 0, kind: 'pct' },
      { value: 1200, exp: -2, kind: 'plain' },
      { value: 3000, exp: -3, kind: 'plain' },
      { value: 20000, exp: -4, kind: 'plain' },
    ]);
  });

  it('reads small Korean numerals before a counter only, Sino-Korean tens and English words', () => {
    expect(extractNumbers('한 건, 한국, 열 곳, 다섯 단계').map((n) => n.value)).toEqual([1, 10, 5]);
    expect(extractNumbers('십이 건, 삼십 회').map((n) => n.value)).toEqual([12, 30]);
    expect(extractNumbers('Ten items and one, but tone').map((n) => n.value)).toEqual([10, 1]);
  });

  it('drops a Sino-Korean numeral that matches nothing (the instructions forbid them)', () => {
    expect(keeps('십이 건', 3, 'count')).toBe(false);
  });

  it('keeps a sentence without numbers and drops a stray number', () => {
    expect(keeps('대기가 길다', 3, 'count')).toBe(true);
    expect(keeps('대기 4시간', 3, 'count')).toBe(false);
  });

  it('never matches a boolean or enum value as a number', () => {
    expect(sentenceNumbersMatch('1', [{ value: true, unit: 'none' }], [])).toBe(false);
    expect(candidatesOf([{ value: 'traced', unit: 'enum' }])).toEqual({
      plain: [],
      pct: [],
      pp: [],
    });
  });

  it('turns days into hours and ratio into percent among the candidates', () => {
    expect(candidatesOf([{ value: 2, unit: 'days' }]).plain).toEqual([2, 48]);
    expect(candidatesOf([{ value: 0.25, unit: 'ratio' }])).toEqual({
      plain: [0.25, 25],
      pct: [25],
      pp: [],
    });
  });
});

describe('U33 numbers - rounding (half away from zero, at the written precision)', () => {
  it('rounds the absolute value and removes binary noise first', () => {
    expect(roundAt(12.25, 1)).toBe(123);
    expect(roundAt(-2.5, 0)).toBe(3);
    expect(roundAt(12000, -3)).toBe(12);
    expect(roundAt(0.1 + 0.2, 1)).toBe(3);
  });

  it('matches only candidates of the same kind', () => {
    const candidates = candidatesOf([
      { value: 40, unit: 'count' },
      { value: 5, unit: 'pp' },
    ]);
    expect(numberMatches({ value: 40, exp: 0, kind: 'pct' }, candidates)).toBe(false);
    expect(numberMatches({ value: 40, exp: 0, kind: 'plain' }, candidates)).toBe(true);
    expect(numberMatches({ value: 5, exp: 0, kind: 'pp' }, candidates)).toBe(true);
  });

  it('needs every number of the sentence to match one of its facts', () => {
    const evidence = [
      { value: 3, unit: 'count' },
      { value: 476, unit: 'cents' },
    ];
    expect(sentenceNumbersMatch('3건, $4.8', evidence, [])).toBe(true);
    expect(sentenceNumbersMatch('3건, $4.9', evidence, [])).toBe(false);
  });
});
