// U4 screen addresses (functional-spec.md section 5): the intent detail with its selection in
// the query (?stage=&unit=, ?event=, ?output=) and the decision search with its conditions.
// U11 (C27, BR84.1): the intent detail also takes ?tab= and ?focus=; this is the one place the
// address is built (URLSearchParams encodes every value).
import type { DetailFocus, DetailTab } from './detail-query.ts';

const enc = encodeURIComponent;

export const INTENT_DETAIL_ROUTE = '/intents/:intentKey';
export const DECISIONS_PATH = '/decisions';

export interface DetailParams {
  readonly tab?: DetailTab | null;
  readonly stage?: string | null;
  readonly unit?: string | null;
  readonly event?: string | null;
  readonly output?: string | null;
  readonly focus?: DetailFocus | null;
}

const DETAIL_PARAM_ORDER = ['tab', 'stage', 'unit', 'event', 'output', 'focus'] as const;

export function intentDetailHref(intentKey: string, params: DetailParams = {}): string {
  const query = new URLSearchParams();
  for (const name of DETAIL_PARAM_ORDER) {
    const value = params[name];
    if (value) query.set(name, value);
  }
  const text = query.toString();
  return `/intents/${enc(intentKey)}${text ? `?${text}` : ''}`;
}

export function decisionsHref(filters: Readonly<Record<string, string>> = {}): string {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== ''),
  ).toString();
  return query ? `${DECISIONS_PATH}?${query}` : DECISIONS_PATH;
}
