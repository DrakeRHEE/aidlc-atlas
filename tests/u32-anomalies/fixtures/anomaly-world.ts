// U32 perf world (performance-design.md section 5): a fixed-seed organization of 2,000 intents -
// 20 projects x 10 spaces = 200 spaces (github.com/demo-scale/p<i>/s<j>) of 10 intents each,
// 60% in flight - with 20 stage runs and 50 decision events per intent, costs, trace rows and
// two "결정 필요" rows per space. The doors answer from prepared state (the U23 way); the
// snapshot is a real one built by the U1/U2 builders. The same specs also give the pure
// judgement's input directly (`factsOf`), for the judgement-only timing. U12 heroWorld is not
// touched. Every value is made up.
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import type { DecisionRow, IntentRecord } from '../../../src/server/record-reader/index.ts';
import type {
  AnomalyInput,
  IntentFacts,
  SpaceFacts,
} from '../../../src/server/u11-briefing/anomalies/detect.ts';
import { AnomalyService } from '../../../src/server/u11-briefing/anomalies/service.ts';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';
import {
  intentRecord,
  mutableStore,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import { event, run } from '../../u4-decisions-time/fixtures/time-inputs.ts';
import { doors } from './anomaly-doors.ts';

export const AS_OF = '2026-11-04T00:00:00Z';
const AS_OF_MS = Date.parse(AS_OF);
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const iso = (ms: number): string => new Date(ms).toISOString();

export const PROJECTS = 20;
export const SPACES_PER_PROJECT = 10;
export const INTENTS_PER_SPACE = 10;
const RUNS_PER_INTENT = 20;
const EVENTS_PER_INTENT = 50;

interface IntentSpec {
  readonly intentKey: string;
  readonly spaceKey: string;
  readonly spaceName: string;
  readonly dirName: string;
  readonly label: string;
  readonly inFlight: boolean;
  readonly runs: StageRun[];
  readonly events: DecisionEvent[];
  readonly cents: number | null;
  readonly broken: number | null;
}

export interface AnomalyWorld {
  readonly service: AnomalyService;
  readonly store: ReturnType<typeof mutableStore>;
  readonly specs: readonly IntentSpec[];
  readonly spaceKeys: readonly string[];
  readonly rows: ReadonlyMap<string, readonly DecisionRow[]>;
}

/** One intent's runs: 19 finished (2% with a long closed wait) and one open last run. */
function runsOf(key: string, random: () => number, inFlight: boolean): StageRun[] {
  const runs: StageRun[] = [];
  const base = AS_OF_MS - 40 * DAY;
  for (let i = 0; i < RUNS_PER_INTENT - 1; i += 1) {
    const start = base + i * DAY;
    const waitStart = start + 2 * HOUR;
    const wait = (random() < 0.02 ? 24 + random() * 72 : random() * 20) * HOUR;
    runs.push(
      run({
        stageRunId: `${key}#r${i}`,
        intentKey: key,
        stage: `stage-${i}`,
        startedAt: iso(start),
        completedAt: iso(waitStart + wait + HOUR),
        outcome: 'approved',
        waitIntervals: [
          { start: iso(waitStart), end: iso(waitStart + wait), closedBy: `${key}#e0` },
        ],
      }),
    );
  }
  const openSince = AS_OF_MS - random() * 10 * DAY;
  const waiting = inFlight && random() < 0.25;
  runs.push(
    run({
      stageRunId: `${key}#open`,
      intentKey: key,
      stage: 'open-stage',
      startedAt: iso(openSince),
      completedAt: inFlight ? null : iso(openSince + HOUR),
      outcome: waiting ? 'awaiting-approval' : inFlight ? 'in-progress' : 'approved',
      awaitingApprovalAt: waiting ? iso(openSince) : null,
    }),
  );
  return runs;
}

/** One intent's events: answers, plus R repeats (10%), unnamed approvals (5%), findings (5%). */
function eventsOf(key: string, random: () => number): DecisionEvent[] {
  const events: DecisionEvent[] = [];
  const at = (i: number) => iso(AS_OF_MS - 30 * DAY + i * HOUR);
  const repeats = random() < 0.1 ? 2 + Math.floor(random() * 2) : 0;
  const unnamed = random() < 0.05;
  const finding = random() < 0.05;
  for (let i = 0; i < EVENTS_PER_INTENT; i += 1) {
    const id = `${key}#e${i}`;
    if (i < repeats) {
      events.push(
        event({
          eventId: id,
          occurredAt: at(i),
          intentKey: key,
          stage: 'stage-3',
          letter: 'R',
          kind: 'changes-requested',
          subkind: 'gate',
        }),
      );
    } else if (i === 10 && unnamed) {
      events.push(
        event({
          eventId: id,
          occurredAt: at(i),
          intentKey: key,
          kind: 'approved',
          subkind: 'gate',
          letter: 'A',
          personId: null,
          personBasis: 'unresolved',
        }),
      );
    } else if (i === 11 && finding) {
      events.push(
        event({
          eventId: id,
          occurredAt: at(i),
          intentKey: key,
          kind: 'approved',
          subkind: 'gate',
          letter: 'A',
          findingDispositions: [
            {
              findingId: 'R-01',
              status: 'Fix requested',
              severity: 'Major',
              artifact: null,
              note: null,
            },
          ],
        }),
      );
    } else {
      events.push(
        event({ eventId: id, occurredAt: at(i), intentKey: key, stage: `stage-${i % 19}` }),
      );
    }
  }
  return events;
}

function specsOf(seed: number): IntentSpec[] {
  const random = makeRandom(seed);
  const specs: IntentSpec[] = [];
  for (let p = 0; p < PROJECTS; p += 1) {
    for (let s = 0; s < SPACES_PER_PROJECT; s += 1) {
      const spaceName = `s${s}`;
      const spaceKey = `github.com/demo-scale/p${p}/${spaceName}`;
      for (let n = 0; n < INTENTS_PER_SPACE; n += 1) {
        const dirName = `2610${String(n).padStart(2, '0')}-i${p}-${s}-${n}`;
        const intentKey = `${spaceKey}/${dirName}`;
        const inFlight = random() < 0.6;
        const costRoll = random();
        const traceRoll = random();
        specs.push({
          intentKey,
          spaceKey,
          spaceName,
          dirName,
          label: `i${p}-${s}-${n}`,
          inFlight,
          runs: runsOf(intentKey, random, inFlight),
          events: eventsOf(intentKey, random),
          cents:
            costRoll < 0.02
              ? null
              : costRoll < 0.05
                ? Math.round(3000 * (2 + random() * 3))
                : 1000 + Math.round(random() * 3000),
          broken: traceRoll < 0.1 ? 1 + Math.floor(random() * 12) : traceRoll < 0.2 ? null : 0,
        });
      }
    }
  }
  return specs;
}

const rowsOf = (spaceKey: string, spaceName: string): DecisionRow[] =>
  [1, 2].map((n) => ({
    rowKey: `demo-scale:aidlc/spaces/${spaceName}/knowledge/aidlc-shared/deferred-backlog.md#${spaceKey} 결정 ${n}`,
    title: `${spaceKey.slice(-6)} 결정 ${n}`,
    location: `aidlc/spaces/${spaceName}/knowledge/aidlc-shared/deferred-backlog.md#${n + 3}`,
  }));

/** The world, its snapshot and the real U32 service over the prepared doors. */
export function anomalyWorld(seed = 32): AnomalyWorld {
  const specs = specsOf(seed);
  const workspaces = [];
  const rows = new Map<string, DecisionRow[]>();
  for (let p = 0; p < PROJECTS; p += 1) {
    const spaces = [];
    for (let s = 0; s < SPACES_PER_PROJECT; s += 1) {
      const spaceKey = `github.com/demo-scale/p${p}/s${s}`;
      const records: IntentRecord[] = specs
        .filter((x) => x.spaceKey === spaceKey)
        .map((x) =>
          intentRecord({
            slug: x.label,
            dirName: x.dirName,
            status: x.inFlight ? 'in-flight' : 'complete',
          }),
        );
      const decisionRows = rowsOf(spaceKey, `s${s}`);
      rows.set(spaceKey, decisionRows);
      spaces.push({ ...spaceRecord(`s${s}`, records), decisionRows });
    }
    workspaces.push(
      workspace({ sourceId: `local:p${p}`, remote: `https://github.com/demo-scale/p${p}`, spaces }),
    );
  }
  const store = mutableStore(
    snapshotOf(workspaces, { dataMode: 'demo', snapshotId: 'snap-scale' }),
  );
  const d = doors(store, {
    runs: specs.flatMap((x) => x.runs),
    events: specs.flatMap((x) => x.events),
    costs: specs.map((x) => ({ intentKey: x.intentKey, cents: x.cents, hasUnpriced: false })),
    traceRows: specs.map((x) => ({
      intentKey: x.intentKey,
      hasTrace: x.broken !== null,
      brokenCount: x.broken ?? 0,
      traceState: x.broken === null ? 'none' : 'traced',
    })),
  });
  const service = new AnomalyService({
    store,
    directory: d.directory,
    decisions: d.decisions,
    cost: d.cost,
    trace: d.trace,
    sampleAsOf: Promise.resolve(AS_OF),
  });
  return { service, store, specs, spaceKeys: [...rows.keys()], rows };
}

/** The pure judgement's input of the first `intents` intents (and their spaces). */
export function factsOf(world: AnomalyWorld, intents: number): AnomalyInput {
  const chosen = world.specs.slice(0, intents);
  const facts: IntentFacts[] = chosen
    .filter((x) => x.inFlight)
    .map((x) => {
      const changes = x.events.filter((e) => e.letter === 'R').length;
      return {
        intentKey: x.intentKey,
        spaceKey: x.spaceKey,
        label: x.label,
        stateLocation: `aidlc/spaces/${x.spaceName}/intents/${x.dirName}/aidlc-state.md`,
        runs: x.runs.map((r) => ({
          stage: r.stage,
          unit: r.unit,
          startedAt: r.startedAt,
          completedAt: r.completedAt,
          awaitingApproval: r.completedAt === null && r.outcome === 'awaiting-approval',
          awaitingSince: r.awaitingApprovalAt,
          closedWaits: r.waitIntervals.flatMap((w) =>
            w.end === null ? [] : [{ start: w.start, end: w.end }],
          ),
        })),
        changeRequests: changes > 0 ? [{ stage: 'stage-3', unit: null, count: changes }] : [],
        unnamedApprovals: x.events.filter((e) => e.letter === 'A' && e.personBasis === 'unresolved')
          .length,
        findings: x.events.flatMap((e) =>
          e.findingDispositions.map((f) => ({
            stage: e.stage,
            unit: e.unit,
            findingId: f.findingId,
            status: f.status,
            severity: f.severity,
            occurredAt: e.occurredAt,
            eventId: e.eventId,
          })),
        ),
        costCents: x.cents,
        costHasUnpriced: false,
        brokenTraceLinks: x.broken,
      };
    });
  const spaceKeys = new Set(chosen.map((x) => x.spaceKey));
  const spaces: SpaceFacts[] = [...spaceKeys].map((spaceKey) => ({
    spaceKey,
    label: spaceKey.split('/').pop() ?? spaceKey,
    decisionRows: world.rows.get(spaceKey) ?? [],
  }));
  return { asOf: AS_OF, intents: facts, spaces };
}
