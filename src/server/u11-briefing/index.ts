// U32 server door of u11-briefing (C48): the anomaly service and its route. U33 adds the briefing
// service, its route, the fake port and the model settings (C50, C52, C54). main.ts is the only
// importer (the earlier units never import this folder; the web UI never imports any server
// file).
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
export {
  BriefingService,
  fakeBriefingPolicy,
  type BriefingDiskCache,
  type BriefingLog,
  type BriefingLogger,
  type BriefingServiceOptions,
} from './briefing/service.ts';
export { briefingRoutes, type BriefingRouteOptions } from './briefing/routes.ts';
export { createFakeBriefingPort } from './briefing/fake-port.ts';
export {
  FAKE_MODEL_CONFIG,
  type BriefingModelConfig,
  type BriefingModelPort,
} from './briefing/port.ts';
export type { BriefingDoors } from './briefing/materials.ts';
// U34 (logical-components.md LC8): main.ts wraps the U3 people cache with guardPeopleDoor.
export {
  BriefingPeopleDoorError,
  guardPeopleDoor,
  type BriefingPeopleAnswer,
  type BriefingPeopleDoor,
} from './briefing/people-door.ts';
