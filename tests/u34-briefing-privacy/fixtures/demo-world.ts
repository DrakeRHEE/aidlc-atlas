// U34 demo world (nfr-design/security-design.md section 7, review R-09; unit-test-instructions.md
// "시험 틀"): the repository's demo workspaces read like the app does, the real U3, U4, U5 and U9
// doors and the real U32 anomaly service over them, the people door made from the demo mapping and
// U3 resolvePeople (behind guardPeopleDoor), the U33 disk cache in the settings double's temporary
// app data folder (U2 tmp-data-dir.ts; cleanup() removes it), the U33 test port (it keeps every
// request) and a memory log. The U6 and U10 doors are small number-only stand-ins.
//   - The briefing service reads a copy of the demo snapshot marked real (same snapshot id), so
//     its results go to the real slot and the disk cache; the earlier units keep reading the demo
//     store, so the demo mapping and the lane names stay as in sample mode.
//   - rawTexts: every distinct record text of 10 characters or more in the demo data - decision
//     events' question, answer and feedback texts and finding notes, and the deferred-backlog memo
//     cells - plus made-up ones (decision events of one intent) up to 20 in all.
// Every value the fixture adds is made up; the demo data is not changed.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  UNRESOLVED_PERSON_PREFIX,
  type DecisionEvent,
} from '../../../src/shared/contracts/index.ts';
import { createBriefingCacheStore } from '../../../src/server/app-settings/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { intentProgressRows } from '../../../src/server/u3-hierarchy-people/directory/progress.ts';
import { loadDemoMapping } from '../../../src/server/u3-hierarchy-people/people/mapping-store.ts';
import {
  resolvePeople,
  type PeopleIndex,
} from '../../../src/server/u3-hierarchy-people/people/resolve.ts';
import { createU3 } from '../../../src/server/u3-hierarchy-people/register.ts';
import { createU4 } from '../../../src/server/u4-decisions-time/register.ts';
import { createU5 } from '../../../src/server/u5-cost/register.ts';
import { loadAnomalyAsOf } from '../../../src/server/u7-demo/index.ts';
import { createU9, type U9Unit } from '../../../src/server/u9-traceability/register.ts';
import { AnomalyService } from '../../../src/server/u11-briefing/anomalies/service.ts';
import type { BriefingDoors } from '../../../src/server/u11-briefing/briefing/materials.ts';
import { guardPeopleDoor } from '../../../src/server/u11-briefing/briefing/people-door.ts';
import { FAKE_MODEL_CONFIG } from '../../../src/server/u11-briefing/briefing/port.ts';
import { BriefingService } from '../../../src/server/u11-briefing/briefing/service.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { demoSnapshot } from '../../u3-hierarchy-people/fixtures/app.ts';
import {
  openSettingsDouble,
  type SettingsDouble,
} from '../../u3-hierarchy-people/fixtures/settings-double.ts';
import { mutableStore } from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import { testPort, type TestPort } from '../../u33-briefing-thread/fixtures/briefing-doors.ts';

/** The record texts the fixture adds to one intent's decision events (made up, 10+ characters). */
export const MADE_UP_TEXTS: readonly string[] = Array.from(
  { length: 20 },
  (_, i) => `지어낸 원문 표본 ${i + 1}: 내부 결정 내용을 적은 문장 zq${i}x`,
);

export interface DemoWorld {
  /** The briefing service's store (the demo snapshot marked real). */
  readonly store: ReturnType<typeof mutableStore>;
  readonly service: BriefingService;
  readonly port: TestPort;
  readonly log: MemoryLog;
  readonly double: SettingsDouble;
  readonly people: PeopleIndex;
  readonly spaceKeys: readonly string[];
  readonly intentKeys: readonly string[];
  /** Distinct record texts of 10+ characters: from the demo data and made up. */
  readonly rawTexts: { readonly demo: readonly string[]; readonly madeUp: readonly string[] };
  /** U4 lane names of the human decision events (the third known-name source, BR346.1). */
  readonly laneNames: readonly string[];
  /** The app data folder of the disk cache. */
  readonly dataDir: string;
  cleanup(): Promise<void>;
}

const longEnough = (text: string | null | undefined): text is string =>
  typeof text === 'string' && Array.from(text.trim()).length >= 10;

/** The memo cells (second column) of the demo deferred-backlog tables. */
function backlogMemos(): string[] {
  const file = join(
    APP_ROOT,
    'demo/workspaces/orders/aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md',
  );
  const out: string[] = [];
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 4 || cells[1] === '항목' || /^-+$/.test(cells[1] ?? '')) continue;
    out.push(cells[2]!);
  }
  return out;
}

const textsOf = (e: DecisionEvent): (string | null)[] => [
  e.questionText,
  e.answerText,
  e.feedback,
  ...e.findingDispositions.map((d) => d.note),
];

export async function demoWorld(): Promise<DemoWorld> {
  const snapshot = await demoSnapshot('demo');
  const double = await openSettingsDouble({ dataMode: 'demo', level: 'info' });
  const demoStore = mutableStore(snapshot);
  const unitLog = double.log.logger;
  const u3 = createU3({
    store: demoStore,
    settings: double.settings,
    appRoot: APP_ROOT,
    logger: unitLog,
  });
  const units = { store: demoStore, directory: u3.directory, logger: unitLog };
  const u4 = createU4({ ...units, timeZone: 'UTC' });
  const u5 = createU5({ ...units, timeZone: 'UTC' });
  const u9: U9Unit = createU9({ store: demoStore, directory: u3.directory, logger: unitLog });
  const anomalies = new AnomalyService({
    store: demoStore,
    directory: u3.directory,
    decisions: u4.runtime.index,
    cost: u5.ledger,
    trace: u9.index,
    sampleAsOf: loadAnomalyAsOf(APP_ROOT, unitLog),
    logger: unitLog,
  });
  const people = resolvePeople(snapshot, (await loadDemoMapping(APP_ROOT)).mapping);
  const intentKeys = snapshot.intents.map((i) => i.intentKey);
  const spaceKeys = [...new Set(snapshot.intents.map((i) => i.spaceKey))];
  const target = intentKeys[0]!;
  const view0 = await u4.runtime.index.view();
  const demoTexts = new Set<string>();
  const laneNames = new Set<string>();
  for (const key of intentKeys) {
    for (const e of view0.timeline(key)?.events ?? []) {
      for (const t of textsOf(e)) if (longEnough(t)) demoTexts.add(t.trim());
      if (e.actorKind === 'human' && !e.personKey.startsWith(UNRESOLVED_PERSON_PREFIX)) {
        laneNames.add(e.displayName);
      }
    }
  }
  for (const memo of backlogMemos()) if (longEnough(memo)) demoTexts.add(memo);
  const madeUp = MADE_UP_TEXTS.slice(0, Math.max(0, 20 - demoTexts.size));
  const madeUpEvents = (base: DecisionEvent | undefined): DecisionEvent[] =>
    base === undefined
      ? []
      : madeUp.map((text, i) => ({
          ...base,
          eventId: `${base.eventId}#made-up-${i}`,
          kind: 'question',
          subkind: null,
          letter: null,
          questionText: text,
          answerText: `${text} (답)`,
          feedback: `${text} (피드백)`,
        }));
  const log = memoryLogger('debug');
  const store = mutableStore(Object.freeze({ ...snapshot, dataMode: 'real' }) as Snapshot);
  const idOf = () => demoStore.get().snapshotId;
  const doors: BriefingDoors = {
    directory: u3.directory,
    decisions: {
      async view() {
        const v = await u4.runtime.index.view();
        return {
          snapshotId: v.snapshotId,
          timeline: (key: string) => {
            const t = v.timeline(key);
            if (t === null || key !== target) return t;
            return { runs: t.runs, events: [...t.events, ...madeUpEvents(t.events[0])] };
          },
        };
      },
    },
    progress: intentProgressRows,
    cost: u5.ledger,
    governance: {
      async projectVersions() {
        return { data: [{ isOlder: false }], snapshot: { snapshotId: idOf() } };
      },
      async documents() {
        return { data: [{ unresolvedLinks: 0 }], snapshot: { snapshotId: idOf() } };
      },
    },
    trace: u9.index,
    value: {
      async insights() {
        return {
          data: { leverage: { available: false }, assurance: { items: [] } },
          snapshot: { snapshotId: idOf() },
        };
      },
    },
    anomalies,
    people: guardPeopleDoor(async () => ({
      snapshotId: idOf(),
      mappingVersion: 1,
      people: people.people,
      clones: people.attributions,
    })),
  };
  const port = testPort();
  const service = new BriefingService({
    store,
    doors,
    sampleAsOf: Promise.resolve(null),
    port,
    model: FAKE_MODEL_CONFIG,
    enabledFor: () => true,
    disk: createBriefingCacheStore({ dataDir: double.dataDir, logger: log.logger }),
    logger: log.logger,
  });
  return {
    store,
    service,
    port,
    log,
    double,
    people,
    spaceKeys,
    intentKeys,
    rawTexts: { demo: [...demoTexts], madeUp },
    laneNames: [...laneNames],
    dataDir: double.dataDir,
    cleanup: async () => {
      await service.close();
      await u9.close();
      double.cleanup();
    },
  };
}
