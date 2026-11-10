// U12 scale data (performance-design.md section 6, NFR1.21, NFR1.22, NFR1.27): made in memory
// with a fixed seed and never written to the repository (project.md, NFR4.21). Per intent 20
// stage runs and 50 decision events in C5 shape (2,000 intents = 40,000 runs and 100,000
// events), spread over the eight weeks before NOW: 5% long runs (2-10 days), 2% open runs, 3%
// skipped and 3% sent back for changes; questions and answers, person gate approvals (mapping,
// git and unresolved people), automatic approvals, change requests, plan approvals and AI
// reviews. 70% of the runs carry a stage cost (5% of those unpriced). All values are made up.
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import { createPeriod } from '../../../src/server/u5-cost/ledger/period.ts';
import {
  weekRanges,
  weeklyCents,
  type WeeklyView,
} from '../../../src/server/u5-cost/ledger/weekly.ts';
import type { StageCost } from '../../../src/server/u5-cost/ledger/stage-costs.ts';
import type { HeroDoorOptions } from './hero-doors.ts';
import { event, HOUR, NOW, run, TZ } from './hero-doors.ts';
import { seeded } from '../../u5-cost/fixtures/synth-cost.ts';

const DAY = 24 * HOUR;
/** The default spread: the eight hero weeks. */
const DEFAULT_WEEKS = 8;
const WEEK_MS = 7 * DAY;
const RUNS_PER_INTENT = 20;
const EVENTS_PER_INTENT = 50;
const STAGES = ['intent-capture', 'requirements-analysis', 'user-stories', 'code-generation'];

export interface HeroWorld {
  readonly intents: number;
  readonly runs: readonly StageRun[];
  readonly events: readonly DecisionEvent[];
  /** Stage costs by intentKey (oldest completion first), as the U5 bundle holds them. */
  readonly costs: ReadonlyMap<string, readonly Pick<StageCost, 'completedAt' | 'costCents'>[]>;
  readonly intentKeys: readonly string[];
}

const iso = (ms: number): string => new Date(ms).toISOString();

type Person = Pick<DecisionEvent, 'personKey' | 'personId' | 'personBasis' | 'displayName'>;

function personOf(rand: () => number, n: number): Person {
  const r = rand();
  if (r < 0.7) {
    const id = `p-${String(n % 97).padStart(12, '0')}`;
    return { personKey: id, personId: id, personBasis: 'mapping', displayName: `Person ${n % 97}` };
  }
  if (r < 0.8) {
    const id = `p-g${String(n % 13).padStart(11, '0')}`;
    return { personKey: id, personId: id, personBasis: 'git', displayName: `Git person ${n % 13}` };
  }
  return {
    personKey: `unresolved:c0ffee${String(n % 31).padStart(6, '0')}`,
    personId: null,
    personBasis: 'unresolved',
    displayName: '미확인',
  };
}

function runOf(rand: () => number, intentKey: string, i: number, windowMs: number): StageRun {
  const start = NOW - windowMs + Math.floor(rand() * (windowMs - 2 * HOUR));
  const kind = rand();
  const long = kind < 0.05;
  const open = kind >= 0.05 && kind < 0.07;
  const length = long ? (2 + rand() * 8) * DAY : (1 + rand() * 7) * HOUR;
  const end = Math.min(start + length, NOW - 1);
  const outcome: StageRun['outcome'] = open
    ? 'awaiting-approval'
    : kind < 0.1
      ? 'skipped'
      : kind < 0.13
        ? 'revising'
        : 'approved';
  const stage = STAGES[i % STAGES.length] as string;
  const waitStart = start + (end - start) * 0.7;
  return run({
    stageRunId: `${intentKey}#${stage}#${i}`,
    intentKey,
    stage,
    startedAt: iso(start),
    completedAt: open ? null : iso(end),
    outcome,
    waitIntervals:
      rand() < 0.6 ? [{ start: iso(waitStart), end: open ? null : iso(end), closedBy: null }] : [],
  });
}

function eventsOf(rand: () => number, r: StageRun, n: number, count: number): DecisionEvent[] {
  const start = Date.parse(r.startedAt);
  const end = r.completedAt === null ? NOW - 1 : Date.parse(r.completedAt);
  const out: DecisionEvent[] = [];
  for (let k = 0; k < count; k += 1) {
    const t = iso(start + (end - start) * ((k + 1) / (count + 1)));
    const base = {
      eventId: `${r.stageRunId}:${k}`,
      intentKey: r.intentKey,
      stageRunId: r.stageRunId,
      stage: r.stage,
    };
    const pick = rand();
    const person = personOf(rand, n + k);
    if (pick < 0.25) {
      out.push(
        event({
          ...base,
          occurredAt: t,
          kind: 'question',
          subkind: null,
          letter: null,
          actorKind: 'agent',
          personKey: 'agent',
          personId: null,
          personBasis: null,
          displayName: 'agent',
        }),
      );
    } else if (pick < 0.5) out.push(event({ ...base, occurredAt: t, ...person }));
    else if (pick < 0.7) {
      out.push(
        event({
          ...base,
          occurredAt: t,
          kind: 'approved',
          subkind: 'gate',
          letter: 'A',
          ...person,
        }),
      );
    } else if (pick < 0.8) {
      out.push(
        event({
          ...base,
          occurredAt: t,
          kind: 'approved',
          subkind: 'autonomous',
          letter: 'A',
          actorKind: 'agent',
          personKey: 'agent',
          personId: null,
          personBasis: null,
          displayName: 'agent',
        }),
      );
    } else if (pick < 0.87) {
      out.push(
        event({
          ...base,
          occurredAt: t,
          kind: 'changes-requested',
          subkind: 'gate',
          letter: 'R',
          ...person,
        }),
      );
    } else if (pick < 0.93) {
      out.push(
        event({
          ...base,
          occurredAt: t,
          kind: 'approved',
          subkind: 'plan-approval',
          letter: 'A',
          ...person,
        }),
      );
    } else {
      out.push(
        event({
          ...base,
          occurredAt: t,
          kind: 'review',
          subkind: null,
          letter: 'RV',
          actorKind: 'ai-reviewer',
          personKey: 'ai:architecture-reviewer',
          personId: null,
          personBasis: null,
          displayName: 'architecture-reviewer',
          verdict: 'READY',
        }),
      );
    }
  }
  return out;
}

/**
 * The made-up world of `intents` intents (default 2,000), the same for the same seed, spread
 * over the `weeks` weeks before NOW (default 8 - every earlier call is unchanged). U25
 * (performance-design.md section 2): 16 spreads the same design size over the current and the
 * comparison window, so both are filled.
 */
export function heroWorld(intents = 2_000, seed = 12, weeks = DEFAULT_WEEKS): HeroWorld {
  const windowMs = weeks * WEEK_MS;
  const rand = seeded(seed);
  const runs: StageRun[] = [];
  const events: DecisionEvent[] = [];
  const costs = new Map<string, Pick<StageCost, 'completedAt' | 'costCents'>[]>();
  const intentKeys: string[] = [];
  for (let n = 0; n < intents; n += 1) {
    const intentKey = `github.com/demo-scale/p${n % 40}/default/26${String(n).padStart(4, '0')}-hero`;
    intentKeys.push(intentKey);
    const own: StageRun[] = [];
    for (let i = 0; i < RUNS_PER_INTENT; i += 1) own.push(runOf(rand, intentKey, i, windowMs));
    runs.push(...own);
    // 50 events over 20 runs: 3 for the first half, 2 for the second.
    const extra = EVENTS_PER_INTENT - 2 * RUNS_PER_INTENT;
    for (let i = 0; i < RUNS_PER_INTENT; i += 1) {
      events.push(...eventsOf(rand, own[i] as StageRun, n, i < extra ? 3 : 2));
    }
    const stageCosts = own
      .filter((r) => r.completedAt !== null && rand() < 0.7)
      .map((r) => ({
        completedAt: r.completedAt as string,
        costCents: rand() < 0.05 ? null : Math.floor(rand() * 900) + 10,
      }))
      .sort((a, b) => (a.completedAt < b.completedAt ? -1 : a.completedAt > b.completedAt ? 1 : 0));
    costs.set(intentKey, stageCosts);
  }
  return { intents, runs, events, costs, intentKeys };
}

/** Door options over the world: U4 arrays as they are, U5 weekly with the real weekly sums. */
export function worldDoors(world: HeroWorld): HeroDoorOptions {
  // Only stageCosts (completedAt, costCents) is read by weeklyCents.
  const byIntent = new Map([...world.costs].map(([k, stageCosts]) => [k, { stageCosts }]));
  const view: WeeklyView = {
    bundle: { byIntent: byIntent as unknown as WeeklyView['bundle']['byIntent'] },
    intents: world.intentKeys.map((intentKey) => ({ intentKey })),
  };
  return {
    runs: world.runs,
    events: world.events,
    hasCostEver: true,
    costOf: (weekStarts, lastDay) =>
      weeklyCents(
        view,
        weekRanges(weekStarts, lastDay),
        createPeriod({ timeZone: TZ, now: NOW }).range(null, null),
      ),
  };
}
