// U33 perf world (performance-design.md section 5): the U32 anomalyWorld (2,000 intents, 200
// spaces, untouched) with briefing doors over the same specs - a U4 door whose timelines carry the
// world's runs and events (the U32 anomaly-doors timeline holds only a checklist), and U3, U5, U6,
// U9 and U10 doors - and a variant that puts the same 2,000 intents into one space (the worst
// space scope). The real U32 AnomalyService answers the anomalies. Every value is made up.
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { AnomalyService } from '../../../src/server/u11-briefing/anomalies/service.ts';
import type { BriefingDoors } from '../../../src/server/u11-briefing/briefing/materials.ts';
import type { BriefingPeopleDoor } from '../../../src/server/u11-briefing/briefing/people-door.ts';
import { doors as anomalyDoors } from '../../u32-anomalies/fixtures/anomaly-doors.ts';
import {
  AS_OF,
  anomalyWorld,
  type AnomalyWorld,
} from '../../u32-anomalies/fixtures/anomaly-world.ts';
import {
  intentRecord,
  mutableStore,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';

type Spec = AnomalyWorld['specs'][number];

export interface BriefingWorld {
  readonly store: ReturnType<typeof mutableStore>;
  readonly anomalies: AnomalyService;
  readonly doors: BriefingDoors;
  readonly spaceKeys: readonly string[];
  readonly intentKeys: readonly string[];
}

/** U34: the empty people door of the U33 worlds (no people, the current snapshot). */
const noPeople =
  (store: { get(): Snapshot }): BriefingPeopleDoor =>
  async () => ({ snapshotId: store.get().snapshotId, mappingVersion: 1, people: [], clones: [] });

/** The briefing doors over prepared specs (answers from memory, the U32 doors' way). */
function doorsOf(
  store: { get(): Snapshot },
  specs: readonly Spec[],
  anomalies: AnomalyService,
): BriefingDoors {
  const byKey = new Map(specs.map((s) => [s.intentKey, s]));
  const snap = () => ({ snapshotId: store.get().snapshotId });
  return {
    decisions: {
      async view() {
        return {
          snapshotId: store.get().snapshotId,
          timeline: (key: string) => {
            const spec = byKey.get(key);
            return spec ? { runs: spec.runs, events: spec.events } : null;
          },
        };
      },
    },
    directory: {
      async listIntents() {
        return store.get().intents.map((i) => ({
          intentKey: i.intentKey,
          spaceKey: i.spaceKey,
          projectKey: i.projectKey,
          label: i.label,
          status: i.status,
          currentStage: byKey.get(i.intentKey)?.inFlight ? 'open-stage' : null,
        }));
      },
    },
    progress: (_snapshot, keys) =>
      keys.map((intentKey) => ({ intentKey, doneStages: 19, totalStages: 20 })),
    cost: {
      async intentCosts(keys) {
        return {
          items: keys.map((intentKey) => {
            const cents = byKey.get(intentKey)?.cents ?? null;
            return {
              intentKey,
              cents,
              hasUnpriced: false,
              noInfoReason: cents === null ? 'no-cost-record' : null,
            };
          }),
          view: { snapshot: snap() },
        };
      },
    },
    governance: {
      async projectVersions() {
        return { data: [{ isOlder: false }], snapshot: snap() };
      },
      async documents() {
        return { data: [{ unresolvedLinks: 2 }], snapshot: snap() };
      },
    },
    trace: {
      async list() {
        return {
          rows: specs.map((s) => ({
            intentKey: s.intentKey,
            hasTrace: s.broken !== null,
            brokenCount: s.broken ?? 0,
            traceState: s.broken === null ? 'none' : 'traced',
            topFr: { numerator: 3, denominator: 4 },
          })),
          snapshot: snap(),
        };
      },
    },
    value: {
      async insights() {
        return {
          data: {
            leverage: { available: true, humanHours: 10, totalHours: 40, multiplier: 4 },
            assurance: { items: [{ available: true, pct: 80 }] },
          },
          snapshot: snap(),
        };
      },
    },
    anomalies,
    people: noPeople(store),
  };
}

/** The U32 world with briefing doors. */
export function briefingWorld(): BriefingWorld {
  const world = anomalyWorld();
  return {
    store: world.store,
    anomalies: world.service,
    doors: doorsOf(world.store, world.specs, world.service),
    spaceKeys: world.spaceKeys,
    intentKeys: world.specs.map((s) => s.intentKey),
  };
}

const SPACE = 'github.com/demo-scale/p0/s0';

/** The same 2,000 intents in one space (keys moved, runs and events moved with them). */
export function oneSpaceWorld(): BriefingWorld & { readonly spaceKey: string } {
  const base = anomalyWorld();
  const moved: Spec[] = base.specs.map((s) => {
    const intentKey = `${SPACE}/${s.dirName}`;
    const runs: StageRun[] = s.runs.map((r) => ({ ...r, intentKey }));
    const events: DecisionEvent[] = s.events.map((e) => ({ ...e, intentKey }));
    return { ...s, intentKey, spaceKey: SPACE, spaceName: 's0', runs, events };
  });
  const records = moved.map((x) =>
    intentRecord({
      slug: x.label,
      dirName: x.dirName,
      status: x.inFlight ? 'in-flight' : 'complete',
    }),
  );
  const store = mutableStore(
    snapshotOf(
      [
        workspace({
          sourceId: 'local:p0',
          remote: 'https://github.com/demo-scale/p0',
          spaces: [spaceRecord('s0', records)],
        }),
      ],
      { dataMode: 'demo', snapshotId: 'snap-one-space' },
    ),
  );
  const d = anomalyDoors(store, {
    runs: moved.flatMap((x) => x.runs),
    events: moved.flatMap((x) => x.events),
    costs: moved.map((x) => ({ intentKey: x.intentKey, cents: x.cents, hasUnpriced: false })),
    traceRows: moved.map((x) => ({
      intentKey: x.intentKey,
      hasTrace: x.broken !== null,
      brokenCount: x.broken ?? 0,
      traceState: x.broken === null ? 'none' : 'traced',
    })),
  });
  const anomalies = new AnomalyService({
    store,
    directory: d.directory,
    decisions: d.decisions,
    cost: d.cost,
    trace: d.trace,
    sampleAsOf: Promise.resolve(AS_OF),
  });
  return {
    store,
    anomalies,
    doors: doorsOf(store, moved, anomalies),
    spaceKeys: [SPACE],
    intentKeys: moved.map((s) => s.intentKey),
    spaceKey: SPACE,
  };
}

export { AS_OF };
