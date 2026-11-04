// Data loading for the explorer: the whole tree once (a few small requests), then one list
// or detail request per scope change (performance-design.md NFR1.3). Stale responses from
// an earlier scope are ignored.
import { useCallback, useEffect, useState } from 'react';
import type {
  Envelope,
  IntentDetail,
  IntentSummary,
  ProjectSummary,
  SpaceSummary,
} from '../../shared/contracts/index.ts';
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
 * A null key means "nothing to load".
 */
function useKeyedRequest<T>(key: string | null, load: () => Promise<T>) {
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
        reportError(err);
      },
    );
    return () => {
      active = false;
    };
  }, [key, load, reportError]);
  return {
    value: result !== null && result.key === key ? result.value : null,
    stale: result?.value ?? null,
    loading: key !== null && result?.key !== key && failedKey !== key,
  };
}

export interface ExplorerData {
  readonly tree: TreeData | null;
  /** Latest list; may belong to the previous scope while `listLoading` is true. */
  readonly list: Envelope<IntentSummary[]> | null;
  readonly listLoading: boolean;
  readonly detail: IntentDetail | null;
  readonly detailLoading: boolean;
}

export function useExplorerData(scope: Scope): ExplorerData {
  const { orgKey, projectKey, spaceKey, intentKey, page } = scope;
  // U2 (BR13.1): a new snapshot (dataVersion) makes every request run again.
  const { dataVersion } = useShell();
  const tree = useKeyedRequest(`tree:${dataVersion}`, loadTree);

  const listKey = intentKey
    ? null
    : JSON.stringify([orgKey, projectKey, spaceKey, page, dataVersion]);
  const loadList = useCallback(
    () => fetchIntents({ orgKey, projectKey, spaceKey, page }),
    [orgKey, projectKey, spaceKey, page],
  );
  const list = useKeyedRequest(listKey, loadList);

  const loadDetail = useCallback(() => fetchIntent(intentKey ?? ''), [intentKey]);
  const detail = useKeyedRequest(intentKey ? `${intentKey}#${dataVersion}` : null, loadDetail);

  return {
    tree: tree.value,
    list: list.stale,
    listLoading: list.loading,
    detail: detail.value?.data ?? null,
    detailLoading: detail.loading,
  };
}
