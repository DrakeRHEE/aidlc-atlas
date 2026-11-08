// U8 server test setup (unit-test-instructions.md): small fixed inputs for the calculations,
// doubles of the U4 / U5 / U6 / U3 doors (they answer from the store's current snapshot, or a
// fixed id to imitate a door that answered from another snapshot), and the real app - U3, U4,
// U5, U6 and U8 over a swappable store on the real U2 settings in a temporary folder - for the
// sample expectations and the time match with /decisions/totals. The clock and the time zone
// are passed to the components; the process TZ is never changed (NFR8.8).
import type { FastifyInstance } from 'fastify';
import type {
  AidlcAdoptionSummary,
  AuditEntry,
  DecisionEvent,
  RuleLine,
  StageRun,
} from '../../../src/shared/contracts/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import type { IntentRecord } from '../../../src/server/record-reader/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { u1Routes } from '../../../src/server/u1-walking-skeleton/routes.ts';
import { createU3, type U3Unit } from '../../../src/server/u3-hierarchy-people/register.ts';
import type { ProjectListing } from '../../../src/server/u3-hierarchy-people/directory.ts';
import { createU4, type U4Unit } from '../../../src/server/u4-decisions-time/register.ts';
import { createU5, type U5Unit } from '../../../src/server/u5-cost/register.ts';
import { createU6, type U6Unit } from '../../../src/server/u6-governance/register.ts';
import type { CalcIntent } from '../../../src/server/u8-reports-analytics/calc/inputs.ts';
import type { JudgementLines } from '../../../src/server/u8-reports-analytics/calc/org-comparison.ts';
import type { CostCents } from '../../../src/server/u8-reports-analytics/calc/summary.ts';
import {
  ReportsAnalytics,
  type CostDoor,
  type DecisionsDoor,
  type DirectoryDoor,
  type GovernanceDoor,
  type TimelineRead,
} from '../../../src/server/u8-reports-analytics/index.ts';
import { createU8, type U8Unit } from '../../../src/server/u8-reports-analytics/register.ts';
import { u8Routes } from '../../../src/server/u8-reports-analytics/routes.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { demoSnapshot } from '../../u3-hierarchy-people/fixtures/app.ts';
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

export const HOST = '127.0.0.1:4780';
/** The sample reference period of demo/demo-guide.json. */
export const SAMPLE_PERIOD = { from: '2026-10-01', to: '2026-10-31' } as const;
/** 2026-11-04 (a Wednesday) 03:00 UTC: the tests' "now". */
export const NOW = Date.parse('2026-11-04T03:00:00Z');
export const HOUR = 3_600_000;

/** UTC ms of an ISO instant. */
export const ms = (iso: string): number => Date.parse(iso);

/** A calculation input intent (typed against CalcIntent; the runs and points are C5 shapes). */
export function calcIntent(
  overrides: Partial<Omit<CalcIntent, 'auditTimes'>> & { auditTimes?: readonly string[] },
): CalcIntent {
  const { auditTimes, ...rest } = overrides;
  return {
    intentKey: 'github.com/demo-real/alpha/default/261001-one',
    projectKey: 'github.com/demo-real/alpha',
    orgKey: 'github.com/demo-real',
    status: 'in-flight',
    runs: [],
    events: [],
    ...rest,
    auditTimes: Float64Array.from((auditTimes ?? []).map(ms)).sort(),
  };
}

/** A finished, approved run [start, end] with optional waits. */
export function approvedRun(
  id: string,
  startedAt: string,
  completedAt: string,
  extra: Partial<StageRun> = {},
): StageRun {
  return run({ stageRunId: id, startedAt, completedAt, outcome: 'approved', ...extra });
}

/** One audit entry at `timestamp` (the reader's shape). */
export function auditAt(timestamp: string, n = 1, event = 'STAGE_STARTED'): AuditEntry {
  return {
    recordId: `x:audit#${n}`,
    cloneId: 'aaaaaaaaaaaa-bbbbbbbbbbbb',
    stage: 'intent-capture',
    timestamp,
    event,
    fields: {},
    line: n,
  };
}

/** A real-mode snapshot of one made-up project (github.com/demo-real/alpha). */
export function alphaSnapshot(
  intents: readonly IntentRecord[],
  options: { snapshotId?: string; rules?: readonly RuleLine[]; dataMode?: 'demo' | 'real' } = {},
): Snapshot {
  return snapshotOf(
    [
      workspace({
        sourceId: 'local:alpha',
        remote: 'https://github.com/demo-real/alpha',
        spaces: [{ ...spaceRecord('default', [...intents]), rules: options.rules ?? [] }],
      }),
    ],
    { dataMode: options.dataMode ?? 'real', snapshotId: options.snapshotId ?? 'snap-u8' },
  );
}

/** A zero org-level cost summary (U5 shape in cents). */
export const NO_COST: CostCents = {
  totalCents: 0,
  excludedIntentCount: 0,
  hasCostEver: false,
  rows: [],
};

export interface DoorCalls {
  decisions: number;
  cost: number;
  governance: number;
  directory: number;
}

export interface DoorOptions {
  /** Timelines by intentKey (missing = no runs, no points). */
  readonly timelines?: ReadonlyMap<string, TimelineRead>;
  /** Builds a timeline on demand (synthetic scale). */
  readonly timelineOf?: (intentKey: string) => TimelineRead;
  readonly cost?: CostCents;
  readonly judgement?: JudgementLines;
  /**
   * U21 (C34): what the fake governance door's aidlcAdoption answers, without computing
   * anything (its snapshotId is replaced by the door's current one). Default an empty summary.
   */
  readonly adoption?: Pick<AidlcAdoptionSummary, 'plugins' | 'projects'>;
  readonly projects?: readonly ProjectListing[];
  /** The snapshot id each door claims (to imitate a door that answered from another one). */
  readonly snapshotIdOf?: () => string;
  /** Called after each door's await (to swap the snapshot in the middle of a request). */
  readonly afterAwait?: (door: keyof DoorCalls) => void;
}

export interface Doors {
  readonly decisions: DecisionsDoor;
  readonly cost: CostDoor;
  readonly governance: GovernanceDoor;
  readonly directory: DirectoryDoor;
  readonly calls: DoorCalls;
}

/** The project listing of the alpha project (U3 C11 shape). */
export const ALPHA_LISTING: ProjectListing = {
  projectKey: 'github.com/demo-real/alpha',
  label: 'alpha',
  orgKey: 'github.com/demo-real',
  orgName: 'demo-real',
  sources: [{ sourceId: 'local:alpha', kind: 'local' }],
};

export const EMPTY_JUDGEMENT: JudgementLines = {
  entries: [],
  projects: new Map(),
  states: new Uint8Array(0),
};

/** U4, U5, U6 and U3 doubles over the store (answers follow the options). */
export function doors(store: { get(): Snapshot }, options: DoorOptions = {}): Doors {
  const calls: DoorCalls = { decisions: 0, cost: 0, governance: 0, directory: 0 };
  const idOf = options.snapshotIdOf ?? (() => store.get().snapshotId);
  const built = new Map<string, TimelineRead>();
  const timelineOf = (key: string): TimelineRead | null => {
    const known = options.timelines?.get(key);
    if (known) return known;
    if (!options.timelineOf) return null;
    let t = built.get(key);
    if (!t) {
      t = options.timelineOf(key);
      built.set(key, t);
    }
    return t;
  };
  const after = (door: keyof DoorCalls): void => {
    calls[door] += 1;
    options.afterAwait?.(door);
  };
  return {
    calls,
    decisions: {
      async view() {
        const snapshotId = idOf();
        after('decisions');
        return { snapshotId, timeline: timelineOf };
      },
    },
    cost: {
      async summary() {
        const snapshotId = idOf();
        after('cost');
        return { summary: options.cost ?? NO_COST, view: { snapshot: { snapshotId } } };
      },
    },
    governance: {
      async view() {
        const snapshotId = idOf();
        after('governance');
        return { snapshot: { snapshotId }, judgement: options.judgement ?? EMPTY_JUDGEMENT };
      },
      // U21 (C34): answers immediately with the given summary (or an empty one) - no judgement
      // is computed in the double. The id follows the door, like view() above.
      async aidlcAdoption() {
        const snapshotId = idOf();
        after('governance');
        return { snapshotId, plugins: [], projects: [], ...(options.adoption ?? {}) };
      },
    },
    directory: {
      async listProjects() {
        after('directory');
        return [...(options.projects ?? [ALPHA_LISTING])];
      },
    },
  };
}

export interface U8Double {
  readonly store: ReturnType<typeof mutableStore>;
  readonly reports: ReportsAnalytics;
  readonly doors: Doors;
  readonly log: MemoryLog;
}

/** ReportsAnalytics over the doubles (time zone and clock injected). */
export function u8Double(
  snapshot: Snapshot,
  options: DoorOptions & {
    timeZone?: string;
    now?: number;
    reportPeriod?: { from: string; to: string } | null;
  } = {},
): U8Double {
  const store = mutableStore(snapshot);
  const log = memoryLogger('debug');
  const d = doors(store, options);
  const reports = new ReportsAnalytics({
    store,
    decisions: d.decisions,
    cost: d.cost,
    governance: d.governance,
    directory: d.directory,
    reportPeriod: Promise.resolve(options.reportPeriod === undefined ? null : options.reportPeriod),
    timeZone: options.timeZone ?? 'UTC',
    logger: log.logger,
    now: () => options.now ?? NOW,
  });
  return { store, reports, doors: d, log };
}

/** A Fastify app with the U8 routes over the doubles. */
export async function u8DoubleApp(setup: U8Double): Promise<FastifyInstance> {
  return createApp({
    port: 4780,
    logger: setup.log.logger,
    routes: [{ plugin: u8Routes, options: { reports: setup.reports, logger: setup.log.logger } }],
  });
}

export interface U8App {
  readonly app: FastifyInstance;
  readonly store: ReturnType<typeof mutableStore>;
  readonly double: SettingsDouble;
  readonly u3: U3Unit;
  readonly u4: U4Unit;
  readonly u5: U5Unit;
  readonly u6: U6Unit;
  readonly u8: U8Unit;
  cleanup(): Promise<void>;
}

/** The real U1, U3, U4, U5, U6 and U8 routes over one snapshot (HTTP through inject). */
export async function u8App(
  snapshot: Snapshot,
  options: {
    timeZone?: string;
    now?: number;
    reportPeriod?: { from: string; to: string } | null;
    appRoot?: string;
    level?: string;
  } = {},
): Promise<U8App> {
  const double = await openSettingsDouble({
    dataMode: snapshot.dataMode,
    level: options.level ?? 'info',
  });
  const store = mutableStore(snapshot);
  const logger = double.log.logger;
  const timeZone = options.timeZone ?? 'UTC';
  const now = (): number => options.now ?? NOW;
  const appRoot = options.appRoot ?? APP_ROOT;
  const u3 = createU3({ store, settings: double.settings, appRoot, logger });
  const u4 = createU4({ store, directory: u3.directory, logger, timeZone });
  const u5 = createU5({ store, directory: u3.directory, logger, timeZone, now });
  const u6 = createU6({
    store,
    settings: double.settings,
    directory: u3.directory,
    logger,
    env: {},
    appRoot,
    now,
  });
  const u8 = createU8({
    store,
    decisions: u4.runtime.index,
    cost: u5.ledger,
    governance: u6.governance,
    directory: u3.directory,
    reportPeriod: Promise.resolve(
      options.reportPeriod === undefined ? SAMPLE_PERIOD : options.reportPeriod,
    ),
    timeZone: u5.ledger.timeZone,
    logger,
    now,
  });
  const app = await createApp({
    port: 4780,
    logger,
    routes: [
      { plugin: u1Routes, options: { store, appVersion: '0.1.0' } },
      u3.routes,
      u4.routes,
      u5.routes,
      u6.routes,
      u8.routes,
    ],
  });
  return {
    app,
    store,
    double,
    u3,
    u4,
    u5,
    u6,
    u8,
    cleanup: async () => {
      await app.close();
      double.cleanup();
    },
  };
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
  method: 'GET' | 'POST' = 'GET',
): Promise<Answer> {
  const res = await app.inject({
    method,
    url,
    headers: { host: HOST, ...(method === 'POST' ? { origin: `http://${HOST}` } : {}) },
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
    headers: res.headers,
  };
}

/** The sample snapshot read like the app does (without this repository). */
export const sampleSnapshot = (): Promise<Snapshot> => demoSnapshot('demo');

/** A human approval point (letter A) at `occurredAt`. */
export const humanApproval = (eventId: string, occurredAt: string, stage = 'intent-capture') =>
  event({
    eventId,
    occurredAt,
    stage,
    kind: 'approved',
    subkind: 'gate',
    letter: 'A',
  });

/** Every key of an object tree (to check that no person field travels, NFR2.44). */
export function keysOf(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) for (const v of value) keysOf(v, out);
  else if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      out.add(k);
      keysOf(v, out);
    }
  }
  return out;
}

export type { DecisionEvent, StageRun };
