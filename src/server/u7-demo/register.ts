// U7 assembly (C13: one route plugin passed to createApp by main.ts): the featured targets over
// the current snapshot, U4's DecisionIndex and U5's CostLedger (both through their index.ts),
// and the C8 route. demo/demo-guide.json is read once here, when the unit is made (NFR1.61).
// Only src/server/main.ts imports this file.
import type { RoutePlugin } from '../http/app.ts';
import type { SnapshotStore } from '../snapshot/index.ts';
import {
  DemoFeatured,
  loadDemoGuide,
  type CostDoor,
  type DecisionsDoor,
  type DemoLogger,
} from './index.ts';
import { u7Routes } from './routes.ts';

export interface U7Options {
  readonly store: SnapshotStore;
  /** U4's DecisionIndex (u4.runtime.index). */
  readonly decisions: DecisionsDoor;
  /** U5's CostLedger (u5.ledger). */
  readonly cost: CostDoor;
  readonly logger: DemoLogger;
  /** The app root (holds demo/demo-guide.json). */
  readonly appRoot: string;
}

export interface U7Unit {
  readonly routes: RoutePlugin;
  readonly demo: DemoFeatured;
}

export function createU7(options: U7Options): U7Unit {
  const demo = new DemoFeatured({
    store: options.store,
    decisions: options.decisions,
    cost: options.cost,
    guide: loadDemoGuide(options.appRoot, options.logger),
    logger: options.logger,
  });
  return { routes: { plugin: u7Routes, options: { demo } }, demo };
}
