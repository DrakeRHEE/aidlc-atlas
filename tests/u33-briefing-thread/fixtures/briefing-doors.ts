// U33 test doubles (unit-test-instructions.md "모킹·시험 데이터"): the briefing doors as structural
// fakes over a real snapshot (the U32 anomaly-doors way) with call counts, an optional gate that
// holds the U4 view (a slow material door) and a hook after each await (a snapshot swap); the test
// model port that answers what a test sets - an output, a failure code, a thrown error or no
// answer at all - and records every call; a fake clock whose timers run on advance(); and a
// service over all of them with a memory logger. Every value is made up.
import type { AnomalyList, DataMode, StageRun } from '../../../src/shared/contracts/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { fakeOutputOf } from '../../../src/server/u11-briefing/briefing/fake-port.ts';
import type { BriefingDoors } from '../../../src/server/u11-briefing/briefing/materials.ts';
import type { BriefingPeopleDoor } from '../../../src/server/u11-briefing/briefing/people-door.ts';
import {
  FAKE_MODEL_CONFIG,
  type BriefingGenerateInput,
  type BriefingGenerateResult,
  type BriefingModelConfig,
  type BriefingModelPort,
} from '../../../src/server/u11-briefing/briefing/port.ts';
import {
  BriefingService,
  type BriefingClock,
  type BriefingDiskCache,
  type TimerHandle,
} from '../../../src/server/u11-briefing/briefing/service.ts';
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
export const ORIGIN = 'http://127.0.0.1:4790';
export const PROJECT = 'github.com/demo-u33/alpha';
export const SPACE_KEY = `${PROJECT}/default`;
export const OPEN = `${SPACE_KEY}/261002-open`;
export const DONE = `${SPACE_KEY}/261001-done`;
export const SAMPLE_AS_OF = '2026-11-04T09:30:00Z';

/** A made-up snapshot: one complete and one in-flight intent in one space. */
export function briefingSnapshot(
  options: { snapshotId?: string; dataMode?: DataMode; readAt?: string } = {},
): Snapshot {
  const space = spaceRecord('default', [
    intentRecord({ slug: 'done', dirName: '261001-done', status: 'complete', currentStage: null }),
    intentRecord({ slug: 'open', dirName: '261002-open', currentStage: 'requirements-analysis' }),
  ]);
  const snapshot = snapshotOf(
    [workspace({ sourceId: 'local:alpha', remote: `https://${PROJECT}`, spaces: [space] })],
    { dataMode: options.dataMode ?? 'demo', snapshotId: options.snapshotId ?? 'snap-u33' },
  );
  return Object.freeze({ ...snapshot, readAt: options.readAt ?? '2026-11-04T10:20:00.000Z' });
}

export const restamp = (s: Snapshot, snapshotId: string, readAt?: string): Snapshot =>
  Object.freeze({ ...s, snapshotId, ...(readAt ? { readAt } : {}) });

export type DoorName =
  | 'decisions'
  | 'directory'
  | 'progress'
  | 'cost'
  | 'governance'
  | 'trace'
  | 'value'
  | 'anomalies'
  | 'people';

export interface DoorOptions {
  readonly runs?: readonly StageRun[];
  readonly waitHours?: Readonly<Record<string, number>>;
  readonly cents?: Readonly<Record<string, number | null>>;
  readonly anomalyList?: (scope: { kind: string; key: string }) => AnomalyList;
  /** Holds every U4 view until released (a slow material door). */
  readonly gate?: Promise<void>;
  /** Called after each door's await (to swap the snapshot in the middle of a request). */
  readonly afterAwait?: (door: DoorName) => void;
  /** Recorded asOf of each anomaly call. */
  readonly anomalyAsOf?: string[];
  /** U34: the people door (default: no people, mapping version 1, the current snapshot). */
  readonly people?: BriefingPeopleDoor;
}

export type DoorCalls = Record<DoorName, number>;

/** Runs of an intent whose approved wait is `hours` (a closed wait inside an approved run). */
function runsOf(intentKey: string, hours: number): StageRun[] {
  const start = Date.parse('2026-10-20T00:00:00.000Z');
  const iso = (ms: number) => new Date(ms).toISOString();
  return [
    run({
      stageRunId: `${intentKey}#r1`,
      intentKey,
      stage: 'intent-capture',
      startedAt: iso(start),
      completedAt: iso(start + (hours + 2) * 3_600_000),
      outcome: 'approved',
      waitIntervals: [
        {
          start: iso(start + 3_600_000),
          end: iso(start + (hours + 1) * 3_600_000),
          closedBy: 'e1',
        },
      ],
    }),
    run({
      stageRunId: `${intentKey}#open`,
      intentKey,
      stage: 'requirements-analysis',
      startedAt: '2026-11-03T00:00:00.000Z',
      completedAt: null,
      outcome: 'in-progress',
    }),
  ];
}

export function emptyAnomalies(scope: { kind: string; key: string }): AnomalyList {
  return {
    scope: { kind: scope.kind as 'space', key: scope.key },
    items: [],
    total: 0,
    counts: { high: 0, medium: 0, low: 0 },
    readState: 'complete',
  };
}

export function briefingDoors(
  store: { get(): Snapshot },
  options: DoorOptions = {},
): { doors: BriefingDoors; calls: DoorCalls } {
  const calls: DoorCalls = {
    decisions: 0,
    directory: 0,
    progress: 0,
    cost: 0,
    governance: 0,
    trace: 0,
    value: 0,
    anomalies: 0,
    people: 0,
  };
  const after = (door: DoorName): void => {
    calls[door] += 1;
    options.afterAwait?.(door);
  };
  const snap = () => ({ snapshotId: store.get().snapshotId });
  const doors: BriefingDoors = {
    decisions: {
      async view() {
        const snapshotId = store.get().snapshotId;
        if (options.gate) await options.gate;
        after('decisions');
        return {
          snapshotId,
          timeline: (intentKey: string) => {
            const runs =
              options.runs?.filter((r) => r.intentKey === intentKey) ??
              runsOf(intentKey, options.waitHours?.[intentKey] ?? 5);
            return {
              runs,
              events: [
                event({
                  eventId: `${intentKey}#e1`,
                  occurredAt: '2026-10-21T00:00:00.000Z',
                  letter: 'A',
                  kind: 'approved',
                  subkind: 'gate',
                }),
                event({
                  eventId: `${intentKey}#e2`,
                  occurredAt: '2026-10-21T01:00:00.000Z',
                  letter: 'R',
                  kind: 'changes-requested',
                  subkind: 'gate',
                }),
              ],
            };
          },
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
          projectKey: i.projectKey,
          label: i.label,
          status: i.status,
          currentStage: i.currentStage,
        }));
      },
    },
    progress: (_snapshot, keys) => {
      calls.progress += 1;
      return keys.map((intentKey) => ({ intentKey, doneStages: 2, totalStages: 6 }));
    },
    cost: {
      async intentCosts(keys) {
        const snapshot = snap();
        after('cost');
        return {
          items: keys.map((intentKey) => {
            const cents = options.cents?.[intentKey] ?? 476;
            return {
              intentKey,
              cents,
              hasUnpriced: false,
              noInfoReason: cents === null ? 'no-cost-record' : null,
            };
          }),
          view: { snapshot },
        };
      },
    },
    governance: {
      async projectVersions() {
        const snapshot = snap();
        after('governance');
        return { data: [{ isOlder: false }], snapshot };
      },
      async documents() {
        const snapshot = snap();
        after('governance');
        return { data: [{ unresolvedLinks: 1 }], snapshot };
      },
    },
    trace: {
      async list() {
        const snapshot = snap();
        after('trace');
        return {
          rows: store.get().intents.map((i) => ({
            intentKey: i.intentKey,
            hasTrace: true,
            brokenCount: 0,
            traceState: 'traced',
            topFr: { numerator: 2, denominator: 3 },
          })),
          snapshot,
        };
      },
    },
    value: {
      async insights() {
        const snapshot = snap();
        after('value');
        return {
          data: {
            leverage: { available: true, humanHours: 4, totalHours: 12, multiplier: 3 },
            assurance: { items: [{ available: true, pct: 50 }, { available: false }] },
          },
          snapshot,
        };
      },
    },
    anomalies: {
      async anomalies(scope, opts) {
        const snapshot = snap();
        options.anomalyAsOf?.push(opts?.asOf ?? '');
        after('anomalies');
        const list = options.anomalyList ?? emptyAnomalies;
        return { data: list(scope as { kind: string; key: string }), snapshot };
      },
    },
    // U34: the people door - the test's own, or no people of the current snapshot.
    async people() {
      const answer = options.people
        ? await options.people()
        : { snapshotId: store.get().snapshotId, mappingVersion: 1, people: [], clones: [] };
      after('people');
      return answer;
    },
  };
  return { doors, calls };
}

/** One scripted answer of the test port. */
export type PortScript =
  | { readonly kind: 'output'; readonly output?: unknown }
  | {
      readonly kind: 'fail';
      readonly code: 'refusal' | 'timeout' | 'credentials' | 'service-error';
    }
  | { readonly kind: 'throw' }
  | { readonly kind: 'hang' }
  | { readonly kind: 'wait'; readonly until: Promise<void>; readonly output?: unknown };

export interface TestPort extends BriefingModelPort {
  readonly calls: BriefingGenerateInput[];
  readonly finished: { count: number };
  script: PortScript[];
}

/** The test port: the next script entry (default: a valid output made from the pack). */
export function testPort(script: PortScript[] = []): TestPort {
  const calls: BriefingGenerateInput[] = [];
  const finished = { count: 0 };
  const valid = (input: BriefingGenerateInput, output?: unknown): BriefingGenerateResult => ({
    ok: true,
    output: output ?? fakeOutputOf(input.pack, input.lang),
    usage: { inputTokens: 100, outputTokens: 40 },
    stopReason: 'end_turn',
  });
  const port: TestPort = {
    calls,
    finished,
    script,
    async generate(input) {
      calls.push(input);
      const next = port.script.shift() ?? { kind: 'output' };
      try {
        if (next.kind === 'hang') return await new Promise<BriefingGenerateResult>(() => undefined);
        if (next.kind === 'throw') throw new TypeError(`port failed ${input.pack.scope.label}`);
        if (next.kind === 'fail') return { ok: false, code: next.code, errorName: 'FakeError' };
        if (next.kind === 'wait') {
          await next.until;
          return valid(input, next.output);
        }
        return valid(input, next.output);
      } finally {
        finished.count += 1;
      }
    },
    async describeRecipient() {
      return { crossRegion: false };
    },
  };
  return port;
}

export interface FakeClock extends BriefingClock {
  advance(ms: number): void;
  readonly pending: () => number;
  set(ms: number): void;
}

/** Timers run only on advance(); defer runs on setImmediate (after the answer). */
export function fakeClock(start = Date.parse('2026-11-04T10:30:00.000Z')): FakeClock {
  let now = start;
  const timers = new Set<{ at: number; fn: () => void }>();
  return {
    now: () => now,
    setTimer: (fn, ms) => {
      const timer = { at: now + ms, fn, unref: () => undefined };
      timers.add(timer);
      return timer as TimerHandle;
    },
    clearTimer: (handle) => {
      timers.delete(handle as unknown as { at: number; fn: () => void });
    },
    defer: (fn) => {
      setImmediate(fn);
    },
    advance(ms) {
      now += ms;
      for (const timer of [...timers].sort((a, b) => a.at - b.at)) {
        if (timer.at <= now && timers.has(timer)) {
          timers.delete(timer);
          timer.fn();
        }
      }
    },
    pending: () => timers.size,
    set(ms) {
      now = ms;
    },
  };
}

export interface BriefingSetup {
  readonly store: ReturnType<typeof mutableStore>;
  readonly service: BriefingService;
  readonly calls: DoorCalls;
  readonly port: TestPort;
  readonly clock: FakeClock;
  readonly log: MemoryLog;
}

export function briefingSetup(
  options: DoorOptions & {
    snapshot?: Snapshot;
    enabled?: boolean | ((mode: DataMode) => boolean);
    disk?: BriefingDiskCache | null;
    port?: TestPort;
    model?: BriefingModelConfig;
    clock?: FakeClock;
    sampleAsOf?: string | null;
    log?: MemoryLog;
  } = {},
): BriefingSetup {
  const store = mutableStore(options.snapshot ?? briefingSnapshot());
  const log = options.log ?? memoryLogger('debug');
  const { doors, calls } = briefingDoors(store, options);
  const port = options.port ?? testPort();
  const clock = options.clock ?? fakeClock();
  const enabled = options.enabled ?? true;
  const service = new BriefingService({
    store,
    doors,
    sampleAsOf: Promise.resolve(
      options.sampleAsOf === undefined ? SAMPLE_AS_OF : options.sampleAsOf,
    ),
    port,
    model: options.model ?? FAKE_MODEL_CONFIG,
    enabledFor: typeof enabled === 'function' ? enabled : () => enabled,
    disk: options.disk ?? null,
    logger: log.logger,
    clock,
  });
  return { store, service, calls, port, clock, log };
}

/** Lets the deferred port call run and its answer settle. */
export async function settle(times = 3): Promise<void> {
  for (let i = 0; i < times; i += 1) await new Promise((resolve) => setImmediate(resolve));
}

export const spaceScope = { kind: 'space', key: SPACE_KEY } as const;
export const intentScope = { kind: 'intent', key: OPEN } as const;
