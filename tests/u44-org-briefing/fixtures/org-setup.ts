// U44 service setups (unit-test-instructions.md "가짜와 주입"): the U33 test doors over a real small
// snapshot with the org door the org scope needs - the anomaly door's `spaceStatuses`, answering
// one team status line per space of the current snapshot (counted per call) - and the briefing
// service over them: open (the U33 shape, `enabledFor`) or with the U36 controls (the simulation:
// sample data + the test-only switch, a valid consent, the U33 test port, a memory ledger whose
// writes a test can hold). Every value is made up; nothing leaves the process.
import type { DataMode, SpaceStatus } from '../../../src/shared/contracts/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import {
  DEFAULT_CONTROLS,
  type BriefingControlsValue,
} from '../../../src/server/u11-briefing/briefing/consent-rules.ts';
import type { BriefingDoors } from '../../../src/server/u11-briefing/briefing/materials.ts';
import { FAKE_MODEL_CONFIG } from '../../../src/server/u11-briefing/briefing/port.ts';
import {
  BriefingService,
  type BriefingDiskCache,
} from '../../../src/server/u11-briefing/briefing/service.ts';
import {
  DEFAULT_BRIEFING_SETTINGS,
  type BriefingSettingsValue,
} from '../../../src/server/u11-briefing/briefing/settings-rules.ts';
import { UsageLedger } from '../../../src/server/u11-briefing/briefing/usage-ledger.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { mutableStore } from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import {
  briefingDoors,
  briefingSnapshot,
  fakeClock,
  SAMPLE_AS_OF,
  testPort,
  type DoorCalls,
  type DoorOptions,
  type FakeClock,
  type TestPort,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import {
  consentOf,
  memorySections,
  PROFILE,
  type MemorySections,
} from '../../u36-briefing-controls/fixtures/controls-setup.ts';

export const ORG_SCOPE = { kind: 'org' } as const;

/** One team status line per space of the snapshot (counts from its intents, nothing blocked). */
function statusesOf(snapshot: Snapshot): SpaceStatus[] {
  return snapshot.spaces.map((space) => {
    const intents = snapshot.intents.filter((i) => i.spaceKey === space.spaceKey);
    return {
      spaceKey: space.spaceKey,
      label: space.name,
      counts: {
        inProgress: intents.filter((i) => i.status !== 'complete').length,
        completed: intents.filter((i) => i.status === 'complete').length,
        blocked: 0,
      },
      top: null,
      stale: false,
    };
  });
}

/** The U33 test doors with the org scope's `spaceStatuses` (its calls in `statuses.count`). */
export function orgDoors(store: { get(): Snapshot }, options: DoorOptions = {}) {
  const { doors, calls } = briefingDoors(store, options);
  const statuses = { count: 0 };
  const withOrg: BriefingDoors = {
    ...doors,
    anomalies: {
      anomalies: (scope, o) => doors.anomalies.anomalies(scope, o),
      async spaceStatuses() {
        const snapshot = store.get();
        statuses.count += 1;
        return {
          data: { items: statusesOf(snapshot) },
          snapshot: { snapshotId: snapshot.snapshotId },
        };
      },
    },
  };
  return { doors: withOrg, calls, statuses };
}

export interface OrgSetup {
  readonly store: ReturnType<typeof mutableStore>;
  readonly service: BriefingService;
  readonly calls: DoorCalls;
  readonly statuses: { count: number };
  readonly port: TestPort;
  readonly clock: FakeClock;
  readonly log: MemoryLog;
}

/** The open service (U33 shape: `enabledFor`, no controls) over the org doors. */
export function orgSetup(
  options: DoorOptions & {
    snapshot?: Snapshot;
    port?: TestPort;
    disk?: BriefingDiskCache | null;
    log?: MemoryLog;
  } = {},
): OrgSetup {
  const store = mutableStore(options.snapshot ?? briefingSnapshot());
  const log = options.log ?? memoryLogger('debug');
  const { doors, calls, statuses } = orgDoors(store, options);
  const port = options.port ?? testPort();
  const clock = fakeClock();
  const service = new BriefingService({
    store,
    doors,
    sampleAsOf: Promise.resolve(SAMPLE_AS_OF),
    port,
    model: FAKE_MODEL_CONFIG,
    enabledFor: () => true,
    disk: options.disk ?? null,
    logger: log.logger,
    clock,
  });
  return { store, service, calls, statuses, port, clock, log };
}

/** The service with the U36 controls (simulation by default) over the org doors. */
export async function orgControlled(
  options: DoorOptions & {
    dataMode?: DataMode;
    controls?: Partial<BriefingControlsValue>;
    sections?: MemorySections;
    port?: TestPort;
    log?: MemoryLog;
    samples?: string | null;
  } = {},
) {
  const store = mutableStore(briefingSnapshot({ dataMode: options.dataMode ?? 'demo' }));
  const log = options.log ?? memoryLogger('debug');
  const { doors, calls, statuses } = orgDoors(store, options);
  const port = options.port ?? testPort();
  const clock = fakeClock();
  const settings: BriefingSettingsValue = { ...DEFAULT_BRIEFING_SETTINGS, profileName: PROFILE };
  const controls: BriefingControlsValue = {
    ...DEFAULT_CONTROLS,
    enabled: true,
    consent: consentOf(settings),
    ...options.controls,
  };
  const sections = options.sections ?? memorySections();
  const ledger = await UsageLedger.open(sections, { now: () => clock.now(), logger: log.logger });
  const service = new BriefingService({
    store,
    doors,
    sampleAsOf: Promise.resolve(SAMPLE_AS_OF),
    port,
    model: FAKE_MODEL_CONFIG,
    real: { port: testPort(), settings: { current: () => settings } },
    controls: {
      fakeFlag: true,
      store: { current: () => controls },
      ledger,
      samples: Promise.resolve(options.samples ?? null),
    },
    disk: null,
    logger: log.logger,
    clock,
  });
  return { store, service, calls, statuses, port, clock, log, ledger, sections };
}
