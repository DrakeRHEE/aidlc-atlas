// Data loading for the explorer: the whole tree once (a few small requests), then one list
// or detail request per scope change (performance-design.md NFR1.3). Stale responses from
// an earlier scope are ignored.
// U19 (BR119.2, BR119.3): the list loads beside a chosen intent too (the body keeps the list
// while the detail shows in the split panel), a NOT_FOUND detail is the local not-found state
// instead of an error notice (the U2 missing-after-switch notice is preserved through
// reportMissingAfterSwitch), and a failed tree shows an error with a retry in the tree pane.
import { useCallback, useEffect, useState } from 'react';
import type {
  Envelope,
  IntentDetail,
  IntentSummary,
  ProjectSummary,
  SpaceSummary,
} from '../../shared/contracts/index.ts';
import { ApiClientError } from '../api/client.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { fetchIntent, fetchIntents, fetchOrgs, fetchProjects, fetchSpaces } from './api.ts';
import type { TreeData } from './ExplorerTree.tsx';
import type { Scope } from './scope.ts';

export async function loadTree(): Promise<TreeData> {
  const orgs = (await fetchOrgs()).data;
  const projectLists = await Promise.all(orgs.map((o) => fetchProjects(o.orgKey)));
  const projects = projectLists.flatMap((r) => r.data);
  const spaceLists = await Promise.all(projects.map((p) => fetchSpaces(p.projectKey)));
  const projectsByOrg: Record<string, readonly ProjectSummary[]> = {};
  orgs.forEach((o, i) => {
    projectsByOrg[o.orgKey] = projectLists[i]?.data ?? [];
  });
  const spacesByProject: Record<string, readonly SpaceSummary[]> = {};
  projects.forEach((p, i) => {
    spacesByProject[p.projectKey] = spaceLists[i]?.data ?? [];
  });
  return { orgs, projectsByOrg, spacesByProject };
}

/**
 * Runs `load` whenever it changes (callers memoize it on the values it reads) and keeps the
 * latest result. `key` identifies the request so results from an earlier scope never show.
 * A null key means "nothing to load". U19: `onError` replaces the default error report.
 */
function useKeyedRequest<T>(
  key: string | null,
  load: () => Promise<T>,
  onError?: (err: unknown) => void,
) {
  const { reportError } = useShell();
  const [result, setResult] = useState<{ key: string; value: T } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  useEffect(() => {
    if (key === null) return undefined;
    let active = true;
    load().then(
      (value) => {
        if (active) setResult({ key, value });
      },
      (err: unknown) => {
        if (!active) return;
        setFailedKey(key);
        (onError ?? reportError)(err);
      },
    );
    return () => {
      active = false;
    };
  }, [key, load, onError, reportError]);
  return {
    value: result !== null && result.key === key ? result.value : null,
    stale: result?.value ?? null,
    loading: key !== null && result?.key !== key && failedKey !== key,
    failed: key !== null && failedKey === key && result?.key !== key,
  };
}

export interface ExplorerData {
  readonly tree: TreeData | null;
  /** U19: the tree request failed; retryTree() asks again (failure isolation, mockups 11). */
  readonly treeFailed: boolean;
  retryTree(): void;
  /** Latest list; may belong to the previous scope while `listLoading` is true. */
  readonly list: Envelope<IntentSummary[]> | null;
  readonly listLoading: boolean;
  readonly detail: IntentDetail | null;
  readonly detailLoading: boolean;
  /** U19 (BR119.3): the chosen intent key exists nowhere (no error notice, a local line). */
  readonly detailNotFound: boolean;
}

export function useExplorerData(scope: Scope): ExplorerData {
  const { orgKey, projectKey, spaceKey, intentKey, page } = scope;
  // U2 (BR13.1): a new snapshot (dataVersion) makes every request run again.
  const { dataVersion, reportError, reportMissingAfterSwitch } = useShell();
  const [treeTick, setTreeTick] = useState(0);
  const tree = useKeyedRequest(`tree:${dataVersion}:${treeTick}`, loadTree);
  const retryTree = useCallback(() => setTreeTick((n) => n + 1), []);

  // U19: the list keeps loading beside a chosen intent (the body keeps showing it).
  const listKey = JSON.stringify([orgKey, projectKey, spaceKey, page, dataVersion]);
  const loadList = useCallback(
    () => fetchIntents({ orgKey, projectKey, spaceKey, page }),
    [orgKey, projectKey, spaceKey, page],
  );
  const list = useKeyedRequest(listKey, loadList);

  const detailKey = intentKey ? `${intentKey}#${dataVersion}` : null;
  const [notFoundKey, setNotFoundKey] = useState<string | null>(null);
  const onDetailError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiClientError && err.code === 'NOT_FOUND') {
        // BR119.3: an unknown key degrades to the not-found line, never an error notice;
        // a NOT_FOUND right after a mode switch still raises the U2 guide (BR13.2).
        reportMissingAfterSwitch(err);
        setNotFoundKey(detailKey);
        return;
      }
      reportError(err);
    },
    [detailKey, reportMissingAfterSwitch, reportError],
  );
  const loadDetail = useCallback(() => fetchIntent(intentKey ?? ''), [intentKey]);
  const detail = useKeyedRequest(detailKey, loadDetail, onDetailError);

  return {
    tree: tree.value,
    treeFailed: tree.failed,
    retryTree,
    list: list.stale,
    listLoading: list.loading,
    detail: detail.value?.data ?? null,
    detailLoading: detail.loading,
    detailNotFound: detailKey !== null && notFoundKey === detailKey,
  };
}
