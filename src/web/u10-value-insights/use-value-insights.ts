// U24 request hook of the value screens (BR227.1; NFR1.242; performance-design.md "요청·캐시").
// Not the shared useRequest: its failures go to the shell's error notices, while a value part
// shows its own failure inside itself (FD review R-05), and the four organization parts (lead,
// assurance, savings, scale row) must share ONE request per visit.
//   - A module-level cache keyed by scope and the shell's dataVersion ('org'#v | intent:<key>#v):
//     a source switch, a re-read or a snapshot change raises dataVersion, the same signal the
//     dashboard's own request follows, so the value parts never disagree with the hero.
//   - The one explicit invalidation is invalidateValueInsights() after a baseline PUT
//     succeeds. It empties the cache and raises the generation: an answer of a request that
//     left before it is never written back (no stale GET after the PUT).
//   - An entry lives while a part uses it: when the last subscriber leaves, it is removed on
//     the NEXT tick (StrictMode's double mount keeps it), and a request still running stays
//     until it settles. A failure is never kept, so the next visit asks again.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type {
  BaselineData,
  BaselineRequest,
  ValueInsightsData,
} from '../../shared/contracts/index.ts';
import { ApiClientError, apiGet, apiSend } from '../api/client.ts';
import { useShell } from '../app-shell/shell-context.tsx';

export type InsightsState =
  | { readonly status: 'loading' }
  | { readonly status: 'loaded'; readonly data: ValueInsightsData }
  /**
   * notFound: the intent key is unknown (404) - the summary-tab line is left out.
   * retry: ask again (review R-05). A failure is never cached, so this is a fresh request, and
   * it gives the request-failure path the same way back as the chunk-failure boundary.
   */
  | { readonly status: 'error'; readonly notFound: boolean; readonly retry: () => void };

const LOADING: InsightsState = { status: 'loading' };

interface Entry {
  readonly promise: Promise<ValueInsightsData>;
  data: ValueInsightsData | null;
  settled: boolean;
  subscribers: number;
}

const cache = new Map<string, Entry>();
let generation = 0;
const listeners = new Set<() => void>();

/** C40: the organization scope without a query, an intent with ?intentKey=. */
export function fetchValueInsights(intentKey: string | null): Promise<ValueInsightsData> {
  const query = intentKey === null ? '' : `?intentKey=${encodeURIComponent(intentKey)}`;
  return apiGet<ValueInsightsData>(`/value/insights${query}`).then((res) => res.data);
}

/** C41 GET and PUT /value/baseline. */
export const fetchBaseline = (): Promise<BaselineData> =>
  apiGet<BaselineData>('/value/baseline').then((res) => res.data);

export async function saveBaseline(request: BaselineRequest): Promise<BaselineData> {
  const res = await apiSend<BaselineData>('PUT', '/value/baseline', request);
  if (res === null) throw new ApiClientError('INTERNAL', null, null);
  return res.data;
}

export const insightsCacheKey = (intentKey: string | null, dataVersion: number): string =>
  `${intentKey === null ? 'org' : `intent:${intentKey}`}#${dataVersion}`;

/** The entry of a key, starting its request when there is none yet. */
function acquire(key: string, intentKey: string | null): Entry {
  const found = cache.get(key);
  if (found) return found;
  const startedIn = generation;
  const entry: Entry = {
    promise: fetchValueInsights(intentKey).then(
      (data) => {
        entry.settled = true;
        // An answer that left before an invalidation is not written back.
        if (startedIn === generation && cache.get(key) === entry) entry.data = data;
        if (entry.subscribers === 0) dropLater(key, entry);
        return data;
      },
      (err: unknown) => {
        entry.settled = true;
        // A failure is never kept: the next visit asks again.
        if (cache.get(key) === entry) cache.delete(key);
        throw err;
      },
    ),
    data: null,
    settled: false,
    subscribers: 0,
  };
  cache.set(key, entry);
  return entry;
}

/** Removes an unused, settled entry on the next tick (a running request stays until done). */
function dropLater(key: string, entry: Entry): void {
  setTimeout(() => {
    if (entry.subscribers === 0 && entry.settled && cache.get(key) === entry) cache.delete(key);
  }, 0);
}

/**
 * The one explicit invalidation (NFR1.242): after a baseline PUT succeeds, every value part
 * asks again - mounted parts at once, later visits on mount.
 */
export function invalidateValueInsights(): void {
  generation += 1;
  cache.clear();
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const currentGeneration = (): number => generation;

const errorState = (err: unknown, retry: () => void): InsightsState => ({
  status: 'error',
  notFound: err instanceof ApiClientError && err.code === 'NOT_FOUND',
  retry,
});

/**
 * C40 for the organization (intentKey null) or one intent. Every part of one screen asking for
 * the same scope shares one request; a cached answer is there at the first render.
 */
export function useValueInsights(intentKey: string | null): InsightsState {
  const { dataVersion } = useShell();
  const gen = useSyncExternalStore(subscribe, currentGeneration, currentGeneration);
  // Each retry is one more attempt of this part only: the key changes, the effect runs again
  // and - the failure never being cached - a fresh request leaves (review R-05).
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const key = insightsCacheKey(intentKey, dataVersion);
  const fullKey = `${key}@${gen}#${attempt}`;
  const [state, setState] = useState<{ key: string; value: InsightsState }>(() => {
    const data = cache.get(key)?.data ?? null;
    return { key: fullKey, value: data ? { status: 'loaded', data } : LOADING };
  });
  useEffect(() => {
    let active = true;
    const entry = acquire(key, intentKey);
    entry.subscribers += 1;
    entry.promise.then(
      (data) => {
        if (active) setState({ key: fullKey, value: { status: 'loaded', data } });
      },
      (err: unknown) => {
        if (active) setState({ key: fullKey, value: errorState(err, retry) });
      },
    );
    return () => {
      active = false;
      entry.subscribers -= 1;
      if (entry.subscribers === 0) dropLater(key, entry);
    };
  }, [key, fullKey, intentKey, retry]);
  if (state.key === fullKey) return state.value;
  // A new key: a cached answer shows at once, otherwise the part waits (no stale numbers).
  const data = cache.get(key)?.data ?? null;
  return data ? { status: 'loaded', data } : LOADING;
}

/** Tests only: forget every entry without notifying (each test starts empty). */
export function resetValueInsightsCache(): void {
  cache.clear();
  generation = 0;
}

/** Tests only: how many entries the cache holds now. */
export const valueInsightsCacheSize = (): number => cache.size;
