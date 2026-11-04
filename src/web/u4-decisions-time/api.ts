// C5 requests of the U4 screens (with the U4 additions: outputs, outputs/content, totals).
import type {
  DecisionEvent,
  DecisionHit,
  Envelope,
  EventsMetaExtra,
  IntentDetail,
  IntentOutputs,
  IntentTotals,
  Meta,
  OutputContent,
  StageRun,
  StagesMetaExtra,
  Totals,
} from '../../shared/contracts/index.ts';
import { apiGet } from '../api/client.ts';

const enc = encodeURIComponent;

export interface StagesEnvelope {
  readonly data: readonly StageRun[];
  readonly meta: Meta & StagesMetaExtra;
}
export interface EventsEnvelope {
  readonly data: readonly DecisionEvent[];
  readonly meta: Meta & EventsMetaExtra;
}

export const fetchIntentDetail = (intentKey: string) =>
  apiGet<IntentDetail>(`/intents/${enc(intentKey)}`);
// The stages and events answers carry extra meta fields (StagesMetaExtra, EventsMetaExtra).
export const fetchStages = (intentKey: string) =>
  apiGet<StageRun[]>(`/intents/${enc(intentKey)}/stages`) as unknown as Promise<StagesEnvelope>;
export const fetchEvents = (intentKey: string) =>
  apiGet<DecisionEvent[]>(
    `/intents/${enc(intentKey)}/events`,
  ) as unknown as Promise<EventsEnvelope>;
export const fetchOutputs = (intentKey: string) =>
  apiGet<IntentOutputs>(`/intents/${enc(intentKey)}/outputs`);
export const fetchOutputContent = (intentKey: string, path: string) =>
  apiGet<OutputContent>(`/intents/${enc(intentKey)}/outputs/content?path=${enc(path)}`);

export const fetchSearch = (query: string): Promise<Envelope<DecisionHit[]>> =>
  apiGet<DecisionHit[]>(`/decisions/search?${query}`);
export const fetchRecent = (limit = 5) => apiGet<DecisionHit[]>(`/decisions/recent?limit=${limit}`);

export type TotalsScope = Readonly<
  Partial<Record<'orgKey' | 'projectKey' | 'spaceKey' | 'intentKey', string>>
>;

function scopeQuery(scope: TotalsScope): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(scope)) if (value) params.set(name, value);
  return params.toString();
}

export const fetchTotals = (scope: TotalsScope = {}) => {
  const query = scopeQuery(scope);
  return apiGet<Totals>(`/decisions/totals${query ? `?${query}` : ''}`);
};
export const fetchIntentTotals = (spaceKey: string) =>
  apiGet<IntentTotals[]>(`/decisions/totals?spaceKey=${enc(spaceKey)}&perIntent=true`);
