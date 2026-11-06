// U9 requests (C15, C16, C17) through the shared api client (same origin /api/v1, 10 s limit,
// no automatic retry), and the C15 load both the trace tab and the summary line use: again on
// every dataVersion (a new snapshot) and on [다시 시도]; the last answer stays while the next
// one is on its way.
import { useCallback, useEffect, useState } from 'react';
import type {
  Envelope,
  TraceListRow,
  TraceNodesData,
  TraceView,
} from '../../shared/contracts/index.ts';
import { apiGet } from '../api/client.ts';
import { useShell } from '../app-shell/shell-context.tsx';

const enc = encodeURIComponent;

export const fetchTrace = (intentKey: string, signal?: AbortSignal): Promise<Envelope<TraceView>> =>
  apiGet<TraceView>(`/intents/${enc(intentKey)}/trace`, signal ? { signal } : {});

export const fetchTraceNodes = (
  intentKey: string,
  path: string,
  offset: number,
  signal?: AbortSignal,
): Promise<Envelope<TraceNodesData>> =>
  apiGet<TraceNodesData>(
    `/intents/${enc(intentKey)}/trace/nodes?${new URLSearchParams({ path, offset: String(offset) }).toString()}`,
    signal ? { signal } : {},
  );

export const fetchTraceList = (signal?: AbortSignal): Promise<Envelope<TraceListRow[]>> =>
  apiGet<TraceListRow[]>('/trace/intents', signal ? { signal } : {});

/** The trace tab's address of an intent (C27 ?tab=trace). */
export const traceTabHref = (intentKey: string): string => `/intents/${enc(intentKey)}?tab=trace`;

export type Load<T> =
  | { readonly phase: 'loading'; retry(): void }
  | { readonly phase: 'error'; retry(): void }
  | { readonly phase: 'ready'; readonly value: T; readonly snapshotId: string; retry(): void };

/** One answer per dataVersion and retry; the previous value stays until the next one comes. */
export function useLoad<T>(id: string, load: () => Promise<Envelope<T>>): Load<T> {
  const { dataVersion } = useShell();
  const [tick, setTick] = useState(0);
  const key = `${id}#${dataVersion}#${tick}`;
  const [state, setState] = useState<{
    key: string;
    id: string;
    answer: Envelope<T> | null;
    failed: boolean;
  } | null>(null);
  useEffect(() => {
    let active = true;
    load().then(
      (answer) => {
        if (active) setState({ key, id, answer, failed: false });
      },
      () => {
        if (active) setState({ key, id, answer: null, failed: true });
      },
    );
    return () => {
      active = false;
    };
    // `load` belongs to `id`; the key changes whenever a new answer is wanted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const retry = useCallback(() => setTick((n) => n + 1), []);
  if (state === null || state.id !== id) return { phase: 'loading', retry };
  if (state.key === key && state.failed) return { phase: 'error', retry };
  if (state.answer) {
    return {
      phase: 'ready',
      value: state.answer.data,
      snapshotId: state.answer.meta.snapshotId,
      retry,
    };
  }
  return { phase: state.key === key ? 'error' : 'loading', retry };
}
