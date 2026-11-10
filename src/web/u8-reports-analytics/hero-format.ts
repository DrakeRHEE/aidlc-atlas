// U12 hero display texts (BR89.3; frontend-components.md section 2; security-design.md 3):
// pure functions from the C19 answer to the VisualKit HeroMetricCard props and the weeks
// table. Answer enums become message keys through fixed tables only (an unknown value is
// "알 수 없음"); answer texts are never used as keys or attribute names.
// U25 (BR234.5; AC10.2.1, AC10.2.2): the cost card's big number drops the cents (visual-kit
// moneyWhole, "$2,976"); the weeks table keeps the cents ("$2976.16") as before.
import {
  HERO_METRIC_KINDS,
  HERO_WEEK_COUNT,
  type HeroEmptyReason,
  type HeroMetric,
  type HeroMetricKind,
  type HeroMetricsData,
  type HeroWeek,
} from '../../shared/contracts/index.ts';
import type { Translate } from '../app-shell/messages.ts';
import type { Lang } from '../app-shell/registry.ts';
import { moneyWhole, type HeroMetricCardProps } from '../app-shell/visual/index.ts';

const LABEL: Readonly<Record<HeroMetricKind, string>> = {
  'human-share': 'u8.hero.label.human-share',
  cost: 'u8.hero.label.cost',
  'trace-rate': 'u8.hero.label.trace-rate',
  'automation-rate': 'u8.hero.label.automation-rate',
};

const SECONDARY: Readonly<Record<HeroMetricKind, string>> = {
  'human-share': 'u8.hero.secondary.human-share',
  cost: 'u8.hero.secondary.cost',
  'trace-rate': 'u8.hero.secondary.trace-rate',
  'automation-rate': 'u8.hero.secondary.automation-rate',
};

const MEANING: Readonly<Record<HeroMetricKind, string>> = {
  'human-share': 'u8.hero.meaning.human-share',
  cost: 'u8.hero.meaning.cost',
  'trace-rate': 'u8.hero.meaning.trace-rate',
  'automation-rate': 'u8.hero.meaning.automation-rate',
};

const EMPTY: Readonly<Record<HeroEmptyReason, string>> = {
  'no-runs': 'u8.hero.empty.no-runs',
  'no-human-decisions': 'u8.hero.empty.no-human-decisions',
  'no-approvals': 'u8.hero.empty.no-approvals',
  'no-cost-ever': 'u8.hero.noCost',
};
const UNKNOWN_KEY = 'u8.hero.unknown';

/** A number with at most one decimal and the language's grouping ("2.5", "1,234"). */
export function decimalText(value: number, lang: Lang): string {
  const rounded = Math.round(value * 10) / 10;
  return new Intl.NumberFormat(lang === 'ko' ? 'ko-KR' : 'en-US', {
    maximumFractionDigits: 1,
  }).format(rounded === 0 ? 0 : rounded);
}

/** BR89.3: a 0-1 rate as a percent text, one decimal at most ("25%", "37.5%"). */
export const percentText = (rate: number, lang: Lang): string =>
  `${decimalText(rate * 100, lang)}%`;

/** BR89.3: the cost text as given, after a dollar sign ("$141.74"). */
export const usdText = (usd: string): string => `$${usd}`;

const finite = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

/** One point as the sparkline number: percent for rates, dollars for cost, null kept. */
function pointValue(kind: HeroMetricKind, point: number | string | null): number | null {
  if (point === null) return null;
  if (kind === 'cost') {
    const usd = typeof point === 'string' ? Number(point) : Number.NaN;
    return Number.isFinite(usd) ? usd : null;
  }
  const rate = finite(point);
  return rate === null ? null : rate * 100;
}

/** The value text of one week's point or the eight-week value (null = no value). */
function valueText(kind: HeroMetricKind, value: number | string | null, lang: Lang): string | null {
  if (value === null) return null;
  if (kind === 'cost') return typeof value === 'string' ? usdText(value) : null;
  const rate = finite(value);
  return rate === null ? null : percentText(rate, lang);
}

/**
 * BR234.5: the cost card's big number without cents ("12.34" -> "$12"); a text that is not a
 * cents amount keeps the earlier "$<text>" form.
 */
export function wholeUsdText(usd: string): string {
  const match = /^(-?)(\d+)\.(\d{2})$/.exec(usd);
  if (!match) return usdText(usd);
  const cents = Number(match[2]) * 100 + Number(match[3]);
  return moneyWhole(match[1] === '-' ? -cents : cents, 'USD');
}

/** The big number of a card: as valueText, but the cost without cents (BR234.5). */
function cardValueText(kind: HeroMetricKind, value: number | string | null, lang: Lang) {
  if (kind === 'cost' && typeof value === 'string') return wholeUsdText(value);
  return valueText(kind, value, lang);
}

/** The reason text of an empty metric; an unknown reason value is "알 수 없음". */
function reasonText(reason: unknown, t: Translate): string {
  const key =
    typeof reason === 'string' && Object.hasOwn(EMPTY, reason)
      ? EMPTY[reason as HeroEmptyReason]
      : UNKNOWN_KEY;
  return t(key);
}

function secondaryText(metric: HeroMetric, t: Translate, lang: Lang): string {
  if (metric.kind === 'cost') return t(SECONDARY.cost);
  const n = decimalText(finite(metric.numerator) ?? 0, lang);
  const d = decimalText(finite(metric.denominator) ?? 0, lang);
  return t(SECONDARY[metric.kind], { n, d });
}

/** BR89.3: the HeroMetricCard props of one metric of the answer. */
export function heroCardProps(
  metric: HeroMetric,
  weeks: readonly HeroWeek[],
  t: Translate,
  lang: Lang,
): HeroMetricCardProps {
  const kind = metric.kind;
  const value = cardValueText(kind, metric.value, lang);
  const noCost = kind === 'cost' && metric.value === null && metric.emptyReason === 'no-cost-ever';
  const empty = value === null;
  return {
    label: t(LABEL[kind]),
    value,
    secondary: empty ? reasonText(metric.emptyReason, t) : secondaryText(metric, t, lang),
    meaning: t(MEANING[kind]),
    points: metric.points.map((p) => pointValue(kind, p)),
    currentWeekPartial: weeks[weeks.length - 1]?.partial ?? false,
    ...(noCost ? { status: 'no-cost' as const } : {}),
  };
}

/** The known metrics of the answer in display order (an unknown kind is not drawn). */
export const knownMetrics = (data: HeroMetricsData): HeroMetric[] =>
  HERO_METRIC_KINDS.flatMap((kind) => data.metrics.filter((m) => m.kind === kind));

/**
 * frontend-components.md section 4: four metrics with eight points each and eight weeks;
 * anything else is an invalid answer (drawn as the error state).
 */
export function isHeroData(value: unknown): value is HeroMetricsData {
  const data = value as Partial<HeroMetricsData> | null;
  if (typeof data !== 'object' || data === null) return false;
  if (!Array.isArray(data.weeks) || data.weeks.length !== HERO_WEEK_COUNT) return false;
  if (!Array.isArray(data.metrics) || data.metrics.length !== HERO_METRIC_KINDS.length) {
    return false;
  }
  return data.metrics.every(
    (m) =>
      typeof m === 'object' &&
      m !== null &&
      typeof m.kind === 'string' &&
      Array.isArray(m.points) &&
      m.points.length === HERO_WEEK_COUNT,
  );
}

/** One row of the weeks table: the week's name and one text per known metric. */
export interface HeroTableRow {
  readonly weekStart: string;
  readonly week: string;
  readonly cells: Readonly<Partial<Record<HeroMetricKind, string>>>;
}

/** BR89.3: rows = the eight weeks, columns = the metrics; no record = "기록 없음". */
export function heroTableRows(data: HeroMetricsData, t: Translate, lang: Lang): HeroTableRow[] {
  const metrics = knownMetrics(data);
  const last = data.weeks.length - 1;
  return data.weeks.map((w, i) => {
    const cells: Partial<Record<HeroMetricKind, string>> = {};
    for (const m of metrics) {
      cells[m.kind] = valueText(m.kind, m.points[i] ?? null, lang) ?? t('u8.hero.table.noRecord');
    }
    return {
      weekStart: w.weekStart,
      week:
        i === last && w.partial
          ? t('u8.hero.table.current')
          : t('u8.hero.table.weekOf', { date: w.weekStart }),
      cells,
    };
  });
}

/** The label of a metric column (the card label). */
export const heroLabel = (kind: HeroMetricKind, t: Translate): string => t(LABEL[kind]);
