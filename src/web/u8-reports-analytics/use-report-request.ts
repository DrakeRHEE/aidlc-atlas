// One report request per key (NFR1.65): a new key - another period or tab - aborts the request
// it replaces through an AbortController, and a new snapshot (the shell's dataVersion) asks
// again. A 400 is kept as `invalid` for the period picker; other failures go to the shell's
// error notices (U1, NFR6.7) and show the error state with [다시 시도].
import { useCallback, useEffect, useState } from 'react';
import { ApiAbortedError, ApiClientError } from '../api/client.ts';
import { useShell } from '../app-shell/shell-context.tsx';

export interface ReportRequest<T> {
  readonly value: T | null;
  readonly loading: boolean;
  readonly failed: boolean;
  readonly invalid: boolean;
  reload(): void;
}

export function useReportRequest<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
): ReportRequest<T> {
  const { reportError, dataVersion } = useShell();
  const [tick, setTick] = useState(0);
  const fullKey = key === null ? null : `${key}#${dataVersion}#${tick}`;
  const [result, setResult] = useState<{ key: string; value: T } | null>(null);
  const [failure, setFailure] = useState<{ key: string; invalid: boolean } | null>(null);
  useEffect(() => {
    if (fullKey === null) return undefined;
    const controller = new AbortController();
    load(controller.signal).then(
      (value) => {
        if (!controller.signal.aborted) setResult({ key: fullKey, value });
      },
      (err: unknown) => {
        if (controller.signal.aborted || err instanceof ApiAbortedError) return;
        const invalid = err instanceof ApiClientError && err.code === 'INVALID_INPUT';
        setFailure({ key: fullKey, invalid });
        if (!invalid) reportError(err);
      },
    );
    return () => controller.abort();
  }, [fullKey, load, reportError]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  const value = result !== null && result.key === fullKey ? result.value : null;
  const failedNow = failure !== null && failure.key === fullKey;
  return {
    value,
    loading: fullKey !== null && value === null && !failedNow,
    failed: failedNow,
    invalid: failedNow && failure.invalid,
    reload,
  };
}
