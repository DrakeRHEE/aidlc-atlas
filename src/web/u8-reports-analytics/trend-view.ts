// U25 report change view (BR233.1-BR233.4; C43 periodDeltaToDelta; frontend-components.md
// section 2.3; logical-components.md TrendView). Pure, in the lazy `report-charts` chunk: the
// current value text of each of the six report numbers (the summary card's own formats), the
// decision table that picks a delta chip or the earlier words, the chip's period label
// ("전주" / "직전 n일") and whether the cost card's unpriced note goes with it. The chip gets the
// server's values as a C43 Delta (pct = change x 100, a relative percent; no unit). An unknown
// goodDirection is dropped (neutral colour); nothing here throws (NFR6.251).
import type { DateRange, Delta, PeriodDelta } from '../../shared/contracts/index.ts';
import type { Translate } from '../app-shell/messages.ts';
import { costText, hoursText } from './format.ts';
import { daysOf, isWholeWeek, numberOf, type DeltaFacts } from './trend-format.ts';

/** The earlier words a card keeps when no chip can be drawn. */
export type ChangeWordsKey = 'u8.trend.none' | 'u8.trend.noData';

/** BR233.2: a chip with its Delta, or the earlier words. */
export type ChangeView =
  | { readonly kind: 'chip'; readonly delta: Delta }
  | { readonly kind: 'words'; readonly key: ChangeWordsKey };

const words = (key: ChangeWordsKey): ChangeView => ({ kind: 'words', key });

/** A side of the delta as a number (cost in cents); null when missing or not a number. */
function valueOf(delta: PeriodDelta, side: 'current' | 'previous'): number | null {
  const value = numberOf(delta.metric, delta[side]);
  return value !== null && Number.isFinite(value) ? value : null;
}

/** goodDirection moves over only as 'up' or 'down' (C47 fallback: neutral). */
function chip(delta: PeriodDelta, state: Delta['state'], pct?: number): ChangeView {
  const good = (delta as { goodDirection?: unknown }).goodDirection;
  return {
    kind: 'chip',
    delta: {
      state,
      ...(pct !== undefined ? { pct } : {}),
      ...(good === 'up' || good === 'down' ? { goodDirection: good } : {}),
    },
  };
}

/**
 * BR233.2 decision table (C43 adapter, row 5 before the "change null -> new" rule):
 *   1. no delta (failed / waiting) or current null -> words "—"
 *   2. previousHasData false                       -> words "직전 자료 없음"
 *   3. previous null                               -> words "—"
 *   4. isNew                                       -> chip new
 *   5. current = previous (0 -> 0 too; cost in cents) -> chip none
 *   6. change > 0 / < 0 -> chip up / down, pct = change x 100; change = 0 -> chip none
 *   7. anything else (change null, not new)        -> chip new
 */
export function periodDeltaToDelta(delta: PeriodDelta | null, facts: DeltaFacts): ChangeView {
  if (delta === null) return words('u8.trend.none');
  const current = valueOf(delta, 'current');
  if (current === null) return words('u8.trend.none');
  if (!facts.previousHasData) return words('u8.trend.noData');
  const previous = valueOf(delta, 'previous');
  if (previous === null) return words('u8.trend.none');
  if (delta.isNew) return chip(delta, 'new');
  if (current === previous) return chip(delta, 'none');
  const change = delta.change;
  if (typeof change !== 'number' || !Number.isFinite(change)) return chip(delta, 'new');
  if (change === 0) return chip(delta, 'none');
  return chip(delta, change > 0 ? 'up' : 'down', change * 100);
}

/** BR233.3: "전주" for a Monday-Sunday week after another one, else "직전 {n}일". */
export function trendPeriodLabel(
  t: Translate,
  period: DateRange,
  previousPeriod: DateRange | null,
): string {
  if (previousPeriod !== null && isWholeWeek(period) && isWholeWeek(previousPeriod)) {
    return t('u8.trend.period.week');
  }
  return t('u8.trend.period.days', { n: daysOf(period) });
}

/**
 * BR233.1: the current value in the summary card's format - counts as integers, hours with
 * one decimal, the cost with its cents and "(추정)"; "—" when there is none (or no delta yet).
 */
export function currentValueText(t: Translate, delta: PeriodDelta | null): string {
  const value = delta === null ? null : valueOf(delta, 'current');
  if (delta === null || value === null) return t('u8.trend.none');
  switch (delta.metric) {
    case 'elapsedHours':
    case 'waitHours':
      return hoursText(t, value);
    case 'costUsd':
      return costText(t, String(delta.current));
    default:
      return String(value);
  }
}

/** BR233.4: the cost card's unpriced note rides with a chip or "직전 자료 없음", never "—". */
export function showsUnpricedNote(
  delta: PeriodDelta | null,
  view: ChangeView,
  facts: DeltaFacts,
): boolean {
  if (delta?.metric !== 'costUsd' || !facts.costHasUnpriced) return false;
  return view.kind === 'chip' || view.key === 'u8.trend.noData';
}
