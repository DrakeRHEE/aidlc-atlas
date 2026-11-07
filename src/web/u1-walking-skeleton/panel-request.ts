// U19 panel-local in-flight count (BR119.2, performance-design.md section 3, NFR9.191): one
// GET /intents?<scope key>&status=in-flight&page=1 per scope (the existing status filter,
// BR21.1); only meta.page.total is read. The hook NEVER calls reportError - a failure is an
// error state rendered inside the panel only (NFR1.192: re-runs on a scope-key change and on
// dataVersion; re-choosing the same target adds no request). Lives in the lazy explorer-panel
// chunk (only ExplorerDetailPanel imports it).
import { useCallback, useEffect, useState } from 'react';
import { useShell } from '../app-shell/shell-context.tsx';
import { fetchIntents } from './api.ts';

export interface InFlightCount {
  /** meta.page.total of the in-flight query; null while it loads or after a failure. */
  readonly count: number | null;
  readonly failed: boolean;
  retry(): void;
}

/** The in-flight intent count of one scope key; `scope` null means "do not ask". */
export function useInFlightCount(
  scope: { readonly projectKey?: string; readonly spaceKey?: string } | null,
): InFlightCount {
  const { dataVersion } = useShell();
  const [tick, setTick] = useState(0);
  const retry = useCallback(() => setTick((n) => n + 1), []);
  const projectKey = scope?.projectKey;
  const spaceKey = scope?.spaceKey;
  const key =
    scope === null ? null : `${projectKey ?? ''}|${spaceKey ?? ''}#${dataVersion}#${tick}`;
  const [result, setResult] = useState<{ key: string; count: number | null } | null>(null);
  useEffect(() => {
    if (key === null) return undefined;
    let active = true;
    fetchIntents({ projectKey, spaceKey, status: 'in-flight', page: 1 }).then(
      (res) => {
        if (active) setResult({ key, count: res.meta.page?.total ?? 0 });
      },
      () => {
        // NFR9.191: no reportError - the failure shows inside the panel only.
        if (active) setResult({ key, count: null });
      },
    );
    return () => {
      active = false;
    };
  }, [key, projectKey, spaceKey]);
  const current = result !== null && result.key === key ? result : null;
  return {
    count: current?.count ?? null,
    failed: current !== null && current.count === null,
    retry,
  };
}
