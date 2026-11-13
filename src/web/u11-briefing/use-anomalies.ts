// U32 request hook of the anomaly parts (C48, C58; NFR6.324, NFR2.330): the U30 useResource
// with the key `anomalies:` + the scope (org, space:<key> or intent:<key>). A new snapshot (the
// shell's dataVersion) or reload() asks again; a failure stays in the place and logs only
// `u11-anomalies-failed` with the error name. The keys go into the query URL-encoded.
import { useCallback } from 'react';
import type { AnomalyList } from '../../shared/contracts/index.ts';
import { apiGet } from '../api/client.ts';
import { useResource, type ResourceState } from '../app-shell/use-resource.ts';
import type { BriefingPartProps } from './boundary.tsx';

/** The C48 path of a scope (null = the organization). */
export function anomaliesPath(scope: BriefingPartProps['scope']): string {
  if (scope === null) return '/anomalies';
  if ('spaceKey' in scope) return `/anomalies?spaceKey=${encodeURIComponent(scope.spaceKey)}`;
  return `/anomalies?intentKey=${encodeURIComponent(scope.intentKey)}`;
}

/** The request key of a scope. */
export function anomaliesKey(scope: BriefingPartProps['scope']): string {
  if (scope === null) return 'anomalies:org';
  return 'spaceKey' in scope
    ? `anomalies:space:${scope.spaceKey}`
    : `anomalies:intent:${scope.intentKey}`;
}

export function useAnomalies(scope: BriefingPartProps['scope']): ResourceState<AnomalyList> {
  const path = anomaliesPath(scope);
  const load = useCallback(
    (signal: AbortSignal) => apiGet<AnomalyList>(path, { signal }).then((answer) => answer.data),
    [path],
  );
  return useResource(anomaliesKey(scope), load, { failureLog: 'u11-anomalies-failed' });
}
