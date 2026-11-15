// U33 sentence numbers (rules.md BR333.2 with its 2026-11-15 change; functional-spec.md section
// 4.6 and its change note - that table is the source). Pure: no clock, no file system, no
// network; every pattern is a literal (no RegExp is built at run time - a label is masked with
// indexOf).
// Order: normalize -> mask -> extract -> candidates -> match.
//   0. normalize: NFKC (full-width digits become ASCII digits). A decimal digit that is still not
//      ASCII (Arabic-Indic and the like) cannot be read: the sentence is dropped;
//   1. mask: the pack's scope and subject labels, fact ids (f-12), digits right after a Latin
//      letter or after "<letter>-" (U33, v2, x-3), dates (2026-11-15, 2026/11/15, 11월 15일,
//      2026년), times (14:30) and versions with two dots or more (1.2.3) are not numbers. N/M is
//      NOT masked: both numbers are matched (review R-01);
//   2. extract: Arabic numbers (commas, decimals) with a following % or %p, x 10,000 / x 1,000
//      for 만 / 천 ("1.2만", "1만 2천"; not 만큼, 천천히, 천히), x 1,000 for k; native Korean numerals
//      up to 아흔아홉 and Sino-Korean ones with 십 / 백 / 천 right before a counting word (배 among
//      them); English one..twenty, thirty..ninety, hundred and dozen (= 12) as whole words, `one`
//      not after no / any / some / every / each nor before of / another; both ends of a range
//      are extracted (they rarely match, so the sentence is dropped);
//   3. candidates: for every numeric evidence value v - v; cents v/100; ratio v*100; hours v/24;
//      days v*24. A % number may match pct values and ratio*100 only, a %p number pp values only;
//   4. match: absolute values rounded at the sentence number's own precision (half away from
//      zero) must be equal. One number that matches nothing drops the sentence.

/** `unreadable`: a number written in a form this file cannot read; it never matches. */
export type NumberKind = 'plain' | 'pct' | 'pp' | 'unreadable';

/** One number of a sentence: its value and the power of ten it was written at. */
export interface SentenceNumber {
  readonly value: number;
  /** round(|x| * 10^exp) compares two values at the written precision. */
  readonly exp: number;
  readonly kind: NumberKind;
}

export interface EvidenceValue {
  readonly value: number | boolean | string;
  readonly unit: string;
}

/** Masks with a literal pattern each (applied in this order, after the labels). */
const MASKS: readonly RegExp[] = [
  /f-\d+/g,
  /\d+(?:\.\d+){2,}/g,
  /\d{4}-\d{1,2}-\d{1,2}/g,
  /\d{4}\/\d{1,2}\/\d{1,2}/g,
  /\d{1,2}:\d{2}(?::\d{2})?/g,
  /\d{4}\s?년(?:\s?\d{1,2}\s?월)?(?:\s?\d{1,2}\s?일)?/g,
  /\d{1,2}\s?월(?:\s?\d{1,2}\s?일)?/g,
  /(?:[A-Za-z]|\p{L}-)\d+(?:\.\d+)*/gu,
];

const blank = (match: string): string => ' '.repeat(match.length);

/** Step 0: NFKC, so full-width digits read as ASCII digits. */
export const normalizeText = (text: string): string => text.normalize('NFKC');

/** Step 1: the text with every non-number part replaced by spaces. */
export function maskText(text: string, labels: readonly string[]): string {
  let out = text;
  const byLength = [...new Set(labels)]
    .filter((l) => l.length >= 2)
    .sort((a, b) => b.length - a.length);
  for (const label of byLength) {
    let at = out.indexOf(label);
    while (at !== -1) {
      out = out.slice(0, at) + ' '.repeat(label.length) + out.slice(at + label.length);
      at = out.indexOf(label, at + label.length);
    }
  }
  for (const mask of MASKS) out = out.replace(mask, blank);
  return out;
}

const PP_AFTER = /^\s?%p/;
const PCT_AFTER = /^\s?%/;
const MAN_THOUSAND_AFTER = /^\s?만\s?(\d+)\s?천(?![천히])/;
const MAN_AFTER = /^\s?만(?!큼)/;
const THOUSAND_AFTER = /^\s?천(?![천히])/;
const K_AFTER = /^[kK](?![A-Za-z])/;
/** A decimal digit that is not ASCII after NFKC (\d without the u flag is ASCII only). */
const FOREIGN_DIGIT = /(?![0-9])\p{Nd}/u;

const NATIVE =
  /(?<![\p{L}\p{N}])(열|스물|스무|서른|마흔|쉰|예순|일흔|여든|아흔)?(하나|한|둘|두|셋|세|넷|네|다섯|여섯|일곱|여덟|아홉)?\s?(?=개|건|명|번|곳|단계|회|배)/gu;
const NATIVE_TENS: Readonly<Record<string, number>> = {
  열: 10,
  스물: 20,
  스무: 20,
  서른: 30,
  마흔: 40,
  쉰: 50,
  예순: 60,
  일흔: 70,
  여든: 80,
  아흔: 90,
};
const NATIVE_ONES: Readonly<Record<string, number>> = {
  하나: 1,
  한: 1,
  둘: 2,
  두: 2,
  셋: 3,
  세: 3,
  넷: 4,
  네: 4,
  다섯: 5,
  여섯: 6,
  일곱: 7,
  여덟: 8,
  아홉: 9,
};
const SINO =
  /(?<![\p{L}\p{N}])(?:([일이삼사오육칠팔구]?)(천))?(?:([일이삼사오육칠팔구]?)(백))?(?:([일이삼사오육칠팔구]?)(십))?([일이삼사오육칠팔구]?)\s?(?=개|건|명|번|곳|단계|회|시간|일|배)/gu;
const SINO_DIGITS: Readonly<Record<string, number>> = {
  일: 1,
  이: 2,
  삼: 3,
  사: 4,
  오: 5,
  육: 6,
  칠: 7,
  팔: 8,
  구: 9,
};
const ENGLISH =
  /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|dozen)\b/gi;
const ENGLISH_VALUES: Readonly<Record<string, number>> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,
  dozen: 12,
};
/** `one` as a pronoun: "no one", "any one", "each one", "one of", "one another". */
const ONE_PRONOUN_BEFORE = /\b(?:no|any|some|every|each)\s+$/i;
const ONE_PRONOUN_AFTER = /^\s+(?:of|another)\b/i;

const fractionDigits = (digits: string): number => {
  const dot = digits.indexOf('.');
  return dot === -1 ? 0 : digits.length - dot - 1;
};

/** One Arabic number at `match` with what follows it (unit multipliers and percent signs). */
function arabicAt(
  masked: string,
  digits: string,
  end: number,
): { n: SentenceNumber; used: number } {
  const value = Number(digits.split(',').join(''));
  const d = fractionDigits(digits);
  const rest = masked.slice(end);
  const pp = PP_AFTER.exec(rest);
  if (pp) return { n: { value, exp: d, kind: 'pp' }, used: pp[0].length };
  const pct = PCT_AFTER.exec(rest);
  if (pct) return { n: { value, exp: d, kind: 'pct' }, used: pct[0].length };
  const manThousand = MAN_THOUSAND_AFTER.exec(rest);
  if (manThousand) {
    const total = value * 10_000 + Number(manThousand[1]) * 1_000;
    return { n: { value: total, exp: -3, kind: 'plain' }, used: manThousand[0].length };
  }
  const man = MAN_AFTER.exec(rest);
  if (man) return { n: { value: value * 10_000, exp: d - 4, kind: 'plain' }, used: man[0].length };
  const thousand = THOUSAND_AFTER.exec(rest) ?? K_AFTER.exec(rest);
  if (thousand) {
    return { n: { value: value * 1_000, exp: d - 3, kind: 'plain' }, used: thousand[0].length };
  }
  return { n: { value, exp: d, kind: 'plain' }, used: 0 };
}

const plain = (value: number): SentenceNumber => ({ value, exp: 0, kind: 'plain' });

/** The Sino-Korean value of one SINO match (it has 천, 백 or 십), else null. */
function sinoValue(m: RegExpMatchArray): number | null {
  if (m[2] === undefined && m[4] === undefined && m[6] === undefined) return null;
  const digit = (d: string | undefined, present: string | undefined): number =>
    present === undefined ? 0 : d === undefined || d === '' ? 1 : SINO_DIGITS[d]!;
  const ones = m[7] === undefined || m[7] === '' ? 0 : SINO_DIGITS[m[7]]!;
  return digit(m[1], m[2]) * 1_000 + digit(m[3], m[4]) * 100 + digit(m[5], m[6]) * 10 + ones;
}

/** Step 2: every number of a normalized, masked text. */
export function extractNumbers(masked: string): SentenceNumber[] {
  const out: SentenceNumber[] = [];
  if (FOREIGN_DIGIT.test(masked)) out.push({ value: Number.NaN, exp: 0, kind: 'unreadable' });
  // A fresh literal per call: its lastIndex is this call's own.
  const arabic = /\d+(?:,\d{3})*(?:\.\d+)?/g;
  for (let m = arabic.exec(masked); m !== null; m = arabic.exec(masked)) {
    const { n, used } = arabicAt(masked, m[0], m.index + m[0].length);
    out.push(n);
    arabic.lastIndex = m.index + m[0].length + used;
  }
  for (const m of masked.matchAll(NATIVE)) {
    if (m[1] === undefined && m[2] === undefined) continue;
    out.push(plain((m[1] ? NATIVE_TENS[m[1]]! : 0) + (m[2] ? NATIVE_ONES[m[2]]! : 0)));
  }
  for (const m of masked.matchAll(SINO)) {
    const value = sinoValue(m);
    if (value !== null) out.push(plain(value));
  }
  for (const m of masked.matchAll(ENGLISH)) {
    const word = m[1]!.toLowerCase();
    const at = m.index;
    if (
      word === 'one' &&
      (ONE_PRONOUN_BEFORE.test(masked.slice(0, at)) ||
        ONE_PRONOUN_AFTER.test(masked.slice(at + m[0].length)))
    ) {
      continue;
    }
    out.push(plain(ENGLISH_VALUES[word]!));
  }
  return out;
}

export interface Candidates {
  readonly plain: readonly number[];
  readonly pct: readonly number[];
  readonly pp: readonly number[];
}

/** Step 3: the values a sentence number may stand for. */
export function candidatesOf(evidence: readonly EvidenceValue[]): Candidates {
  const plainValues: number[] = [];
  const pct: number[] = [];
  const pp: number[] = [];
  for (const e of evidence) {
    if (typeof e.value !== 'number' || !Number.isFinite(e.value)) continue;
    const v = e.value;
    plainValues.push(v);
    if (e.unit === 'cents') plainValues.push(v / 100);
    if (e.unit === 'ratio') {
      plainValues.push(v * 100);
      pct.push(v * 100);
    }
    if (e.unit === 'hours') plainValues.push(v / 24);
    if (e.unit === 'days') plainValues.push(v * 24);
    if (e.unit === 'pct') pct.push(v);
    if (e.unit === 'pp') pp.push(v);
  }
  return { plain: plainValues, pct, pp };
}

/** |x| rounded at 10^-exp, half away from zero (toPrecision removes binary noise first). */
export function roundAt(x: number, exp: number): number {
  return Math.round(Number((Math.abs(x) * 10 ** exp).toPrecision(12)));
}

/** Step 4: one sentence number against the candidates of its kind (unreadable never matches). */
export function numberMatches(n: SentenceNumber, candidates: Candidates): boolean {
  if (n.kind === 'unreadable') return false;
  const pool = candidates[n.kind];
  const target = roundAt(n.value, n.exp);
  return pool.some((c) => roundAt(c, n.exp) === target);
}

/** BR333.2: true when every number of the text matches a value of its evidence. */
export function sentenceNumbersMatch(
  text: string,
  evidence: readonly EvidenceValue[],
  labels: readonly string[],
): boolean {
  const masked = maskText(normalizeText(text), labels.map(normalizeText));
  const numbers = extractNumbers(masked);
  if (numbers.length === 0) return true;
  const candidates = candidatesOf(evidence);
  return numbers.every((n) => numberMatches(n, candidates));
}
