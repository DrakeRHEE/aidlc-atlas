// U25 hero chip and leverage texts (BR234.1-BR234.3, BR234.6; frontend-components.md section
// 2.2; logical-components.md HeroChips). Pure, in the first-screen bundle: whether a card shows
// a chip (and with which checked Delta), the human-share card's leverage line - a visible short
// form and the same numbers as a sentence for screen readers - and which period-line key the
// hero uses. The chip itself is drawn by the lazy HeroDeltaChip; nothing here imports it.
// An answer value that is not one of the known shapes gives no chip or the earlier text, never
// an error (NFR6.251): unknown enums are dropped, never used as keys.
import {
  DELTA_STATES,
  type Delta,
  type DeltaState,
  type HeroMetric,
} from '../../shared/contracts/index.ts';
import type { Translate } from '../app-shell/messages.ts';
import type { Lang } from '../app-shell/registry.ts';
import { decimalText } from './hero-format.ts';

/** BR234.2: from this many hours on, the short form drops the elapsed hours. */
export const LEVERAGE_SHORT_FROM = 10_000;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/**
 * BR234.1: the Delta of a card's chip, checked and cleaned - only for a metric with a value and
 * a delta whose state is one of the four. pct is kept when it is a finite number, goodDirection
 * when it is 'up' or 'down', unit only when it is 'pp' (else the chip reads a relative
 * percent); anything else is dropped. The hero chip has no note. null = no chip.
 */
export function heroChipDelta(metric: HeroMetric): Delta | null {
  if (metric.value === null) return null;
  const raw: unknown = (metric as { delta?: unknown }).delta;
  if (!isObject(raw)) return null;
  const state = raw.state;
  if (typeof state !== 'string' || !(DELTA_STATES as readonly string[]).includes(state)) {
    return null;
  }
  return {
    state: state as DeltaState,
    ...(finite(raw.pct) ? { pct: raw.pct } : {}),
    ...(raw.goodDirection === 'up' || raw.goodDirection === 'down'
      ? { goodDirection: raw.goodDirection }
      : {}),
    ...(raw.unit === 'pp' ? { unit: 'pp' as const } : {}),
  };
}

/** The two parts of the human-share leverage line. */
export interface LeverageTexts {
  /** "사람 669h → 2,327.4h · ×3.5" - drawn aria-hidden. */
  readonly visible: string;
  /** "사람 669시간으로 2,327.4시간 분량 진행, 3.5배" - for screen readers. */
  readonly spoken: string;
}

/**
 * BR234.2, BR234.3: the human-share card's leverage line from the same answer's numerator N
 * (human-turn hours) and denominator M (elapsed hours): M ÷ N with one decimal. The short form
 * is used when N or M reaches 10,000. null (the card keeps its earlier line) for any other
 * metric, a missing value, or hours that are not positive finite numbers.
 */
export function leverageTexts(metric: HeroMetric, t: Translate, lang: Lang): LeverageTexts | null {
  if (metric.kind !== 'human-share' || metric.value === null) return null;
  const { numerator: n, denominator: d } = metric;
  if (!finite(n) || !finite(d) || n <= 0 || d <= 0) return null;
  const values = { n: decimalText(n, lang), d: decimalText(d, lang), m: decimalText(d / n, lang) };
  const short = n >= LEVERAGE_SHORT_FROM || d >= LEVERAGE_SHORT_FROM;
  return {
    visible: t(short ? 'u8.hero.leverage.short' : 'u8.hero.leverage.long', values),
    spoken: t('u8.hero.leverage.sr', values),
  };
}

/** BR234.6: the period line names the comparison only when at least one chip is shown. */
export function heroPeriodKey(chips: readonly (Delta | null)[]): string {
  return chips.some((chip) => chip !== null) ? 'u8.hero.periodWithDelta' : 'u8.hero.period';
}
