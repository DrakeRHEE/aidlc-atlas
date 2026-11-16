// U34 BriefingService (AC2.3.4; BR345.2, BR347.1-BR347.4; NFR2.343, NFR2.344, NFR2.347,
// NFR6.341, NFR6.343, NFR6.344; reliability-design.md sections 1-2): a model answer that names
// '사람 1' reaches the screen answer as the person's name while the port request, the cache file
// and the log lines hold the pseudonym only; the pseudonym tables are an LRU of 400 where a look-up
// is a use; the base name index is built once per (snapshotId, mappingVersion); an earlier
// briefing without its table keeps its pseudonyms with pseudonymsKept; a restarted service
// answers its cache entry with names; a failing people door is a 500 with only the error's name
// in the log and a moving one a 409, both without a port call, while the anomaly API answers 200.
// Every name, e-mail and text here is made up.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import { BRIEFINGS_DIR, createBriefingCacheStore } from '../../../src/server/app-settings/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { AnomalyService } from '../../../src/server/u11-briefing/anomalies/service.ts';
import { anomalyRoutes } from '../../../src/server/u11-briefing/anomalies/routes.ts';
import type { BriefingDoors } from '../../../src/server/u11-briefing/briefing/materials.ts';
import {
  guardPeopleDoor,
  type BriefingPeopleAnswer,
} from '../../../src/server/u11-briefing/briefing/people-door.ts';
import {
  FAKE_MODEL_CONFIG,
  type BriefingGenerateInput,
  type BriefingModelPort,
} from '../../../src/server/u11-briefing/briefing/port.ts';
import { briefingRoutes } from '../../../src/server/u11-briefing/briefing/routes.ts';
import {
  BriefingService,
  PSEUDONYM_TABLES_MAX,
  type BriefingDiskCache,
} from '../../../src/server/u11-briefing/briefing/service.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';
import { mutableStore } from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import { doors as anomalyDoors } from '../../u32-anomalies/fixtures/anomaly-doors.ts';
import { get, post } from '../../u33-briefing-thread/fixtures/briefing-app.ts';
import {
  briefingDoors,
  briefingSnapshot,
  event,
  fakeClock,
  intentScope,
  OPEN,
  restamp,
  SAMPLE_AS_OF,
  settle,
  SPACE_KEY,
  spaceScope,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';

const NAMES = ['홍길동', 'hong@example.invalid', 'p-hong', 'Ghost Writer', 'ghost@example.invalid'];

let tmp: TmpDataDir;
beforeEach(() => {
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
});
afterEach(() => tmp.cleanup());

const HONG_EVENTS: DecisionEvent[] = [1, 2, 3].map((n) =>
  event({
    eventId: `hong-${n}`,
    occurredAt: '2026-10-21T00:00:00.000Z',
    intentKey: OPEN,
    letter: 'A',
    kind: 'approved',
    subkind: 'gate',
    personKey: 'p-hong',
    personId: 'p-hong',
    displayName: '홍길동',
  }),
);

/** The U3 people of the made-up world (one mapped person, one unresolved Git author). */
const peopleOf =
  (store: { get(): Snapshot }, version: { n: number } = { n: 1 }) =>
  async (): Promise<BriefingPeopleAnswer> => ({
    snapshotId: store.get().snapshotId,
    mappingVersion: version.n,
    people: [{ personId: 'p-hong', displayName: '홍길동', emails: ['hong@example.invalid'] }],
    clones: [
      {
        cloneId: 'c-9',
        personId: null,
        gitAuthors: [{ name: 'Ghost Writer', email: 'ghost@example.invalid' }],
      },
    ],
  });

/** A port that names the pack's first person fact in every sentence (its label and value). */
function namingPort(): BriefingModelPort & { calls: BriefingGenerateInput[] } {
  const calls: BriefingGenerateInput[] = [];
  return {
    calls,
    async generate(input) {
      calls.push(input);
      const fact =
        input.pack.facts.find((f) => f.subject.kind === 'person') ?? input.pack.facts[0]!;
      const s = (particle: string) => ({
        text: `${fact.subject.label}${particle} 결정 ${String(fact.value)}건`,
        factIds: [fact.id],
      });
      return {
        ok: true,
        output: {
          summary: s('이'),
          verdict: 'watch',
          items: [s('은'), s('의'), s('과')],
          anomalyNotes: [],
          nextDecisions: [],
        },
        usage: { inputTokens: 10, outputTokens: 5 },
        stopReason: 'end_turn',
      };
    },
    async describeRecipient() {
      return { crossRegion: false };
    },
  };
}

interface Setup {
  readonly store: ReturnType<typeof mutableStore>;
  readonly service: BriefingService;
  readonly port: ReturnType<typeof namingPort>;
  readonly log: MemoryLog;
  readonly doors: BriefingDoors;
}

function setupOf(
  options: {
    store?: ReturnType<typeof mutableStore>;
    people?: () => Promise<BriefingPeopleAnswer>;
    disk?: BriefingDiskCache | null;
    cents?: Record<string, number>;
  } = {},
): Setup {
  const store = options.store ?? mutableStore(briefingSnapshot({ dataMode: 'real' }));
  const log = memoryLogger('debug');
  const base = briefingDoors(store, {
    people: guardPeopleDoor(options.people ?? peopleOf(store)),
    ...(options.cents ? { cents: options.cents } : {}),
  }).doors;
  const doors: BriefingDoors = {
    ...base,
    decisions: {
      async view() {
        return {
          snapshotId: store.get().snapshotId,
          timeline: (key: string) => ({
            runs: [],
            events: HONG_EVENTS.filter((e) => e.intentKey === key),
          }),
        };
      },
    },
  };
  const port = namingPort();
  const service = new BriefingService({
    store,
    doors,
    sampleAsOf: Promise.resolve(SAMPLE_AS_OF),
    port,
    model: FAKE_MODEL_CONFIG,
    enabledFor: () => true,
    disk: options.disk ?? null,
    logger: log.logger,
    clock: fakeClock(),
  });
  return { store, service, port, log, doors };
}

const disk = () =>
  createBriefingCacheStore({ dataDir: tmp.dataDir, logger: memoryLogger().logger });
const body = (scope: typeof spaceScope | typeof intentScope, packHash: string) => ({
  scope,
  lang: 'ko' as const,
  packHash,
  regenerate: false,
});

async function makeDone(setup: Setup, scope = spaceScope): Promise<string> {
  const { packHash } = (await setup.service.state(scope, 'ko')).data;
  await setup.service.generate(body(scope, packHash));
  await settle();
  await setup.service.idle();
  return packHash;
}

const cacheText = (): string =>
  readdirSync(join(tmp.dataDir, BRIEFINGS_DIR))
    .map((name) => readFileSync(join(tmp.dataDir, BRIEFINGS_DIR, name), 'utf8'))
    .join('\n');

describe('U34 names back on the screen answer only (BR347.1, BR347.4, AC2.3.4)', () => {
  it('answers the names while the port request, the cache file and the log keep 사람 1', async () => {
    const setup = setupOf({ disk: disk() });
    await makeDone(setup);
    const done = (await setup.service.state(spaceScope, 'ko')).data;
    expect(done.state).toBe('done');
    expect(done.briefing?.summary?.text).toBe('홍길동이 결정 3건');
    expect(done.briefing?.items.map((s) => s.text)).toEqual([
      '홍길동은 결정 3건',
      '홍길동의 결정 3건',
      '홍길동과 결정 3건',
    ]);
    expect(done.briefing?.summary?.evidence[0]?.label).toBe('홍길동');
    expect(done.briefing?.pseudonymsKept).toBeUndefined();
    const request = JSON.stringify(setup.port.calls);
    const file = cacheText();
    expect(request).toContain('사람 1');
    expect(file).toContain('사람 1이 결정 3건');
    for (const name of NAMES) {
      expect(request).not.toContain(name);
      expect(file).not.toContain(name);
      expect(setup.log.text()).not.toContain(name);
    }
  });

  it('answers the cache entry with names after a restart on the same disk (NFR6.344)', async () => {
    await makeDone(setupOf({ disk: disk() }));
    const restarted = setupOf({ disk: disk() });
    await restarted.service.startLoading();
    const answer = (await restarted.service.state(spaceScope, 'ko')).data;
    expect([answer.state, answer.dataChanged]).toEqual(['done', false]);
    expect(answer.briefing?.summary?.text).toBe('홍길동이 결정 3건');
    expect(answer.briefing?.pseudonymsKept).toBeUndefined();
    expect(restarted.port.calls).toHaveLength(0);
  });
});

describe('U34 pseudonym tables (BR345.2, BR347.3, NFR6.343)', () => {
  it('keeps 400 tables; an earlier briefing whose table was pushed out keeps 사람 N', async () => {
    const cents: Record<string, number> = { [OPEN]: 0 };
    const setup = setupOf({ cents });
    await makeDone(setup);
    // 400 other packs (the intent scope, never looked up) push the space table out.
    for (let n = 1; n <= PSEUDONYM_TABLES_MAX; n += 1) {
      cents[OPEN] = n;
      await setup.service.state(intentScope, 'ko');
    }
    expect(setup.service.pseudonymTableCount).toBe(PSEUDONYM_TABLES_MAX);
    const answer = (await setup.service.state(spaceScope, 'ko')).data;
    expect(answer.dataChanged).toBe(true);
    expect(answer.briefing?.summary?.text).toBe('사람 1이 결정 3건');
    expect(answer.briefing?.pseudonymsKept).toBe(true);
  });

  it('counts a look-up as a use, so a looked-up table outlives newer unused ones', async () => {
    const cents: Record<string, number> = { [OPEN]: 0 };
    const setup = setupOf({ cents });
    await makeDone(setup);
    for (let n = 1; n <= 200; n += 1) {
      cents[OPEN] = n;
      await setup.service.state(intentScope, 'ko');
    }
    // A changed-data answer looks the space table up (a use), then 200 more packs follow.
    expect((await setup.service.state(spaceScope, 'ko')).data.briefing?.summary?.text).toBe(
      '홍길동이 결정 3건',
    );
    for (let n = 201; n <= 400; n += 1) {
      cents[OPEN] = n;
      await setup.service.state(intentScope, 'ko');
    }
    const answer = (await setup.service.state(spaceScope, 'ko')).data;
    expect(answer.dataChanged).toBe(true);
    expect(answer.briefing?.summary?.text).toBe('홍길동이 결정 3건');
    expect(answer.briefing?.pseudonymsKept).toBeUndefined();
  });

  it('builds the base name index once per snapshot and mapping version (review R-01)', async () => {
    const store = mutableStore(briefingSnapshot({ dataMode: 'real' }));
    const version = { n: 1 };
    const setup = setupOf({ store, people: peopleOf(store, version) });
    await setup.service.state(spaceScope, 'ko');
    await setup.service.state(intentScope, 'ko');
    expect(setup.service.matcherBuilds).toBe(1);
    version.n = 2;
    await setup.service.state(spaceScope, 'ko');
    expect(setup.service.matcherBuilds).toBe(2);
    store.set(restamp(store.get(), 'snap-u34-next'));
    await setup.service.state(spaceScope, 'ko');
    expect(setup.service.matcherBuilds).toBe(3);
  });
});

/** A real app with the briefing route and the U32 anomaly route over the same store. */
async function appOf(setup: Setup): Promise<FastifyInstance> {
  const d = anomalyDoors(setup.store);
  const anomalies = new AnomalyService({
    store: setup.store,
    directory: d.directory,
    decisions: d.decisions,
    cost: d.cost,
    trace: d.trace,
    sampleAsOf: Promise.resolve(SAMPLE_AS_OF),
  });
  return createApp({
    port: 4790,
    logger: setup.log.logger,
    routes: [
      { plugin: briefingRoutes, options: { briefings: setup.service } },
      { plugin: anomalyRoutes, options: { anomalies } },
    ],
  });
}

const SPACE_Q = `spaceKey=${encodeURIComponent(SPACE_KEY)}&lang=ko`;

describe('U34 closed failure of the people door (NFR2.347, NFR6.341)', () => {
  it('(a) answers 500 with only the error name in the log, no port call, anomalies 200', async () => {
    const setup = setupOf({
      people: async () => {
        throw new Error('홍길동 hong@example.invalid could not be read');
      },
    });
    const app = await appOf(setup);
    try {
      const briefing = await get(app, `/api/v1/briefings?${SPACE_Q}`);
      expect(briefing.status).toBe(500);
      const sent = await post(app, { spaceKey: SPACE_KEY, lang: 'ko', packHash: 'a'.repeat(64) });
      expect(sent.status).toBe(500);
      expect(setup.port.calls).toHaveLength(0);
      const failed = setup.log.lines().filter((l) => l.msg === 'request failed');
      expect(failed.map((l) => l.err)).toEqual([
        { name: 'BriefingPeopleDoorError' },
        { name: 'BriefingPeopleDoorError' },
      ]);
      for (const name of NAMES) expect(setup.log.text()).not.toContain(name);
      const anomalyPath = `/api/v1/anomalies?spaceKey=${encodeURIComponent(SPACE_KEY)}`;
      const anomalies = await get(app, anomalyPath);
      expect(anomalies.status).toBe(200);
    } finally {
      await app.close();
    }
  });

  it('(b) answers 409 READ_IN_PROGRESS when the people door keeps another snapshot', async () => {
    const setup = setupOf({
      people: async () => ({
        snapshotId: 'snap-elsewhere',
        mappingVersion: 1,
        people: [],
        clones: [],
      }),
    });
    const app = await appOf(setup);
    try {
      const answer = await get(app, `/api/v1/briefings?${SPACE_Q}`);
      expect(answer.status).toBe(409);
      expect(answer.body.error?.code).toBe('READ_IN_PROGRESS');
      expect(setup.port.calls).toHaveLength(0);
    } finally {
      await app.close();
    }
  });
});
