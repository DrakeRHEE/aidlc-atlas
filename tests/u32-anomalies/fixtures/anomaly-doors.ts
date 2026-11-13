// U32 test doubles (unit-test-instructions.md "모킹·시험 데이터"): the four doors the anomaly
// service reads (C63 - U3 listIntents, U4 view, U5 intentCosts, U9 list) as structural fakes
// that answer from prepared state (the U23 insights-doors way), a service over them with a
// memory logger, and a real Fastify app with the real U32 route. The snapshot is a real one
// built by the U1/U2 builders and swapped through mutableStore. Every value is made up.
import type { FastifyInstance } from 'fastify';
import type {
  DecisionEvent,
  StageChecklistItem,
  StageRun,
} from '../../../src/shared/contracts/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import type { DecisionRow, IntentRecord } from '../../../src/server/record-reader/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { anomalyRoutes } from '../../../src/server/u11-briefing/anomalies/routes.ts';
import {
  AnomalyService,
  type AnomaliesCostDoor,
  type AnomaliesDecisionsDoor,
  type AnomaliesDirectoryDoor,
  type AnomaliesTraceDoor,
} from '../../../src/server/u11-briefing/anomalies/service.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  intentRecord,
  mutableStore,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import { event, run } from '../../u4-decisions-time/fixtures/time-inputs.ts';

export { event, run };

export const HOST = '127.0.0.1:4790';
export const PROJECT = 'github.com/demo-u32/alpha';
export const SPACE_KEY = `${PROJECT}/default`;
export const DONE = `${SPACE_KEY}/261001-done`;
export const OPEN = `${SPACE_KEY}/261002-open`;
/** The made-up deferred-backlog row title (S7: it must never reach a log). */
export const ROW_TITLE = '보관-기간-표본-q7';

export const ROW: DecisionRow = {
  rowKey: `local:alpha:aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md#${ROW_TITLE}`,
  title: ROW_TITLE,
  location: 'aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md#9',
};

/** A made-up real-mode snapshot: one complete and one in-flight intent, one backlog row. */
export function alphaSnapshot(
  options: {
    snapshotId?: string;
    dataMode?: 'demo' | 'real';
    intents?: IntentRecord[];
    rows?: readonly DecisionRow[];
  } = {},
): Snapshot {
  const space = {
    ...spaceRecord(
      'default',
      options.intents ?? [
        intentRecord({ slug: 'done', dirName: '261001-done', status: 'complete' }),
        intentRecord({ slug: 'open', dirName: '261002-open' }),
      ],
    ),
    decisionRows: options.rows ?? [ROW],
  };
  return snapshotOf(
    [workspace({ sourceId: 'local:alpha', remote: `https://${PROJECT}`, spaces: [space] })],
    { dataMode: options.dataMode ?? 'real', snapshotId: options.snapshotId ?? 'snap-u32' },
  );
}

export interface DoorCalls {
  decisions: number;
  directory: number;
  cost: number;
  trace: number;
}

export interface DoorOptions {
  readonly runs?: readonly StageRun[];
  readonly events?: readonly DecisionEvent[];
  readonly checklists?: Readonly<Record<string, readonly StageChecklistItem[]>>;
  readonly costs?: readonly { intentKey: string; cents: number | null; hasUnpriced: boolean }[];
  readonly traceRows?: readonly {
    intentKey: string;
    hasTrace: boolean;
    brokenCount: number;
    traceState?: string;
  }[];
  /** The snapshot id every door claims (to imitate a door of another snapshot). */
  readonly snapshotIdOf?: () => string;
  /** Called after each door's await (to swap the snapshot in the middle of a request). */
  readonly afterAwait?: (door: keyof DoorCalls) => void;
  readonly mappingVersion?: () => number;
}

export interface Doors {
  readonly decisions: AnomaliesDecisionsDoor;
  readonly directory: AnomaliesDirectoryDoor;
  readonly cost: AnomaliesCostDoor;
  readonly trace: AnomaliesTraceDoor;
  readonly calls: DoorCalls;
}

export function doors(store: { get(): Snapshot }, options: DoorOptions = {}): Doors {
  const calls: DoorCalls = { decisions: 0, directory: 0, cost: 0, trace: 0 };
  const idOf = options.snapshotIdOf ?? (() => store.get().snapshotId);
  const after = (door: keyof DoorCalls): void => {
    calls[door] += 1;
    options.afterAwait?.(door);
  };
  const pick = <T extends { intentKey: string }>(items: readonly T[], keys?: Iterable<string>) => {
    if (keys === undefined) return items;
    const wanted = new Set(keys);
    return items.filter((i) => wanted.has(i.intentKey));
  };
  return {
    calls,
    decisions: {
      async view() {
        const snapshotId = idOf();
        after('decisions');
        return {
          snapshotId,
          mappingVersion: options.mappingVersion?.() ?? 1,
          scopeRuns: (keys?: Iterable<string>) => pick(options.runs ?? [], keys),
          scopeEvents: (keys?: Iterable<string>) => pick(options.events ?? [], keys),
          timeline: (intentKey: string) => ({ checklist: options.checklists?.[intentKey] ?? [] }),
        };
      },
    },
    directory: {
      async listIntents() {
        const intents = store.get().intents;
        after('directory');
        return intents.map((i) => ({
          intentKey: i.intentKey,
          spaceKey: i.spaceKey,
          spaceName: i.spaceName,
          label: i.label,
          status: i.status,
        }));
      },
    },
    cost: {
      async intentCosts(keys) {
        const snapshotId = idOf();
        after('cost');
        const wanted = new Set(keys);
        return {
          items: (options.costs ?? []).filter((c) => wanted.has(c.intentKey)),
          view: { snapshot: { snapshotId } },
        };
      },
    },
    trace: {
      async list() {
        const snapshotId = idOf();
        after('trace');
        return { rows: [...(options.traceRows ?? [])], snapshot: { snapshotId } };
      },
    },
  };
}

export interface AnomalySetup {
  readonly store: ReturnType<typeof mutableStore>;
  readonly service: AnomalyService;
  readonly doors: Doors;
  readonly log: MemoryLog;
}

export function anomalySetup(
  options: DoorOptions & { snapshot?: Snapshot; sampleAsOf?: string | null } = {},
): AnomalySetup {
  const store = mutableStore(options.snapshot ?? alphaSnapshot());
  const log = memoryLogger('debug');
  const d = doors(store, options);
  const service = new AnomalyService({
    store,
    directory: d.directory,
    decisions: d.decisions,
    cost: d.cost,
    trace: d.trace,
    sampleAsOf: Promise.resolve(
      options.sampleAsOf === undefined ? '2026-11-04T00:00:00Z' : options.sampleAsOf,
    ),
    logger: log.logger,
  });
  return { store, service, doors: d, log };
}

/** A Fastify app with the real U32 route over the setup. */
export async function anomalyApp(setup: AnomalySetup): Promise<FastifyInstance> {
  return createApp({
    port: 4790,
    logger: setup.log.logger,
    routes: [{ plugin: anomalyRoutes, options: { anomalies: setup.service } }],
  });
}

export interface Answer {
  readonly status: number;
  readonly body: {
    data?: {
      scope: { kind: string; key?: string; label?: string };
      items: Array<Record<string, unknown> & { kind: string; anomalyId: string }>;
      total: number;
      counts?: { high: number; medium: number; low: number };
      readState: string;
    };
    meta?: Record<string, unknown>;
    error?: { code?: string; details?: Record<string, unknown> };
  };
  readonly text: string;
  readonly headers: Record<string, unknown>;
}

export async function call(app: FastifyInstance, url: string): Promise<Answer> {
  const res = await app.inject({ method: 'GET', url, headers: { host: HOST } });
  let body: Answer['body'] = {};
  try {
    body = res.body ? (JSON.parse(res.body) as Answer['body']) : {};
  } catch {
    body = {};
  }
  return {
    status: res.statusCode,
    body,
    text: res.body,
    headers: res.headers as Record<string, unknown>,
  };
}

/** The same snapshot under another id. */
export const restamp = (s: Snapshot, snapshotId: string): Snapshot =>
  Object.freeze({ ...s, snapshotId });
