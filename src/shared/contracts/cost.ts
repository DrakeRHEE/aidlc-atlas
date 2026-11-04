// C6 cost shapes (contract-summary.md C6) with the U5 functional-design additions
// ("U5 기능 설계에서 바꾸거나 더함"): includedIntentCount, excludedByReason,
// inProgressIntentCount, hasUnpriced, hasCostEver, agentRoundingDiffUsd, ranking, rows[].kind /
// excludedIntentCount / inProgress / hasUnpriced, nullable Share.usd / percent with
// partlyUnpriced, GET /cost/intents, and meta.page / timeZone / brokenCostFields /
// nonMonotonicCostStages. Amounts are USD strings with two decimals ("4.76", "-0.01"); the
// server adds them as integer cents (FR8.5). Shared by the server and the web UI.
import type { Meta } from './common.ts';

export const COST_LEVELS = ['org', 'project', 'space', 'intent'] as const;
export type CostLevel = (typeof COST_LEVELS)[number];

export type CostRowKind = CostLevel | 'stage';

/** Why an intent has no cost information (BR37.2, Q1 C). */
export const NO_INFO_REASONS = [
  'unknown-harness',
  'other-harness',
  'no-completed-stage',
  'no-cost-record',
] as const;
export type NoInfoReason = (typeof NO_INFO_REASONS)[number];

export type ExcludedByReason = Readonly<Record<NoInfoReason, number>>;

/** Name of the share holding a stage amount that has no usable By Model / By Agent split. */
export const UNSPLIT_SHARE_NAME = '(구분 없음)';

/** Ranking page size (BR40.2). */
export const COST_PAGE_SIZE = 20;
/** GET /cost/intents limits (BR40.3): keys per request and characters of the query. */
export const MAX_COST_KEYS = 50;
export const MAX_COST_QUERY_LENGTH = 8_000;

export interface ShareRow {
  readonly name: string;
  /** null = no price known for this name in any stage (models only). */
  readonly usd: string | null;
  /** One decimal; null for an unpriced row. */
  readonly percent: number | null;
  readonly partlyUnpriced: boolean;
}

export interface CostRow {
  readonly key: string;
  readonly label: string;
  readonly kind: CostRowKind;
  /** null only when every intent of the row has no cost information ('정보 없음'). */
  readonly usd: string | null;
  readonly excludedIntentCount: number;
  /** For kind = intent. */
  readonly inProgress?: boolean;
  readonly hasUnpriced: boolean;
}

export interface RankRow {
  readonly rank: number;
  readonly intentKey: string;
  readonly label: string;
  /** Project · team names. */
  readonly context: string;
  readonly usd: string;
  readonly inProgress: boolean;
  readonly hasUnpriced: boolean;
}

export interface CostPeriod {
  /** YYYY-MM-DD in the server's time zone, inclusive; null = open. */
  readonly from: string | null;
  readonly to: string | null;
}

export interface CostSummary {
  readonly level: CostLevel;
  readonly key: string | null;
  readonly period: CostPeriod;
  readonly totalUsd: string;
  readonly isEstimate: true;
  readonly includedIntentCount: number;
  readonly excludedIntentCount: number;
  readonly excludedByReason: ExcludedByReason;
  readonly inProgressIntentCount: number;
  readonly hasUnpriced: boolean;
  readonly hasCostEver: boolean;
  readonly byModel: readonly ShareRow[];
  readonly byAgent: readonly ShareRow[];
  /** totalUsd minus the priced model shares (BR39.2). */
  readonly roundingDiffUsd: string;
  /** totalUsd minus the agent shares (BR39.2). */
  readonly agentRoundingDiffUsd: string;
  readonly rows: readonly CostRow[];
  readonly ranking: readonly RankRow[];
}

export type IntentCostStatus = 'has-cost' | 'no-info';

/** One item of GET /cost/intents (all periods, BR40.3). */
export interface IntentCostItem {
  readonly intentKey: string;
  readonly status: IntentCostStatus;
  readonly noInfoReason: NoInfoReason | null;
  /** null when status = no-info. */
  readonly usd: string | null;
  readonly inProgress: boolean;
  readonly hasUnpriced: boolean;
}

/** meta fields of the /cost answers in addition to C1 Meta. */
export interface CostMetaExtra {
  /** IANA time zone the server used to turn completion times into dates (NFR8.5). */
  readonly timeZone: string;
  /** Cost fields that could not be read, in the answer's scope (NFR6.46). */
  readonly brokenCostFields: number;
  /** (clone, stage) totals that went down, in the answer's scope (BR36.2). */
  readonly nonMonotonicCostStages: number;
}

export type CostMeta = Meta & CostMetaExtra;

/** NFR9.8: fields every item of a C6 answer carries. */
export const COST_REQUIRED_FIELDS = {
  CostSummary: [
    'level',
    'key',
    'period',
    'totalUsd',
    'isEstimate',
    'includedIntentCount',
    'excludedIntentCount',
    'excludedByReason',
    'inProgressIntentCount',
    'hasUnpriced',
    'hasCostEver',
    'byModel',
    'byAgent',
    'roundingDiffUsd',
    'agentRoundingDiffUsd',
    'rows',
    'ranking',
  ],
  CostRow: ['key', 'label', 'kind', 'usd', 'excludedIntentCount', 'hasUnpriced'],
  RankRow: ['rank', 'intentKey', 'label', 'context', 'usd', 'inProgress', 'hasUnpriced'],
  ShareRow: ['name', 'usd', 'percent', 'partlyUnpriced'],
  IntentCostItem: ['intentKey', 'status', 'noInfoReason', 'usd', 'inProgress', 'hasUnpriced'],
  CostMetaExtra: ['timeZone', 'brokenCostFields', 'nonMonotonicCostStages'],
} as const satisfies {
  CostSummary: readonly (keyof CostSummary)[];
  CostRow: readonly (keyof CostRow)[];
  RankRow: readonly (keyof RankRow)[];
  ShareRow: readonly (keyof ShareRow)[];
  IntentCostItem: readonly (keyof IntentCostItem)[];
  CostMetaExtra: readonly (keyof CostMetaExtra)[];
};

// Period presets (BR38.1, W24 step 2). Pure: the caller passes the time zone and the current
// instant, so the server tests and the screen compute the same dates without a clock.

export const COST_PRESETS = ['all', 'thisMonth', 'lastMonth', 'thisYear'] as const;
export type CostPreset = (typeof COST_PRESETS)[number];

/** A YYYY-MM-DD formatter for one time zone (en-CA writes dates that way). */
export function costDateFormatter(timeZone: string): (epochMs: number) => string {
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return (epochMs) => format.format(epochMs);
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** Last day of a month (month 1-12) in the proleptic Gregorian calendar. */
function lastDayOf(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** The from/to dates of a preset at `nowMs` in `timeZone`; 'all' has none. */
export function presetRange(preset: CostPreset, timeZone: string, nowMs: number): CostPeriod {
  if (preset === 'all') return { from: null, to: null };
  const today = costDateFormatter(timeZone)(nowMs);
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  if (preset === 'thisMonth') return { from: `${today.slice(0, 7)}-01`, to: today };
  if (preset === 'thisYear') return { from: `${year}-01-01`, to: today };
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const head = `${prevYear}-${pad2(prevMonth)}`;
  return { from: `${head}-01`, to: `${head}-${pad2(lastDayOf(prevYear, prevMonth))}` };
}
