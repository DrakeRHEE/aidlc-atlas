// U24 display calculation of the value cards and lines (BR222.1-BR222.3, BR223.1-BR223.2,
// BR226.1-BR226.2, BR221.3 digits; NFR6.241, NFR9.241). Pure: the server (U23, C40) gives the
// verdicts (state, available, note) and the raw values; this file only chooses wordings and
// formats numbers - it never computes a metric. Every function is total: an empty, null or
// unknown input gives an omitted result, never a throw (NFR6.241).
// Digits (FD review R-08): percentages with one decimal half-up, hours in h with one decimal,
// the leverage multiplier as ×one decimal half-up, assurance percentages as half-up integers.
import {
  ASSURANCE_KEYS,
  ASSURANCE_ORG_PERIODS,
  BASELINE_CURRENCIES,
  COST_CURRENCY,
  SAVINGS_SCOPE_LABEL_KEYS,
  type AssuranceFacts,
  type AssuranceKey,
  type LeverageFacts,
  type Ratio,
  type SavingsBasisItem,
  type SavingsEstimate,
  type ScaleFacts,
} from '../../shared/contracts/index.ts';
import type { Translate } from '../app-shell/messages.ts';
import type { Lang } from '../app-shell/registry.ts';
import { hoursWithDays, moneyWhole } from '../app-shell/visual/index.ts';
import { hasValueMessage } from './part-messages.ts';

const LOCALES: Readonly<Record<Lang, string>> = { ko: 'ko-KR', en: 'en-US' };

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** Half-up rounding of a signed value (0.5 -> 1, -0.5 -> -1); Math.round rounds -0.5 to 0. */
export function roundHalfUp(value: number): number {
  return value < 0 ? -Math.round(-value) : Math.round(value);
}

/** A whole count with the language's grouping ("1,234"). */
export function countText(value: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALES[lang], { maximumFractionDigits: 0 }).format(
    roundHalfUp(value),
  );
}

/** One decimal, half-up, a trailing .0 dropped ("27.7", "4"). */
export function oneDecimalText(value: number, lang: Lang): string {
  const rounded = roundHalfUp(value * 10) / 10;
  return new Intl.NumberFormat(LOCALES[lang], { maximumFractionDigits: 1 }).format(
    rounded === 0 ? 0 : rounded,
  );
}

/** BR221.3: an assurance or trace percentage as a half-up integer ("96"). */
export function pctText(pct: number, lang: Lang): string {
  return countText(pct, lang);
}

/** BR221.3: "×4.1" - the multiplier with one decimal, half-up. */
export function multiplierText(value: number, lang: Lang): string {
  // The same sign in both languages, so no message (the entry share, NFR10.241).
  return `×${oneDecimalText(value, lang)}`;
}

// ---------------------------------------------------------------------------------------------
// Governance assurance card (BR222)

export type AssuranceHref = '/decisions' | '/trace';

export interface AssuranceRow {
  readonly key: AssuranceKey;
  /** Message key of the row label. */
  readonly labelKey: string;
  /** Message key of the period wording (ASSURANCE_ORG_PERIODS). */
  readonly periodKey: string;
  /** BR222.3: decision search for three items, the trace list for the chain link. */
  readonly href: AssuranceHref;
  readonly linkKey: string;
  /** The half-up integer percentage, or null when the denominator is empty (BR222.2). */
  readonly pct: string | null;
}

/** BR222.1-BR222.3: the four rows in contract order; a missing item reads as empty. */
export function assuranceRows(facts: AssuranceFacts | undefined, lang: Lang): AssuranceRow[] {
  const items = Array.isArray(facts?.items) ? facts.items : [];
  return ASSURANCE_KEYS.map((key) => {
    const item = items.find((i) => i?.key === key);
    const target = key === 'chain-link' ? 'trace' : 'decisions';
    return {
      key,
      labelKey: `u10.value.assurance.key.${key}`,
      periodKey: `u10.value.assurance.period.${ASSURANCE_ORG_PERIODS[key]}`,
      href: target === 'trace' ? '/trace' : '/decisions',
      linkKey: `u10.value.assurance.link.${target}`,
      pct: item?.available === true && isNumber(item.pct) ? pctText(item.pct, lang) : null,
    };
  });
}

// ---------------------------------------------------------------------------------------------
// Savings estimate card (BR223)

export interface BasisLine {
  /** The u10.value.basis.<labelKey> message key. */
  readonly labelKey: string;
  /** The formatted raw value; null for the scope item, drawn by its name only (review R-07). */
  readonly value: string | null;
}

export type SavingsView =
  | { readonly kind: 'unset' }
  | { readonly kind: 'estimated'; readonly amount: string; readonly basis: readonly BasisLine[] }
  | { readonly kind: 'currency-mismatch'; readonly currency: string }
  | { readonly kind: 'non-positive'; readonly basis: readonly BasisLine[] }
  | { readonly kind: 'unavailable' };

/** BR223.2: the raw value of one basis item in its unit's format, or null when it cannot be. */
function basisValue(item: SavingsBasisItem, currency: string, lang: Lang) {
  if (!isNumber(item.raw)) return null;
  switch (item.unit) {
    case 'hours':
      return hoursWithDays(item.raw, lang) || null;
    case 'cents':
      return moneyWhole(item.raw, currency) || null;
    case 'count':
      return countText(item.raw, lang);
    case 'multiplier':
      return multiplierText(item.raw, lang);
    default:
      return null;
  }
}

/**
 * Whether a `u10.value.*` key has a wording. Injected so this pure file judges "the message
 * exists" over BOTH message sources (review R-03) without owning either table; the default
 * answers over the registered and the lazy bundle together.
 */
export type HasMessage = (key: string) => boolean;

/**
 * BR223.2: the basis items as label + formatted value. The scope item (savings.scope.*) keeps
 * its name only and never its raw; an item whose labelKey has no message IN EITHER BUNDLE, or
 * whose value cannot be formatted, is left out quietly (NFR6 - never thrown). Moving a basis
 * label between messages.ts and part-messages.ts therefore never drops the item.
 */
export function basisLines(
  basis: readonly SavingsBasisItem[] | undefined,
  currency: string,
  lang: Lang,
  hasMessage: HasMessage = hasValueMessage,
): BasisLine[] {
  const lines: BasisLine[] = [];
  for (const item of Array.isArray(basis) ? basis : []) {
    if (typeof item?.labelKey !== 'string') continue;
    const labelKey = `u10.value.basis.${item.labelKey}`;
    if (!hasMessage(labelKey)) continue;
    if (SAVINGS_SCOPE_LABEL_KEYS.includes(item.labelKey)) {
      lines.push({ labelKey, value: null });
      continue;
    }
    const value = basisValue(item, currency, lang);
    if (value !== null) lines.push({ labelKey, value });
  }
  return lines;
}

const currencyName = (currency: unknown): string =>
  (BASELINE_CURRENCIES as readonly unknown[]).includes(currency) ? String(currency) : '—';

/**
 * BR223.1: the four savings states. Only `estimated` carries an amount (whole money, cents
 * dropped); `non-positive` keeps the badge and the basis but never shows a negative as a gain;
 * an unknown state or an estimated amount that cannot be formatted is `unavailable`.
 */
export function savingsView(
  savings: SavingsEstimate | undefined,
  lang: Lang,
  hasMessage: HasMessage = hasValueMessage,
): SavingsView {
  const currency = typeof savings?.currency === 'string' ? savings.currency : COST_CURRENCY;
  switch (savings?.state) {
    case 'unset':
      return { kind: 'unset' };
    case 'currency-mismatch':
      return { kind: 'currency-mismatch', currency: currencyName(savings.currency) };
    case 'non-positive':
      return {
        kind: 'non-positive',
        basis: basisLines(savings.basis, currency, lang, hasMessage),
      };
    case 'estimated': {
      const amount = isNumber(savings.amountCents) ? moneyWhole(savings.amountCents, currency) : '';
      if (amount === '') return { kind: 'unavailable' };
      return {
        kind: 'estimated',
        amount,
        basis: basisLines(savings.basis, currency, lang, hasMessage),
      };
    }
    default:
      return { kind: 'unavailable' };
  }
}

// ---------------------------------------------------------------------------------------------
// Summary-tab leverage line and the scale pieces (BR226)

/**
 * BR226.1: "사람 1.4h → 5.7h (0.2일) 분량 · ×4.1" - the human hours plain, the elapsed hours
 * with days aside (AC10.3.1), the multiplier with one decimal. Null when the server says the
 * leverage does not hold, or a value it gave cannot be shown (the fragment is left out).
 */
export function leverageText(
  leverage: LeverageFacts | undefined,
  t: Translate,
  lang: Lang,
): string | null {
  if (leverage?.available !== true) return null;
  const { humanHours, totalHours, multiplier } = leverage;
  if (!isNumber(humanHours) || !isNumber(totalHours) || !isNumber(multiplier)) return null;
  if (humanHours <= 0 || totalHours <= 0 || multiplier <= 0) return null;
  const total = hoursWithDays(totalHours, lang);
  if (total === '') return null;
  return t('u10.value.leverage.line', {
    human: `${oneDecimalText(humanHours, lang)}h`,
    total,
    multiplier: multiplierText(multiplier, lang),
  });
}

/** U40 (BR402.3 change line): the leverage cell of the intent detail's KPI row. */
export interface LeverageCell {
  /** The cell's number, "×4.1". */
  readonly multiplier: string;
  /** Its secondary line, "사람 1.4h → 5.7h (0.2일) 분량". */
  readonly hours: string;
}

/**
 * U40 (BR402.3, AC9.4.3): the same values and checks as leverageText, split into the cell's
 * number and its secondary line. Null when the leverage does not hold (the cell says "—").
 */
export function leverageCell(
  leverage: LeverageFacts | undefined,
  t: Translate,
  lang: Lang,
): LeverageCell | null {
  if (leverage?.available !== true) return null;
  const { humanHours, totalHours, multiplier } = leverage;
  if (!isNumber(humanHours) || !isNumber(totalHours) || !isNumber(multiplier)) return null;
  if (humanHours <= 0 || totalHours <= 0 || multiplier <= 0) return null;
  const total = hoursWithDays(totalHours, lang);
  if (total === '') return null;
  return {
    multiplier: multiplierText(multiplier, lang),
    hours: t('u10.value.leverage.hours', { human: `${oneDecimalText(humanHours, lang)}h`, total }),
  };
}

/** Which scale pieces a place shows: the organization row also names completed intents. */
export type ScaleScope = 'org' | 'intent';

const isCount = (value: unknown): value is number => isNumber(value) && value >= 0;
const isRatio = (ratio: Ratio | undefined): ratio is Ratio =>
  isCount(ratio?.met) && isCount(ratio?.total) && ratio.total > 0;

function ratioPiece(key: string, ratio: Ratio | undefined, t: Translate, lang: Lang) {
  if (!isRatio(ratio)) return [];
  return [t(key, { met: countText(ratio.met, lang), total: countText(ratio.total, lang) })];
}

function countPiece(key: string, value: number | undefined, t: Translate, lang: Lang) {
  return isCount(value) ? [t(key, { value: countText(value, lang) })] : [];
}

/**
 * BR226.1-BR226.2: the scale pieces, each one left out on its own when its value is absent
 * (FD review R-08 - units without FR / NFR keep the units piece). scale.testMetrics, when the
 * server has it (U29), adds "시험 N · 커버리지 p%" at the end - no new place.
 */
export function scalePieces(
  scale: ScaleFacts | undefined,
  scope: ScaleScope,
  t: Translate,
  lang: Lang,
): string[] {
  if (typeof scale !== 'object' || scale === null) return [];
  const tests = scale.testMetrics;
  return [
    ...(scope === 'org'
      ? countPiece('u10.value.scale.completedIntents', scale.completedIntents, t, lang)
      : []),
    ...countPiece('u10.value.scale.completedUnits', scale.completedUnits, t, lang),
    ...ratioPiece('u10.value.scale.topFr', scale.topFr, t, lang),
    ...ratioPiece('u10.value.scale.subFr', scale.subFr, t, lang),
    ...countPiece('u10.value.scale.nfrMet', scale.nfrMet, t, lang),
    ...(isCount(tests?.tests) && isNumber(tests?.coveragePct)
      ? [
          t('u10.value.scale.testMetrics', {
            tests: countText(tests.tests, lang),
            pct: oneDecimalText(tests.coveragePct, lang),
          }),
        ]
      : []),
  ];
}

/** The pieces joined as one line, or null when every piece is left out. */
export function joinPieces(pieces: readonly string[]): string | null {
  return pieces.length === 0 ? null : pieces.join(' · ');
}
