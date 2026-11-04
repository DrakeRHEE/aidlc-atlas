// U5 screen addresses (functional-spec.md W24): the cost screen keeps its period and scope in
// the query (URLSearchParams encodes '&', '#', '?' and spaces), and intent rows open the U4
// intent detail at /intents/:intentKey (the address only; no U4 code is imported). Keys go
// into one path segment through encodeURIComponent (NFR2.30).
import type { CostLevel } from '../../shared/contracts/index.ts';
import type { PeriodChoice } from './format.ts';

export const COST_PATH = '/cost';

export interface CostLocation {
  readonly period?: PeriodChoice;
  readonly from?: string;
  readonly to?: string;
  readonly orgKey?: string;
  readonly projectKey?: string;
  readonly spaceKey?: string;
  readonly page?: number;
}

const QUERY_ORDER = ['period', 'from', 'to', 'orgKey', 'projectKey', 'spaceKey', 'page'] as const;

/** '/cost?period=custom&from=…&orgKey=…'; empty values and the defaults are left out. */
export function costPath(location: CostLocation = {}): string {
  const params = new URLSearchParams();
  for (const name of QUERY_ORDER) {
    const value = location[name];
    if (value === undefined || value === '' || value === 'all') continue;
    if (name === 'page' && value === 1) continue;
    if ((name === 'from' || name === 'to') && location.period !== 'custom') continue;
    params.set(name, String(value));
  }
  const query = params.toString();
  return query ? `${COST_PATH}?${query}` : COST_PATH;
}

const CHOICES: readonly PeriodChoice[] = ['all', 'thisMonth', 'lastMonth', 'thisYear', 'custom'];

/** The cost screen's state from its address (unknown values fall back to the defaults). */
export function readCostLocation(
  params: URLSearchParams,
): Required<Pick<CostLocation, 'period' | 'page'>> & CostLocation {
  const period = params.get('period') as PeriodChoice | null;
  const page = Number(params.get('page'));
  const text = (name: string): string | undefined => params.get(name) || undefined;
  const choice = period !== null && CHOICES.includes(period) ? period : 'all';
  return {
    period: choice,
    page: Number.isInteger(page) && page > 1 ? page : 1,
    ...(choice === 'custom' && text('from') ? { from: text('from') } : {}),
    ...(choice === 'custom' && text('to') ? { to: text('to') } : {}),
    ...(text('orgKey') ? { orgKey: text('orgKey') } : {}),
    ...(text('projectKey') ? { projectKey: text('projectKey') } : {}),
    ...(text('spaceKey') ? { spaceKey: text('spaceKey') } : {}),
  };
}

/** W24 step 3: the deepest chosen scope is the summary's level and key. */
export function scopeOf(location: CostLocation): { level: CostLevel; key?: string } {
  if (location.spaceKey) return { level: 'space', key: location.spaceKey };
  if (location.projectKey) return { level: 'project', key: location.projectKey };
  if (location.orgKey) return { level: 'org', key: location.orgKey };
  return { level: 'org' };
}

/** The U4 intent detail of an intent (BR41.4). */
export const intentHref = (intentKey: string): string =>
  `/intents/${encodeURIComponent(intentKey)}`;
