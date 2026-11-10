// U23 test doubles (unit-test-instructions.md "모킹·시험 데이터"): the five doors ValueInsights
// reads (C44 - U4, U8 core metrics, U5, U3, U9), a ValueInsights over them with the clock
// injected, and a real Fastify app with the U23 routes. The baseline always uses the REAL U2
// AppSettings on a temporary app data folder, so the write path is never mocked.
// Every value here is made up (NFR4.231).
import type { FastifyInstance } from 'fastify';
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import type {
  CoreMetrics,
  CoreMetricsDoor,
} from '../../../src/server/u8-reports-analytics/index.ts';
import {
  BaselineStore,
  ValueInsights,
  type InsightsAggregate,
  type InsightsCostDoor,
  type InsightsDecisionsDoor,
  type InsightsDirectoryDoor,
  type InsightsRun,
  type InsightsTraceDoor,
} from '../../../src/server/u10-value-insights/index.ts';
import { u10Routes } from '../../../src/server/u10-value-insights/routes.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  openSettingsDouble,
  type SettingsDouble,
} from '../../u3-hierarchy-people/fixtures/settings-double.ts';
import {
  intentRecord,
  mutableStore,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import { event, run } from '../../u4-decisions-time/fixtures/time-inputs.ts';

export { event, intentRecord, mutableStore, run, snapshotOf, spaceRecord, workspace };

export const HOST = '127.0.0.1:4790';
/** 2026-11-10 (Tuesday) 01:00 UTC: the tests' "now". */
export const NOW = Date.parse('2026-11-10T01:00:00Z');

export interface DoorCalls {
  decisions: number;
  core: number;
  cost: number;
  directory: number;
  trace: number;
}

export type TraceRow = Awaited<ReturnType<InsightsTraceDoor['list']>>['rows'][number];

/** A U9 list row with full gauges (made-up numbers). */
export const traceRow = (intentKey: string, overrides: Partial<TraceRow> = {}): TraceRow => ({
  intentKey,
  hasTrace: true,
  topFr: {
    numerator: 3,
    denominator: 4,
    notApplicable: 0,
    cannotJudge: 0,
    inProgress: 0,
    broken: 0,
  },
  subFr: {
    numerator: 8,
    denominator: 10,
    notApplicable: 0,
    cannotJudge: 0,
    inProgress: 0,
    broken: 0,
  },
  nfrMet: {
    numerator: 12,
    denominator: 14,
    notMet: 1,
    unverified: 1,
    notApplicable: 0,
    unknown: 0,
  },
  ...overrides,
});

export const coreMetrics = (overrides: Partial<CoreMetrics> = {}): CoreMetrics => ({
  snapshotId: 'ignored',
  from: '2026-09-21',
  to: '2026-11-10',
  current: { humanHours: 155, totalHours: 561, traced: 900, human: 907 },
  previous: { humanHours: 100, totalHours: 300, traced: 40, human: 50 },
  ...overrides,
});

export interface DoorOptions {
  readonly runs?: readonly StageRun[];
  readonly events?: readonly DecisionEvent[];
  /** Per-intent sums (U4 IntentAggregate); a missing key answers null. */
  readonly aggregates?: ReadonlyMap<string, InsightsAggregate>;
  readonly core?: CoreMetrics;
  readonly cost?: {
    readonly totalCents: number;
    readonly hasCostEver: boolean;
    readonly hasUnpriced: boolean;
    readonly excludedIntentCount: number;
  } | null;
  readonly intents?: readonly { readonly intentKey: string; readonly status: string }[];
  readonly traceRows?: readonly TraceRow[];
  /** The snapshot id every door claims (to imitate a door of another snapshot). */
  readonly snapshotIdOf?: () => string;
  /** Called after each door's await (to swap the snapshot in the middle of a request). */
  readonly afterAwait?: (door: keyof DoorCalls) => void;
  /** The cost queries each call received (boundary checks). */
  readonly costQueries?: unknown[];
  /** The U3 mapping version the U4 slot claims (default 1). */
  readonly mappingVersion?: () => number;
  /** The hero week the U8 door answers (default '2026-11-09'). */
  readonly weekStart?: () => string;
}

export interface Doors {
  readonly decisions: InsightsDecisionsDoor;
  readonly cost: InsightsCostDoor;
  readonly directory: InsightsDirectoryDoor;
  readonly core: CoreMetricsDoor;
  readonly trace: InsightsTraceDoor;
  readonly calls: DoorCalls;
}

const NO_COST = {
  totalCents: 0,
  hasCostEver: false,
  hasUnpriced: false,
  excludedIntentCount: 0,
} as const;

export function doors(store: { get(): Snapshot }, options: DoorOptions = {}): Doors {
  const calls: DoorCalls = { decisions: 0, core: 0, cost: 0, directory: 0, trace: 0 };
  const idOf = options.snapshotIdOf ?? (() => store.get().snapshotId);
  const runs = options.runs ?? [];
  const events = options.events ?? [];
  const aggregates = options.aggregates ?? new Map<string, InsightsAggregate>();
  const after = (door: keyof DoorCalls): void => {
    calls[door] += 1;
    options.afterAwait?.(door);
  };
  const pick = <T extends { intentKey: string }>(
    items: readonly T[],
    keys?: Iterable<string>,
  ): readonly T[] => {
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
          hasIntent: (intentKey: string) => aggregates.has(intentKey),
          aggregate: (intentKey: string) => aggregates.get(intentKey) ?? null,
          full: () => ({ aggregates }),
          scopeRuns: (keys?: Iterable<string>) =>
            pick(runs as readonly (StageRun & InsightsRun)[], keys),
          scopeEvents: (keys?: Iterable<string>) => pick(events, keys),
        };
      },
    },
    core: {
      async coreMetrics() {
        const snapshotId = idOf();
        after('core');
        return { ...(options.core ?? coreMetrics()), snapshotId };
      },
      currentWeekStart: () => options.weekStart?.() ?? '2026-11-09',
    },
    cost: {
      async summary(query) {
        const snapshotId = idOf();
        options.costQueries?.push(query);
        after('cost');
        if (options.cost === null) return null;
        return { summary: options.cost ?? NO_COST, view: { snapshot: { snapshotId } } };
      },
    },
    directory: {
      async listIntents() {
        after('directory');
        return [...(options.intents ?? [])];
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

export interface InsightsSetup {
  readonly store: ReturnType<typeof mutableStore>;
  readonly insights: ValueInsights;
  readonly doors: Doors;
  readonly baseline: BaselineStore;
  readonly double: SettingsDouble;
  readonly log: MemoryLog;
  cleanup(): void;
}

/** A made-up real-mode snapshot of two intents (one complete, one in flight). */
export function twoIntentSnapshot(
  options: { snapshotId?: string; dataMode?: 'demo' | 'real' } = {},
): Snapshot {
  return snapshotOf(
    [
      workspace({
        sourceId: 'local:alpha',
        remote: 'https://github.com/demo-real/alpha',
        spaces: [
          spaceRecord('default', [
            intentRecord({ slug: 'one', status: 'complete' }),
            intentRecord({ slug: 'two', dirName: '261002-two' }),
          ]),
        ],
      }),
    ],
    { dataMode: options.dataMode ?? 'real', snapshotId: options.snapshotId ?? 'snap-u23' },
  );
}

export const INTENT_ONE = 'github.com/demo-real/alpha/default/261001-one';
export const INTENT_TWO = 'github.com/demo-real/alpha/default/261002-two';

/** A per-intent aggregate (U4 shape) of made-up sums. */
export const aggregate = (
  overrides: Omit<Partial<InsightsAggregate>, 'participants'> & {
    participants?: readonly string[];
  } = {},
): InsightsAggregate => ({
  elapsedHours: 80,
  waitHours: 20,
  humanDecisions: 12,
  ...overrides,
  participants: new Set(overrides.participants ?? ['p-one', 'p-two']),
});

export async function insightsSetup(
  options: DoorOptions & { snapshot?: Snapshot; now?: number } = {},
): Promise<InsightsSetup> {
  const double = await openSettingsDouble({ level: 'debug' });
  const store = mutableStore(options.snapshot ?? twoIntentSnapshot());
  const log = memoryLogger('debug');
  const d = doors(store, options);
  const baseline = new BaselineStore({
    settings: double.settings,
    now: () => options.now ?? NOW,
  });
  const insights = new ValueInsights({
    store,
    decisions: d.decisions,
    cost: d.cost,
    directory: d.directory,
    core: d.core,
    trace: d.trace,
    baseline,
    logger: log.logger,
    now: () => options.now ?? NOW,
  });
  return {
    store,
    insights,
    doors: d,
    baseline,
    double,
    log,
    cleanup: () => double.cleanup(),
  };
}

/** A Fastify app with the real U23 routes over the setup. */
export async function insightsApp(setup: InsightsSetup): Promise<FastifyInstance> {
  return createApp({
    port: 4790,
    logger: setup.log.logger,
    routes: [
      { plugin: u10Routes, options: { insights: setup.insights, logger: setup.log.logger } },
    ],
  });
}

export interface Answer {
  readonly status: number;
  readonly body: {
    data?: unknown;
    meta?: Record<string, unknown>;
    error?: { code?: string; message?: string; details?: Record<string, unknown> };
  };
  readonly text: string;
  readonly bytes: number;
  readonly headers: Record<string, unknown>;
}

export async function call(
  app: FastifyInstance,
  url: string,
  options: {
    method?: 'GET' | 'PUT';
    payload?: unknown;
    headers?: Record<string, string>;
    omitOrigin?: boolean;
    raw?: string;
    contentType?: string;
  } = {},
): Promise<Answer> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {
    host: HOST,
    ...(method === 'GET' || options.omitOrigin ? {} : { origin: `http://${HOST}` }),
    ...(options.raw !== undefined
      ? { 'content-type': options.contentType ?? 'application/json' }
      : {}),
    ...(options.headers ?? {}),
  };
  const res = await app.inject({
    method,
    url,
    headers,
    ...(options.raw !== undefined
      ? { payload: options.raw }
      : options.payload !== undefined
        ? { payload: options.payload as object }
        : {}),
  });
  const text = res.body;
  let body: Answer['body'] = {};
  try {
    body = text ? (JSON.parse(text) as Answer['body']) : {};
  } catch {
    body = {};
  }
  return {
    status: res.statusCode,
    body,
    text,
    bytes: Buffer.byteLength(text),
    headers: res.headers as Record<string, unknown>,
  };
}

/** The same snapshot under another id. */
export const restamp = (s: Snapshot, snapshotId: string): Snapshot =>
  Object.freeze({ ...s, snapshotId });
