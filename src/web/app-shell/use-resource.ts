// U30 (C58, BR302.1-BR302.4, NFR2.301, NFR5.302): the one screen data request hook. It replaces
// the U4 and U6 slot hooks and the U5 / U8 chart request twins with the same behaviour:
//   - the request key is `key#dataVersion#reloadTick`: a new key, a new snapshot (the shell's
//     dataVersion) or reload() asks again; a null key asks nothing (value null, failed false);
//   - the answer shows only while its key is the current key, so an earlier key's answer never
//     appears under a new one (security-design.md T5);
//   - without `share`, a new key or an unmounted place aborts the request it replaces; an
//     aborted request or an ApiAbortedError is not a failure (no log, failed stays false);
//   - with `share` (U4 number slots), places of the same key take one promise from a module
//     table of at most 200 keys (a failed promise leaves the table) and nothing is aborted,
//     because another place may still wait for the same answer; a place that went away just
//     drops it;
//   - a failure stays inside the place (failed true, never a shell notice); only when
//     `failureLog` is given does the console get that name and the error name - never the
//     message, the answer or the key (NFR2.301).
import { useCallback, useEffect, useState } from 'react';
import { ApiAbortedError } from '../api/client.ts';
import { useShell } from './shell-context.tsx';

export interface ResourceOptions {
  /** Share one request per key among places (U4 number slots); never aborted. */
  readonly share?: boolean;
  /** The console name of a failure; without it a failure logs nothing. */
  readonly failureLog?: string;
}

export interface ResourceState<T> {
  readonly value: T | null;
  readonly failed: boolean;
  reload(): void;
}

/** SC-7: shared requests kept (Map insertion order drops the oldest). */
export const SHARED_REQUEST_LIMIT = 200;
const shared = new Map<string, Promise<unknown>>();
/** The signal a shared load gets: one place may not abort what others wait for. */
const NEVER_ABORTED = new AbortController().signal;

function sharedRequest<T>(key: string, load: (signal: AbortSignal) => Promise<T>): Promise<T> {
  let found = shared.get(key) as Promise<T> | undefined;
  if (!found) {
    found = load(NEVER_ABORTED);
    shared.set(key, found);
    found.catch(() => shared.delete(key));
    if (shared.size > SHARED_REQUEST_LIMIT) shared.delete(shared.keys().next().value as string);
  }
  return found;
}

const errorName = (err: unknown): string => (err instanceof Error ? err.name : 'unknown');

export function useResource<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
  options: ResourceOptions = {},
): ResourceState<T> {
  const { share = false, failureLog } = options;
  const { dataVersion } = useShell();
  const [tick, setTick] = useState(0);
  const fullKey = key === null ? null : `${key}#${dataVersion}#${tick}`;
  const [state, setState] = useState<{ key: string; value: T | null; failed: boolean } | null>(
    null,
  );
  useEffect(() => {
    if (fullKey === null) return undefined;
    const controller = new AbortController();
    const request = share ? sharedRequest(fullKey, load) : load(controller.signal);
    request.then(
      (value) => {
        if (!controller.signal.aborted) setState({ key: fullKey, value, failed: false });
      },
      (err: unknown) => {
        if (controller.signal.aborted || err instanceof ApiAbortedError) return;
        if (failureLog !== undefined) console.error(failureLog, errorName(err));
        setState({ key: fullKey, value: null, failed: true });
      },
    );
    // Shared requests are never aborted: the controller only marks this place as gone.
    return () => controller.abort();
  }, [fullKey, load, share, failureLog]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  if (state === null || state.key !== fullKey) return { value: null, failed: false, reload };
  return { value: state.value, failed: state.failed, reload };
}
