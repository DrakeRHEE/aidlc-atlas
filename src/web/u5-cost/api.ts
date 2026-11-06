// C6 requests of the U5 screens: /cost/summary (one request draws the whole cost screen,
// NFR1.47) and /cost/intents (the list cells, through the batch loader). U13 adds /cost/daily
// (C21) for the daily line of the lazy cost charts.
import type {
  CostDaily,
  CostLevel,
  CostMeta,
  CostPeriod,
  CostSummary,
  IntentCostItem,
} from '../../shared/contracts/index.ts';
import { apiGet } from '../api/client.ts';

export interface CostEnvelope<T> {
  readonly data: T;
  readonly meta: CostMeta;
}

export interface SummaryQuery {
  readonly level: CostLevel;
  readonly key?: string | undefined;
  readonly period?: CostPeriod;
  readonly page?: number;
}

export function summaryQueryString(query: SummaryQuery): string {
  const params = new URLSearchParams({ level: query.level });
  if (query.key) params.set('key', query.key);
  if (query.period?.from) params.set('from', query.period.from);
  if (query.period?.to) params.set('to', query.period.to);
  if (query.page && query.page > 1) params.set('page', String(query.page));
  return params.toString();
}

/** /cost/summary with a query string made by summaryQueryString. */
export const fetchCostSummaryQuery = (queryString: string) =>
  apiGet<CostSummary>(`/cost/summary?${queryString}`) as Promise<CostEnvelope<CostSummary>>;

export const fetchCostSummary = (query: SummaryQuery) =>
  fetchCostSummaryQuery(summaryQueryString(query));

/** U13 (C21): the daily line of a scope and period (the summary query without page). */
export const fetchCostDaily = (query: Omit<SummaryQuery, 'page'>, signal?: AbortSignal) =>
  apiGet<CostDaily>(
    `/cost/daily?${summaryQueryString(query)}`,
    signal ? { signal } : {},
  ) as Promise<CostEnvelope<CostDaily>>;

/** The query string of one /cost/intents request (its length is what the server bounds). */
export const intentKeysQuery = (keys: readonly string[]): string =>
  `keys=${encodeURIComponent(keys.join(','))}`;

export const fetchIntentCosts = (keys: readonly string[]) =>
  apiGet<IntentCostItem[]>(`/cost/intents?${intentKeysQuery(keys)}`) as Promise<
    CostEnvelope<IntentCostItem[]>
  >;
