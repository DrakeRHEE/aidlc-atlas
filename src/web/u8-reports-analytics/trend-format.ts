// U13 report change texts (BR96.3, AC6.3.1-AC6.3.3; the lazy `report-charts` chunk). Pure: the
// line under each summary number - "▲ 2개 (+20%)", "▼ 1.5시간 (-10%)", "새로 생김", "변화 없음",
// "직전 자료 없음", "—", the cost with "(일부 금액 모름)" - its "전주 대비" / "직전 n일 대비"
// lead, and the eight-week sparkline's points and accessible name with week names. A sign is
// always written next to the arrow, so nothing relies on colour.
// U25 (BR233.2, BR233.5): the change line moved to trend-view.ts (the current value, a delta chip
// or the earlier words, the chip's period label); deltaText, deltaPrefix and amountText - the
// difference amounts and the "전주 대비" lead - are gone. The rest is unchanged.
import {
  TREND_METRICS,
  type DateRange,
  type TrendMetric,
  type TrendWeek,
} from '../../shared/contracts/index.ts';
import type { Translate } from '../app-shell/messages.ts';

const DAY_MS = 86_400_000;

/** The label of each number: the summary card words. */
export const TREND_LABEL_KEYS: Readonly<Record<TrendMetric, string>> = {
  completedIntents: 'u8.card.completed',
  inFlightIntents: 'u8.card.inFlight',
  elapsedHours: 'u8.card.elapsed',
  waitHours: 'u8.table.wait',
  costUsd: 'u8.card.cost',
  decisionCount: 'u8.card.decisions',
};

/** A known metric (an answer may grow new ones; the screen draws only these). */
export const isTrendMetric = (metric: string): metric is TrendMetric =>
  (TREND_METRICS as readonly string[]).includes(metric);

const dayMs = (date: string): number => Date.parse(`${date}T00:00:00Z`);

/** Days of a range, both ends included. */
export const daysOf = (range: DateRange): number =>
  Math.round((dayMs(range.to) - dayMs(range.from)) / DAY_MS) + 1;

/** Monday to Sunday, seven days. */
export const isWholeWeek = (range: DateRange): boolean =>
  new Date(dayMs(range.from)).getUTCDay() === 1 && daysOf(range) === 7;

/** '12.34' -> 1234; numbers as they are; null stays null. */
export function numberOf(metric: TrendMetric, value: number | string | null): number | null {
  if (value === null) return null;
  if (metric !== 'costUsd') return typeof value === 'number' ? value : Number(value);
  const [whole = '0', fraction = ''] = String(value).split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2));
}

/** The two answer facts the change view reads (trend-view.ts). */
export interface DeltaFacts {
  readonly previousHasData: boolean;
  readonly costHasUnpriced: boolean;
}

/** The eight points of one number (the cost as dollars); null where a week has no value. */
export function sparkPoints(weekly: readonly TrendWeek[], metric: TrendMetric): (number | null)[] {
  return weekly.map((w) => {
    const n = numberOf(metric, w.metrics[metric] ?? null);
    return n === null ? null : metric === 'costUsd' ? n / 100 : n;
  });
}

/** "10월 26일 주" with "(이번 주, 진행 중)" / "(기간 끝에서 잘린 주)" when it is partial. */
export function weekName(t: Translate, week: TrendWeek, thisWeekStart: string): string {
  const day = new Date(dayMs(week.weekStart));
  const name = t('u8.trend.week', { month: day.getUTCMonth() + 1, day: day.getUTCDate() });
  if (!week.partial) return name;
  const why = week.weekStart === thisWeekStart ? t('u8.trend.thisWeek') : t('u8.trend.cutWeek');
  return `${name} (${why})`;
}

const VALUE_FORMAT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

/** BR96.3: the sparkline's accessible name - the label, then every week's name and value. */
export function sparkLabel(
  t: Translate,
  metric: TrendMetric,
  weekly: readonly TrendWeek[],
  thisWeekStart: string,
): string {
  const points = sparkPoints(weekly, metric);
  const values = weekly
    .map((w, i) => {
      const p = points[i] ?? null;
      const value =
        p === null
          ? t('u8.trend.noRecord')
          : metric === 'costUsd'
            ? `$${p.toFixed(2)}`
            : VALUE_FORMAT.format(p);
      return `${weekName(t, w, thisWeekStart)} ${value}`;
    })
    .join(', ');
  return t('u8.trend.spark', { label: t(TREND_LABEL_KEYS[metric]), values });
}
