// U13 one report chart request per key (reliability-design.md section 2, NFR6.42; the lazy
// `report-charts` chunk): like use-report-request.ts, a new key aborts the request it replaces
// and a new snapshot (the shell's dataVersion) asks again; but a failure stays in the chart's
// own place ("불러오지 못함" or "—") and never goes to the shell's error notices; the error name
// only goes to the console.
// U30 (BR302.1, BR302.3, BR302.4): the shared app-shell hook does all of this; this file keeps
// the U13 name and console name for its callers.
import { useResource, type ResourceState } from '../app-shell/use-resource.ts';

export type ChartRequest<T> = ResourceState<T>;

export function useChartRequest<T>(
  key: string,
  load: (signal: AbortSignal) => Promise<T>,
): ChartRequest<T> {
  return useResource(key, load, { failureLog: 'u13-chart-request-failed' });
}
