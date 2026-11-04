// U7 server test setup (unit-test-instructions.md): sample and real snapshots, doubles of the
// U4 aggregates and U5 intentCosts doors (they answer from the store's current snapshot), and
// a Fastify app with the U7 route over a swappable store. The sample snapshot reads the real
// demo/workspaces (without this repository); hand-made snapshots use the U3 builders, so they
// follow the real Snapshot shape.
import type { FastifyInstance } from 'fastify';
import type { AuditEntry } from '../../../src/shared/contracts/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import type { IntentRecord } from '../../../src/server/record-reader/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import {
  DemoFeatured,
  type CostDoor,
  type DecisionsDoor,
  type GuideKeys,
} from '../../../src/server/u7-demo/index.ts';
import { u7Routes } from '../../../src/server/u7-demo/routes.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { demoSnapshot } from '../../u3-hierarchy-people/fixtures/app.ts';
import {
  intentRecord,
  mutableStore,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';

export { demoSnapshot, intentRecord, mutableStore, snapshotOf, spaceRecord, workspace };

export const HOST = '127.0.0.1:4780';

/** The demo/demo-guide.json keys (orders project and its checkout-redesign intent). */
export const ORDERS_PROJECT = 'github.com/demo-platform/orders';
export const CHECKOUT_INTENT = 'github.com/demo-platform/orders/default/261015-checkout-redesign';
export const GUIDE: GuideKeys = { projectKey: ORDERS_PROJECT, intentKey: CHECKOUT_INTENT };

/** One audit entry at `timestamp` (the reader's shape). */
export function auditAt(timestamp: string, n = 1): AuditEntry {
  return {
    recordId: `x:audit#${n}`,
    cloneId: 'aaaaaaaaaaaa-bbbbbbbbbbbb',
    stage: 'intent-capture',
    timestamp,
    event: 'STAGE_STARTED',
    fields: {},
    line: n,
  };
}

/** An intent whose latest audit activity is `latest` (null = no audit entries). */
export function intentAt(slug: string, latest: string | null): IntentRecord {
  return intentRecord({
    slug,
    dirName: `261001-${slug}`,
    auditEntries: latest === null ? [] : [auditAt('2026-10-01T00:00:00Z', 1), auditAt(latest, 2)],
  });
}

/** A real-mode snapshot of one made-up project with the given intents. */
export function realSnapshot(
  intents: readonly IntentRecord[],
  options: { snapshotId?: string; self?: boolean } = {},
): Snapshot {
  return snapshotOf(
    [
      workspace({
        sourceId: options.self ? 'demo:self' : 'local:alpha',
        remote: 'https://github.com/demo-real/alpha',
        spaces: [spaceRecord('default', [...intents])],
      }),
    ],
    { dataMode: 'real', snapshotId: options.snapshotId ?? 'snap-real' },
  );
}

export const ALPHA = 'github.com/demo-real/alpha';
export const alphaIntent = (slug: string): string => `${ALPHA}/default/261001-${slug}`;

export interface Doors {
  readonly decisions: DecisionsDoor & { calls: number };
  readonly cost: CostDoor & { calls: number };
}

/** U4 and U5 doubles answering from the store's current snapshot (or a fixed snapshot id). */
export function doors(
  store: { get(): Snapshot },
  options: {
    human?: Readonly<Record<string, number>>;
    withCost?: readonly string[];
    /** Snapshot id the doors claim (to imitate a door that answered from another one). */
    snapshotIdOf?: () => string;
  } = {},
): Doors {
  const idOf = options.snapshotIdOf ?? (() => store.get().snapshotId);
  const decisions = {
    calls: 0,
    async view() {
      decisions.calls += 1;
      const aggregates = new Map(
        Object.entries(options.human ?? {}).map(([key, n]) => [key, { humanDecisions: n }]),
      );
      return { snapshotId: idOf(), full: () => ({ aggregates }) };
    },
  };
  const cost = {
    calls: 0,
    async intentCosts(keys: readonly string[]) {
      cost.calls += 1;
      const items = keys.map((intentKey) => ({
        intentKey,
        status: options.withCost?.includes(intentKey) ? 'has-cost' : 'no-info',
      }));
      return { items, view: { snapshot: { snapshotId: idOf() } } };
    },
  };
  return { decisions, cost };
}

export interface U7Setup {
  readonly store: ReturnType<typeof mutableStore>;
  readonly demo: DemoFeatured;
  readonly doors: Doors;
  readonly log: MemoryLog;
}

export function u7Setup(
  snapshot: Snapshot,
  options: {
    guide?: GuideKeys | null;
    human?: Readonly<Record<string, number>>;
    withCost?: readonly string[];
    snapshotIdOf?: () => string;
  } = {},
): U7Setup {
  const store = mutableStore(snapshot);
  const log = memoryLogger('debug');
  const d = doors(store, options);
  const demo = new DemoFeatured({
    store,
    decisions: d.decisions,
    cost: d.cost,
    guide: Promise.resolve(options.guide === undefined ? GUIDE : options.guide),
    logger: log.logger,
  });
  return { store, demo, doors: d, log };
}

/** A Fastify app with the U7 route only. */
export async function u7App(setup: U7Setup): Promise<FastifyInstance> {
  return createApp({
    port: 4780,
    logger: setup.log.logger,
    routes: [{ plugin: u7Routes, options: { demo: setup.demo } }],
  });
}

/** The sample snapshot read like the app does (without this repository). */
export const sampleSnapshot = (): Promise<Snapshot> => demoSnapshot('demo');
