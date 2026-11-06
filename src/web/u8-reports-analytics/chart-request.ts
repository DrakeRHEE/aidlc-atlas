// U13 one report chart request per key (reliability-design.md section 2, NFR6.42; the lazy
// `report-charts` chunk): like use-report-request.ts, a new key aborts the request it replaces
// and a new snapshot (the shell's dataVersion) asks again; but a failure stays in the chart's
// own place ("불러오지 못함" or "—") and never goes to the shell's error notices.
// TWIN FILE: src/web/u5-cost/charts/use-chart-request.ts must stay identical to this one (the
// U5 / U8 screen lint boundary forbids sharing one file); change both together.
import { useCallback, useEffect, useState } from 'react';
import { ApiAbortedError } from '../api/client.ts';
import { useShell } from '../app-shell/shell-context.tsx';

export interface ChartRequest<T> {
  readonly value: T | null;
  readonly failed: boolean;
  reload(): void;
}

export function useChartRequest<T>(
  key: string,
  load: (signal: AbortSignal) => Promise<T>,
): ChartRequest<T> {
  const { dataVersion } = useShell();
  const [tick, setTick] = useState(0);
  const fullKey = `${key}#${dataVersion}#${tick}`;
  const [result, setResult] = useState<{ key: string; value: T } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (value) => {
        if (!controller.signal.aborted) setResult({ key: fullKey, value });
      },
      (err: unknown) => {
        if (controller.signal.aborted || err instanceof ApiAbortedError) return;
        // NFR6.42: the place says it; the error name only goes to the console.
        console.error('u13-chart-request-failed', err instanceof Error ? err.name : 'unknown');
        setFailure(fullKey);
      },
    );
    return () => controller.abort();
  }, [fullKey, load]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  return {
    value: result !== null && result.key === fullKey ? result.value : null,
    failed: failure === fullKey,
    reload,
  };
}
