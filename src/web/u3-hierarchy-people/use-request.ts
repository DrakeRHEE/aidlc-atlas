// One request per key, run again when the snapshot changes (shell dataVersion, U2 BR13.1) or
// when the page asks to reload. Answers for an earlier key are dropped. A 404 is kept as
// `notFound` for the page to show; other failures go to the shell's error notices (NFR6.7).
import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '../api/client.ts';
import { useShell } from '../app-shell/shell-context.tsx';

export interface RequestState<T> {
  readonly value: T | null;
  /** The last value, also while the next key loads (lists stay visible, NFR1.3). */
  readonly stale: T | null;
  readonly loading: boolean;
  readonly notFound: boolean;
  reload(): void;
}

export function useRequest<T>(key: string | null, load: () => Promise<T>): RequestState<T> {
  const { reportError, dataVersion } = useShell();
  const [tick, setTick] = useState(0);
  const fullKey = key === null ? null : `${key}#${dataVersion}#${tick}`;
  const [result, setResult] = useState<{ key: string; value: T } | null>(null);
  const [failed, setFailed] = useState<{ key: string; notFound: boolean } | null>(null);
  useEffect(() => {
    if (fullKey === null) return undefined;
    let active = true;
    load().then(
      (value) => {
        if (active) setResult({ key: fullKey, value });
      },
      (err: unknown) => {
        if (!active) return;
        const notFound = err instanceof ApiClientError && err.code === 'NOT_FOUND';
        setFailed({ key: fullKey, notFound });
        if (!notFound) reportError(err);
      },
    );
    return () => {
      active = false;
    };
  }, [fullKey, load, reportError]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  const current = result !== null && result.key === fullKey ? result.value : null;
  const failedNow = failed !== null && failed.key === fullKey;
  return {
    value: current,
    stale: result?.value ?? null,
    loading: fullKey !== null && current === null && !failedNow,
    notFound: failedNow && failed.notFound,
    reload,
  };
}
