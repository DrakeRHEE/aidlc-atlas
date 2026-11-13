// U32 server door of u11-briefing (C48): the anomaly service and its route. main.ts is the
// only importer (the earlier units never import this folder; the web UI never imports any
// server file).
export {
  AnomalyService,
  AnomaliesNotFoundError,
  AnomaliesRetryError,
  memoKeyOf,
  type AnomaliesAnswer,
  type AnomaliesLog,
  type AnomaliesLogger,
  type AnomalyScopeQuery,
  type AnomalyServiceOptions,
} from './anomalies/service.ts';
export { anomalyRoutes, type AnomalyRouteOptions } from './anomalies/routes.ts';
