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
  type SpaceStatusesAnswer,
} from './anomalies/service.ts';
export { anomalyRoutes, type AnomalyRouteOptions } from './anomalies/routes.ts';
export {
  BriefingService,
  type BriefingControlOptions,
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
// U35 (logical-components.md LC-2, LC-8, LC-9, LC-11): main.ts makes the settings store and the
// real port (with the import() of bedrock-client.ts, never a static import) and registers the
// settings routes.
export { BriefingSettingsStore, type BriefingSettingsSections } from './briefing/settings-store.ts';
export {
  briefingSettingsRoutes,
  type BriefingSettingsRouteOptions,
} from './briefing/settings-routes.ts';
export {
  createRealBriefingPort,
  type BedrockClientLoader,
  type BedrockClientModule,
} from './briefing/real-port.ts';
// U36 (logical-components.md LC-4, LC-5, LC-12): main.ts opens the controls store and the count
// ledger and passes them, the test-only switch and U7's sample text to the service.
export { BriefingControlsStore, CONTROLS_SECTION } from './briefing/controls-store.ts';
export { UsageLedger, USAGE_SECTION } from './briefing/usage-ledger.ts';
