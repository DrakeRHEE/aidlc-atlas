// U24 lead sentence (BR221.1-BR221.3; AC3.1.1-AC3.1.4, AC3.2.1-AC3.2.5, AC3.3.1, AC10.2.1;
// NFR6.241, NFR8.241, NFR9.241): the fixed fragment order and the "최근 8주" period, the strong
// key figures, the overstatement guard (full / partial trace with p taken from the same
// answer's decision-trace item, its absence, the cost caveat), fragments left out one by one,
// every fragment unavailable -> nothing, ko and en, whole money. Made-up values only.
import { describe, expect, it } from 'vitest';
import type { LeadFragment } from '../../../src/shared/contracts/index.ts';
import {
  leadSentence,
  leadText,
  templatePieces,
} from '../../../src/web/u10-value-insights/lead-template.ts';
import { assuranceItem, fragment, insights, off, tOf } from '../fixtures.ts';

const ko = tOf('ko');
const en = tOf('en');
const data = insights();

const sentence = (
  fragments: LeadFragment[],
  assurance = data.assurance,
  lang: 'ko' | 'en' = 'ko',
) => leadSentence({ fragments }, assurance, lang === 'ko' ? ko : en, lang);

describe('lead sentence assembly (BR221.1)', () => {
  it('joins every available fragment in the fixed order after "최근 8주:"', () => {
    const pieces = leadSentence(data.lead, data.assurance, ko, 'ko');
    expect(leadText(pieces)).toBe(
      '최근 8주: 1명 · 인텐트 6건 완료 · 사람 개입 27.7% · $2,976 · 결정 907건 전부 추적 가능',
    );
  });

  it('marks exactly the key figures strong (AC3.1.3)', () => {
    const pieces = leadSentence(data.lead, data.assurance, ko, 'ko');
    expect(pieces.filter((p) => p.strong).map((p) => p.text)).toEqual([
      '1',
      '6',
      '27.7',
      '$2,976',
      '907',
    ]);
    expect(pieces[0]).toEqual({ text: '최근 8주: ', strong: false });
  });

  it('keeps the fixed order whatever order the server sends (AC3.1.4 period first)', () => {
    const reversed = [...data.lead.fragments].reverse();
    expect(leadText(sentence(reversed))).toBe(
      '최근 8주: 1명 · 인텐트 6건 완료 · 사람 개입 27.7% · $2,976 · 결정 907건 전부 추적 가능',
    );
  });

  it('writes the English sentence with the singular and plural words (AC3.1.3, NFR8.241)', () => {
    expect(leadText(leadSentence(data.lead, data.assurance, en, 'en'))).toBe(
      'Last 8 weeks: 1 person · 6 intents completed · human involvement 27.7% · $2,976 · all 907 decisions traceable',
    );
    const plural = sentence([fragment('people', 3), fragment('completed', 1)], undefined, 'en');
    expect(leadText(plural)).toBe('Last 8 weeks: 3 people · 1 intent completed');
  });

  it('drops the cents and groups the thousands (BR221.3, AC10.2.1)', () => {
    const pieces = sentence([fragment('cost', 1_234_599), fragment('decisions', 12_345)]);
    expect(leadText(pieces)).toBe('최근 8주: $12,345 · 결정 12,345건');
  });
});

describe('overstatement guard (BR221.2)', () => {
  it('says "추적률 p%" with p from the same answer\'s decision-trace item, half-up (AC3.2.1)', () => {
    const assurance = { items: [assuranceItem('decision-trace', 95.5)] };
    const pieces = sentence([fragment('decisions', 907, 'partial-trace')], assurance);
    expect(leadText(pieces)).toBe('최근 8주: 결정 907건 · 추적률 96%');
    expect(pieces.filter((p) => p.strong).map((p) => p.text)).toEqual(['907', '96']);
    const english = sentence([fragment('decisions', 907, 'partial-trace')], assurance, 'en');
    expect(leadText(english)).toBe('Last 8 weeks: 907 decisions · 96% traceable');
  });

  it('leaves the rate part out when the decision-trace item does not hold', () => {
    const empty = { items: [{ key: 'decision-trace' as const, available: false }] };
    expect(leadText(sentence([fragment('decisions', 5, 'partial-trace')], empty))).toBe(
      '최근 8주: 결정 5건',
    );
    // No assurance answer at all (the parameter default is bypassed on purpose).
    const noAssurance = leadSentence(
      { fragments: [fragment('decisions', 5, 'partial-trace')] },
      undefined,
      ko,
      'ko',
    );
    expect(leadText(noAssurance)).toBe('최근 8주: 결정 5건');
    // No note at all never claims "전부 추적 가능" either.
    expect(leadText(sentence([fragment('decisions', 5)]))).toBe('최근 8주: 결정 5건');
  });

  it('adds the cost caveat to the cost piece only (AC3.2.2)', () => {
    const pieces = sentence([fragment('cost', 50_000, 'cost-caveat'), fragment('people', 2)]);
    expect(leadText(pieces)).toBe('최근 8주: 2명 · $500 (일부 인텐트 비용 정보 없음)');
    expect(pieces.find((p) => p.text.includes('일부'))?.strong).toBe(false);
  });
});

describe('left-out fragments (AC3.2.3-AC3.2.5, NFR6.241)', () => {
  it('leaves out an unavailable fragment and keeps the rest', () => {
    const pieces = sentence([off('people'), fragment('completed', 6), off('involvement')]);
    expect(leadText(pieces)).toBe('최근 8주: 인텐트 6건 완료');
  });

  it('gives nothing when no fragment holds (AC3.2.5: the block is not drawn)', () => {
    expect(
      sentence(
        ['people', 'completed', 'involvement', 'cost', 'decisions'].map((k) =>
          off(k as LeadFragment['key']),
        ),
      ),
    ).toEqual([]);
    expect(leadSentence(undefined, undefined, ko, 'ko')).toEqual([]);
    expect(leadSentence({ fragments: null as never }, undefined, ko, 'ko')).toEqual([]);
  });

  it('never throws on a raw it cannot show, an unknown key or a doubled key', () => {
    const odd = [
      { key: 'people', available: true } as LeadFragment,
      { key: 'cost', available: true, raw: Number.NaN } as LeadFragment,
      { key: 'later-key', available: true, raw: 1 } as unknown as LeadFragment,
      fragment('completed', 2),
      fragment('completed', 99),
    ];
    expect(leadText(sentence(odd))).toBe('최근 8주: 인텐트 2건 완료');
  });
});

describe('templatePieces', () => {
  it('splits plain and filled places, keeping an unfilled place as written', () => {
    expect(templatePieces('a {x} b {y}', { x: '1' })).toEqual([
      { text: 'a ', strong: false },
      { text: '1', strong: true },
      { text: ' b ', strong: false },
      { text: '{y}', strong: false },
    ]);
    expect(templatePieces('{x}', { x: '7' })).toEqual([{ text: '7', strong: true }]);
  });
});
