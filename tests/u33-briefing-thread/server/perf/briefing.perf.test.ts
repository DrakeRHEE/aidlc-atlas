// U33 timings at the design limits (NFR1.331-NFR1.334, NFR1.336, NFR1.338; performance-design.md
// section 5): the 2,000-intent U32 world through the real BriefingService and AnomalyService over
// prepared doors, and the same intents in one space. Limits are the design's - GET cold 1,000 ms
// and warm 300 ms, a cache hit 300 ms, the 202 300 ms warm and 1,000 ms cold with a slow fake, the
// pack and the verifier 20 ms each, the start-up index of 200 files 200 ms - twice the times on
// GitHub Actions. Every figure is the MEDIAN of five measured runs after one unmeasured warm-up
// (team.md: stabilise the measurement, never raise the limit). A cold run uses a new snapshot id,
// a new BriefingService and an empty anomaly list. In the `perf` group (one file at a time).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FACT_LIMITS } from '../../../../src/shared/contracts/index.ts';
import { createBriefingCacheStore } from '../../../../src/server/app-settings/index.ts';
import {
  encodeEntry,
  type BriefingCacheEntry,
} from '../../../../src/server/u11-briefing/briefing/cache-codec.ts';
import { RETRY } from '../../../../src/server/snapshot/index.ts';
import { buildFactPack } from '../../../../src/server/u11-briefing/briefing/fact-pack.ts';
import { fileNameOf, keyIdOf } from '../../../../src/server/u11-briefing/briefing/key.ts';
import {
  asOfHourOf,
  gatherMaterials,
} from '../../../../src/server/u11-briefing/briefing/materials.ts';
import {
  buildNameMatcher,
  peopleIdentities,
} from '../../../../src/server/u11-briefing/briefing/privacy.ts';
import { FAKE_MODEL_CONFIG } from '../../../../src/server/u11-briefing/briefing/port.ts';
import {
  BriefingService,
  type BriefingScopeQuery,
} from '../../../../src/server/u11-briefing/briefing/service.ts';
import { DEFAULT_BRIEFING_SETTINGS } from '../../../../src/server/u11-briefing/briefing/settings-rules.ts';
import { UsageLedger } from '../../../../src/server/u11-briefing/briefing/usage-ledger.ts';
import { verifyBriefing } from '../../../../src/server/u11-briefing/briefing/verify.ts';
import { memoryLogger } from '../../../u1-walking-skeleton/server/helpers/log.ts';
import {
  consentOf,
  memorySections,
} from '../../../u36-briefing-controls/fixtures/controls-setup.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../../u2-ingestion/fixtures/tmp-data-dir.ts';
import { restamp, settle, testPort, type TestPort } from '../../fixtures/briefing-doors.ts';
import {
  AS_OF,
  briefingWorld,
  oneSpaceWorld,
  type BriefingWorld,
} from '../../fixtures/briefing-world.ts';
import { anomalyInput, packOf, row, spacePackInput } from '../../fixtures/packs.ts';
import { orgWorld, type OrgWorld } from '../../../u44-org-briefing/fixtures/org-world.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const RUNS = 5;

let world: BriefingWorld;
let wide: BriefingWorld & { spaceKey: string };
let tmp: TmpDataDir;

beforeAll(() => {
  world = briefingWorld();
  wide = oneSpaceWorld();
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
}, 180_000);
afterAll(() => tmp.cleanup());

const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
};

async function medianOf(
  work: () => Promise<unknown> | unknown,
  before: () => void = () => undefined,
): Promise<{ median: number; all: number[] }> {
  before();
  await work();
  const all: number[] = [];
  for (let i = 0; i < RUNS; i += 1) {
    before();
    const started = performance.now();
    await work();
    all.push(performance.now() - started);
  }
  return { median: median(all), all };
}

const fmt = (r: { median: number; all: number[] }): string =>
  `median ${r.median.toFixed(1)} ms [${r.all.map((v) => v.toFixed(1)).join(', ')}]`;

function serviceOf(w: BriefingWorld, port: TestPort = testPort()): BriefingService {
  return new BriefingService({
    store: w.store,
    doors: w.doors,
    sampleAsOf: Promise.resolve(AS_OF),
    port,
    model: FAKE_MODEL_CONFIG,
    enabledFor: () => true,
    disk: null,
  });
}

let round = 0;
/** Cold: a new snapshot id (every door's slot keyed again), an empty anomaly list, a new service. */
function coldOf(w: BriefingWorld): () => BriefingService {
  let service = serviceOf(w);
  return () => {
    w.store.set(restamp(w.store.get(), `cold-${(round += 1)}`));
    w.anomalies.clearMemo();
    service = serviceOf(w);
    return service;
  };
}

async function coldWarm(name: string, w: BriefingWorld, scope: BriefingScopeQuery) {
  const fresh = coldOf(w);
  let service = fresh();
  const cold = await medianOf(
    () => service.state(scope, 'ko'),
    () => {
      service = fresh();
    },
  );
  const warm = await medianOf(() => service.state(scope, 'ko'));
  console.info(`u33 perf GET ${name}: cold ${fmt(cold)}, warm ${fmt(warm)}`);
  expect(cold.median).toBeLessThanOrEqual(1_000 * FACTOR);
  expect(warm.median).toBeLessThanOrEqual(300 * FACTOR);
  return service;
}

describe('U33 briefing timings (NFR1.331-NFR1.334)', () => {
  // The world's top anomalies are mostly time kinds (two facts each - kind and severity), so the
  // 2,000-intent space gives about 112 facts: within the limit with all three layers. The cut at
  // 150 itself is the 152-fact input of the pure timing below and of fact-pack.test.ts.
  it('fills the one-space pack with anomalies, totals and the 15 rows within 150 facts', async () => {
    const service = serviceOf(wide);
    const answer = await service.state({ kind: 'space', key: wide.spaceKey }, 'ko');
    expect(answer.data.state).toBe('ready');
    const port = testPort();
    const probe = serviceOf(wide, port);
    await probe.generate({
      scope: { kind: 'space', key: wide.spaceKey },
      lang: 'ko',
      packHash: answer.data.packHash,
      regenerate: false,
    });
    await settle();
    const pack = port.calls[0]!.pack;
    const bytes = JSON.stringify(pack).length;
    console.info(`u33 perf one-space pack: ${pack.facts.length} facts, ${bytes} bytes`);
    expect(pack.facts.length).toBeLessThanOrEqual(FACT_LIMITS.space);
    expect(pack.facts.filter((f) => f.source === 'u11.anomaly.kind')).toHaveLength(20);
    const kinds = new Set(pack.facts.map((f) => f.kind));
    expect(['anomaly', 'cost', 'wait'].filter((k) => kinds.has(k as never))).toHaveLength(3);
    const rows = pack.facts.filter((f) => f.subject.kind === 'intent' && f.kind === 'wait');
    expect(rows).toHaveLength(15);
  });

  it('answers GET for a space and an intent within cold 1,000 ms and warm 300 ms (NFR1.331)', async () => {
    await coldWarm('space', world, { kind: 'space', key: world.spaceKeys[7]! });
    await coldWarm('intent', world, { kind: 'intent', key: world.intentKeys[3]! });
  });

  it('answers GET for one space of 2,000 intents within the same limits (NFR1.336)', async () => {
    await coldWarm('one space of 2,000', wide, { kind: 'space', key: wide.spaceKey });
  });

  it('answers a cache hit (GET done and POST 200 done) within 300 ms warm (NFR1.332)', async () => {
    const scope = { kind: 'space', key: world.spaceKeys[2]! } as const;
    const service = serviceOf(world);
    const { packHash } = (await service.state(scope, 'ko')).data;
    await service.generate({ scope, lang: 'ko', packHash, regenerate: false });
    await settle();
    const get = await medianOf(() => service.state(scope, 'ko'));
    const post = await medianOf(() =>
      service.generate({ scope, lang: 'ko', packHash, regenerate: false }),
    );
    console.info(`u33 perf cache hit: GET ${fmt(get)}, POST ${fmt(post)}`);
    expect((await service.state(scope, 'ko')).data.state).toBe('done');
    expect(get.median).toBeLessThanOrEqual(300 * FACTOR);
    expect(post.median).toBeLessThanOrEqual(300 * FACTOR);
  });

  it('answers 202 before a slow model (5 s) answers: warm 300 ms, cold 1,000 ms (NFR1.333)', async () => {
    const scopes = world.spaceKeys.slice(20, 40);
    let next = 0;
    let hold: () => void = () => undefined;
    const until = new Promise<void>((resolve) => (hold = resolve));
    const slow = () =>
      testPort(Array.from({ length: 20 }, () => ({ kind: 'wait' as const, until })));
    const warmService = serviceOf(world, slow());
    const timed = async (service: BriefingService) => {
      const scope = { kind: 'space', key: scopes[next++ % scopes.length]! } as const;
      const { packHash } = (await service.state(scope, 'ko')).data;
      const started = performance.now();
      const answer = await service.generate({ scope, lang: 'ko', packHash, regenerate: false });
      const ms = performance.now() - started;
      expect(answer.status).toBe(202);
      return ms;
    };
    const warmTimes: number[] = [];
    await timed(warmService);
    for (let i = 0; i < RUNS; i += 1) warmTimes.push(await timed(warmService));
    const coldTimes: number[] = [];
    for (let i = 0; i < RUNS + 1; i += 1) {
      const port = slow();
      world.store.set(restamp(world.store.get(), `cold-post-${i}`));
      world.anomalies.clearMemo();
      const service = serviceOf(world, port);
      const scope = { kind: 'space', key: scopes[(next += 1) % scopes.length]! } as const;
      const started = performance.now();
      const { packHash } = (await service.state(scope, 'ko')).data;
      const answer = await service.generate({ scope, lang: 'ko', packHash, regenerate: false });
      if (i > 0) coldTimes.push(performance.now() - started);
      expect(answer.status).toBe(202);
      await settle();
      expect([port.calls.length, port.finished.count]).toEqual([1, 0]);
    }
    hold();
    const warm = { median: median(warmTimes), all: warmTimes };
    const cold = { median: median(coldTimes), all: coldTimes };
    console.info(`u33 perf POST 202: warm ${fmt(warm)}, cold (state + POST) ${fmt(cold)}`);
    expect(warm.median).toBeLessThanOrEqual(300 * FACTOR);
    expect(cold.median).toBeLessThanOrEqual(1_000 * FACTOR);
  });

  it('builds a 150-fact pack and verifies 14 sentences within 20 ms each (NFR1.334)', async () => {
    const input = spacePackInput({
      anomalies: Array.from({ length: 20 }, (_, i) => anomalyInput(i)),
      space: { rows: Array.from({ length: 15 }, (_, i) => row(i, 100 - i)) },
    });
    const build = await medianOf(() => buildFactPack(input));
    expect(buildFactPack(input).pack.facts.length).toBeGreaterThan(140);
    const pack = packOf(Array.from({ length: 150 }, (_, i) => [i + 1, 'count'] as const));
    const sentence = (n: number) => ({
      text: `${'가'.repeat(150)} ${n}건 ${n}건`,
      // f-n holds the value n, so every sentence keeps (the full check runs on all 14).
      factIds: Array.from({ length: 6 }, (_, j) => `f-${((n + j - 1) % 150) + 1}`),
    });
    const output = {
      summary: sentence(1),
      verdict: 'watch',
      items: [2, 3, 4, 5, 6].map(sentence),
      anomalyNotes: [7, 8, 9, 10, 11].map(sentence),
      nextDecisions: [12, 13, 14].map(sentence),
    };
    const verify = await medianOf(() => verifyBriefing(pack, output));
    const verified = verifyBriefing(pack, output);
    expect(verified.ok && verified.briefing.droppedCount).toBe(0);
    console.info(`u33 perf pure: pack ${fmt(build)}, verify ${fmt(verify)}`);
    expect(build.median).toBeLessThanOrEqual(20 * FACTOR);
    expect(verify.median).toBeLessThanOrEqual(20 * FACTOR);
  });

  it('loads a start-up index of 200 files of about 47 KB within 200 ms (NFR1.338)', async () => {
    const dir = join(tmp.dataDir, 'briefings');
    mkdirSync(dir, { mode: 0o700 });
    const long = (n: number) => ({
      text: '가'.repeat(200),
      factIds: ['f-1', 'f-2', 'f-3', 'f-4', 'f-5', 'f-6'],
      evidence: Array.from({ length: 6 }, (_, j) => ({
        factId: `f-${j + 1}`,
        label: `${'나'.repeat(110)}${n}`,
        value: n + j,
        unit: 'count',
        source: 'u4.events.humanDecisions',
      })),
    });
    let bytes = 0;
    for (let n = 0; n < 200; n += 1) {
      // U35 (RD-4): the codec's entry version is 2, with the cost field.
      const entry: BriefingCacheEntry = {
        version: 2,
        estimatedCostCents: null,
        key: {
          scopeKind: 'space',
          scopeKey: `github.com/demo-scale/p${n}/s0`,
          lang: 'ko',
          packHash: n.toString(16).padStart(64, '0'),
          modelId: 'fake',
          promptVersion: 'u33-1',
        },
        generatedAt: new Date(Date.now() - n * 60_000).toISOString(),
        asOf: '2026-11-04T00:00:00.000Z',
        model: 'fake',
        usage: { inputTokens: 1, outputTokens: 1 },
        briefing: {
          summary: long(n),
          verdict: 'watch',
          items: [1, 2, 3, 4, 5].map(long),
          anomalyNotes: [6, 7, 8, 9, 10].map(long),
          nextDecisions: [11, 12, 13].map(long),
          droppedCount: 0,
          allDropped: false,
        },
      };
      const text = encodeEntry(entry);
      bytes = Math.max(bytes, Buffer.byteLength(text));
      writeFileSync(join(dir, fileNameOf(keyIdOf(entry.key))), text, { mode: 0o600 });
    }
    const load = await medianOf(async () => {
      const service = new BriefingService({
        store: world.store,
        doors: world.doors,
        sampleAsOf: Promise.resolve(AS_OF),
        port: testPort(),
        model: FAKE_MODEL_CONFIG,
        enabledFor: () => true,
        disk: createBriefingCacheStore({ dataDir: tmp.dataDir, logger: memoryLogger().logger }),
      });
      await service.startLoading();
      expect(service.entryCount('real')).toBe(200);
    });
    console.info(`u33 perf start index: 200 files (largest ${bytes} bytes) ${fmt(load)}`);
    expect(bytes).toBeGreaterThan(40_000);
    expect(load.median).toBeLessThanOrEqual(200 * FACTOR);
  });
});

// U36 (NFR1.361-NFR1.363; performance-design.md PD-2): three entries of this file - the preview
// (cold and warm), a blocked POST (warm) and a sample POST of one intent (cold and warm) - on the
// same 2,000-intent world, the same five-run median after one warm-up and CI x2. The perf group
// keeps ten files.
const SETTINGS = { ...DEFAULT_BRIEFING_SETTINGS, profileName: 'atlas-test' };
const one = (text: string) => ({ text, factIds: ['f-1'] });

async function controlledOf(
  w: BriefingWorld,
  options: { fakeFlag: boolean; samples?: string; consent?: boolean },
): Promise<BriefingService> {
  const ledger = await UsageLedger.open(memorySections(), { now: () => Date.now() });
  const controls = {
    enabled: true,
    periodLimit: 200,
    consent: options.consent === false ? null : consentOf(SETTINGS),
  };
  return new BriefingService({
    store: w.store,
    doors: w.doors,
    sampleAsOf: Promise.resolve(AS_OF),
    port: testPort(),
    model: FAKE_MODEL_CONFIG,
    real: { port: testPort(), settings: { current: () => SETTINGS } },
    controls: {
      fakeFlag: options.fakeFlag,
      store: { current: () => controls },
      ledger,
      samples: Promise.resolve(options.samples ?? null),
    },
    disk: null,
  });
}

describe('U36 briefing timings (NFR1.361-NFR1.363)', () => {
  it('answers the preview within cold 1,000 ms and warm 300 ms (NFR1.361)', async () => {
    const scope = { kind: 'space', key: world.spaceKeys[11]! } as const;
    let service = await controlledOf(world, { fakeFlag: true });
    const fresh = async () => {
      world.store.set(restamp(world.store.get(), `cold-preview-${(round += 1)}`));
      world.anomalies.clearMemo();
      service = await controlledOf(world, { fakeFlag: true });
    };
    await fresh();
    await service.preview(scope, 'ko');
    const coldTimes: number[] = [];
    for (let i = 0; i < RUNS; i += 1) {
      await fresh();
      const started = performance.now();
      await service.preview(scope, 'ko');
      coldTimes.push(performance.now() - started);
    }
    const cold = { median: median(coldTimes), all: coldTimes };
    const warm = await medianOf(() => service.preview(scope, 'ko'));
    expect((await service.preview(scope, 'ko')).data.blocked).toBeUndefined();
    console.info(`u36 perf preview: cold ${fmt(cold)}, warm ${fmt(warm)}`);
    expect(cold.median).toBeLessThanOrEqual(1_000 * FACTOR);
    expect(warm.median).toBeLessThanOrEqual(300 * FACTOR);
  });

  it('answers a blocked POST within 300 ms warm (NFR1.362)', async () => {
    const scope = { kind: 'space', key: world.spaceKeys[12]! } as const;
    const service = await controlledOf(world, { fakeFlag: true, consent: false });
    const { packHash } = (await service.state(scope, 'ko')).data;
    const post = () => service.generate({ scope, lang: 'ko', packHash, regenerate: false });
    const warm = await medianOf(post);
    expect((await post()).data.state).toBe('blocked');
    console.info(`u36 perf blocked POST: warm ${fmt(warm)}`);
    expect(warm.median).toBeLessThanOrEqual(300 * FACTOR);
  });

  it('answers a sample POST of one intent within cold 1,000 ms and warm 300 ms (NFR1.363)', async () => {
    const key = world.intentKeys[3]!;
    const scope = { kind: 'intent', key } as const;
    const samples = JSON.stringify({
      schemaVersion: 1,
      marker: 'atlas-briefing-samples-v1',
      samples: [
        {
          scope: { kind: 'intent', key },
          lang: 'ko',
          packHash: 'e'.repeat(64),
          output: {
            summary: one('요약'),
            verdict: 'watch',
            items: [one('하나'), one('둘'), one('셋')],
            anomalyNotes: [],
            nextDecisions: [],
          },
        },
      ],
    });
    let service = await controlledOf(world, { fakeFlag: false, samples });
    const fresh = async () => {
      world.store.set(restamp(world.store.get(), `cold-sample-${(round += 1)}`));
      world.anomalies.clearMemo();
      service = await controlledOf(world, { fakeFlag: false, samples });
    };
    const timed = async () => {
      const started = performance.now();
      const { packHash } = (await service.state(scope, 'ko')).data;
      const answer = await service.generate({ scope, lang: 'ko', packHash, regenerate: false });
      expect(answer.data.state).toBe('done');
      return performance.now() - started;
    };
    await fresh();
    await timed();
    const coldTimes: number[] = [];
    for (let i = 0; i < RUNS; i += 1) {
      await fresh();
      coldTimes.push(await timed());
    }
    const cold = { median: median(coldTimes), all: coldTimes };
    const { packHash } = (await service.state(scope, 'ko')).data;
    const warm = await medianOf(() =>
      service.generate({ scope, lang: 'ko', packHash, regenerate: false }),
    );
    console.info(`u36 perf sample POST: cold (state + POST) ${fmt(cold)}, warm ${fmt(warm)}`);
    expect(cold.median).toBeLessThanOrEqual(1_000 * FACTOR);
    expect(warm.median).toBeLessThanOrEqual(300 * FACTOR);
  });
});

// U44 (NFR1.441, NFR1.442; performance-design.md PD-4, PD-5): three entries of this file on the
// org world - the same 2,000 intents and 200 spaces with 300 made-up people and a name in every
// tenth intent label - the org GET (cold and warm, with the cold part budget printed once), the
// org preview (cold and warm) and an org cache hit (GET done and POST 200 done). The same
// five-run median after one warm-up and CI x2; a cold run is a new snapshot id, an empty anomaly
// list and a new service (so an empty org pack memo). The perf group keeps ten files.
describe('U44 org briefing timings (NFR1.441, NFR1.442)', () => {
  const ORG = { kind: 'org' } as const;
  let org: OrgWorld;
  beforeAll(() => {
    org = orgWorld();
  }, 180_000);

  it('answers the org GET within cold 1,000 ms and warm 300 ms (NFR1.441)', async () => {
    await coldWarm('org', org, ORG);
    // PD-4: the cold path's parts, measured once (a new snapshot id, an empty anomaly list).
    org.store.set(restamp(org.store.get(), `cold-parts-${(round += 1)}`));
    org.anomalies.clearMemo();
    const hour = asOfHourOf(AS_OF);
    let t = performance.now();
    await Promise.all([
      org.anomalies.anomalies({ kind: 'org' }, { asOf: hour }),
      org.anomalies.spaceStatuses({ asOf: hour }),
    ]);
    const judge = performance.now() - t;
    const people = await org.doors.people();
    t = performance.now();
    buildNameMatcher(peopleIdentities(people));
    const matcher = performance.now() - t;
    t = performance.now();
    const input = await gatherMaterials(org.doors, org.store, {
      scope: { kind: 'org', key: 'org', label: 'organization' },
      asOf: AS_OF,
    });
    const materials = performance.now() - t;
    if (input === RETRY) throw new Error('unexpected RETRY');
    t = performance.now();
    const built = buildFactPack(input);
    const pack = performance.now() - t;
    const parts = { judge, materials, matcher, pack };
    const sum = judge + materials + pack;
    console.info(
      `u44 perf org cold parts: ${Object.entries(parts)
        .map(([k, v]) => `${k} ${v.toFixed(1)} ms`)
        .join(', ')}, sum ${sum.toFixed(1)} ms, ${built.pack.facts.length} facts`,
    );
    expect(built.pack.facts.length).toBeLessThanOrEqual(FACT_LIMITS.org);
  });

  it('answers the org preview within cold 1,000 ms and warm 300 ms (NFR1.442)', async () => {
    let service = await controlledOf(org, { fakeFlag: true });
    const fresh = async () => {
      org.store.set(restamp(org.store.get(), `cold-org-preview-${(round += 1)}`));
      org.anomalies.clearMemo();
      service = await controlledOf(org, { fakeFlag: true });
    };
    await fresh();
    await service.preview(ORG, 'ko');
    const coldTimes: number[] = [];
    for (let i = 0; i < RUNS; i += 1) {
      await fresh();
      const started = performance.now();
      await service.preview(ORG, 'ko');
      coldTimes.push(performance.now() - started);
    }
    const cold = { median: median(coldTimes), all: coldTimes };
    const warm = await medianOf(() => service.preview(ORG, 'ko'));
    const preview = (await service.preview(ORG, 'ko')).data;
    expect([preview.blocked, preview.pack?.scope.kind]).toEqual([undefined, 'org']);
    console.info(`u44 perf org preview: cold ${fmt(cold)}, warm ${fmt(warm)}`);
    expect(cold.median).toBeLessThanOrEqual(1_000 * FACTOR);
    expect(warm.median).toBeLessThanOrEqual(300 * FACTOR);
  });

  it('answers an org cache hit (GET done and POST 200 done) within 300 ms warm', async () => {
    const service = serviceOf(org);
    const { packHash } = (await service.state(ORG, 'ko')).data;
    await service.generate({ scope: ORG, lang: 'ko', packHash, regenerate: false });
    await settle();
    const get = await medianOf(() => service.state(ORG, 'ko'));
    const post = await medianOf(() =>
      service.generate({ scope: ORG, lang: 'ko', packHash, regenerate: false }),
    );
    console.info(`u44 perf org cache hit: GET ${fmt(get)}, POST ${fmt(post)}`);
    expect((await service.state(ORG, 'ko')).data.state).toBe('done');
    expect(get.median).toBeLessThanOrEqual(300 * FACTOR);
    expect(post.median).toBeLessThanOrEqual(300 * FACTOR);
  });
});

// U45 (NFR1.451, NFR1.455; performance-design.md PD-5): two entries of this file on one slot of
// 200 cache entries of the same space and language - the shown one (made now), 197 all-dropped
// ones, one of the shown pack hash with another model and, oldest, the previous one (five items,
// six evidence rows each, its pseudonym table in memory). (a) the previous look-up, its reveal
// and the diff (the service's diffFor) within 20 ms; (b) a done GET with that diff within 300 ms
// warm on the 2,000-intent world. Files are put in the start-up index way (NFR1.338) in a folder
// of their own; the world's snapshot is real data for these two only. The perf group keeps ten
// files.
describe('U45 diff timings (NFR1.451)', () => {
  type Internals = {
    slots: { real: { entries: Map<string, { data: BriefingCacheEntry }> } };
    keepPseudonyms(packHash: string, entries: readonly unknown[]): void;
    reveal(entry: BriefingCacheEntry): unknown;
    diffFor(slot: unknown, shown: unknown, place: unknown, view: unknown): unknown;
  };
  let own: TmpDataDir;
  beforeAll(() => {
    own = makeTmpDataDir();
    mkdirSync(join(own.dataDir, 'briefings'), { recursive: true, mode: 0o700 });
  });
  afterAll(() => own.cleanup());

  it('finds the previous entry and works out the diff within 20 ms, a done GET with it 300 ms', async () => {
    const original = world.store.get();
    world.store.set(
      Object.freeze({
        ...restamp(original, `u45-real-${(round += 1)}`),
        dataMode: 'real' as const,
      }),
    );
    try {
      const spaceKey = world.spaceKeys[5]!;
      const scope = { kind: 'space', key: spaceKey } as const;
      const shownHash = (await serviceOf(world).state(scope, 'ko')).data.packHash;
      const sentence = (n: number, i: number) => ({
        text: '가'.repeat(200),
        factIds: ['f-1', 'f-2', 'f-3', 'f-4', 'f-5', 'f-6'],
        evidence: Array.from({ length: 6 }, (_, j) => ({
          factId: `f-${j + 1}`,
          label: `${'나'.repeat(110)}${n}-${i}-${j}`,
          value: j,
          unit: 'count',
          source: 'u4.events.humanDecisions',
        })),
      });
      const entryOf = (n: number, packHash: string, modelId: string, kept: boolean) => ({
        version: 2,
        estimatedCostCents: null,
        key: {
          scopeKind: 'space' as const,
          scopeKey: spaceKey,
          lang: 'ko' as const,
          packHash,
          modelId,
          // Build and Test loop-back 2: the current space version (u34-1 before).
          promptVersion: 'u33-2',
        },
        generatedAt: new Date(Date.now() - (n + 1) * 60_000).toISOString(),
        asOf: '2026-11-04T00:00:00.000Z',
        model: modelId,
        usage: { inputTokens: 1, outputTokens: 1 },
        briefing: {
          summary: kept ? sentence(n, 0) : null,
          verdict: 'watch' as const,
          items: kept ? [1, 2, 3, 4, 5].map((i) => sentence(n, i)) : [],
          anomalyNotes: [],
          nextDecisions: [],
          droppedCount: kept ? 0 : 14,
          allDropped: !kept,
        },
      });
      const previousHash = 'f'.repeat(64);
      const entries: BriefingCacheEntry[] = [
        ...Array.from({ length: 197 }, (_, n) =>
          entryOf(n, n.toString(16).padStart(64, '0'), 'fake', false),
        ),
        entryOf(197, shownHash, 'other-model', true),
        entryOf(198, previousHash, 'fake', true),
      ];
      for (const entry of entries) {
        writeFileSync(
          join(own.dataDir, 'briefings', fileNameOf(keyIdOf(entry.key))),
          encodeEntry(entry),
          { mode: 0o600 },
        );
      }
      const service = new BriefingService({
        store: world.store,
        doors: world.doors,
        sampleAsOf: Promise.resolve(AS_OF),
        port: testPort(),
        model: FAKE_MODEL_CONFIG,
        enabledFor: () => true,
        disk: createBriefingCacheStore({ dataDir: own.dataDir, logger: memoryLogger().logger }),
      });
      await service.startLoading();
      await service.generate({ scope, lang: 'ko', packHash: shownHash, regenerate: false });
      await settle();
      expect(service.entryCount('real')).toBe(200);
      const inner = service as unknown as Internals;
      inner.keepPseudonyms(previousHash, [
        { number: 1, label: '사람 1', personKey: 'p-1', displayName: '가상 인물' },
      ]);
      const slot = inner.slots.real;
      const shown = [...slot.entries.values()].find(
        (e) => e.data.key.packHash === shownHash && e.data.key.modelId === 'fake',
      )!;
      const view = inner.reveal(shown.data);
      const place = { ref: { kind: 'space', key: spaceKey, label: 's5' } };
      const diff = inner.diffFor(slot, shown, place, view) as { goneItems: unknown[] } | null;
      expect(diff?.goneItems).toHaveLength(5);
      const pure = await medianOf(() => inner.diffFor(slot, shown, place, view));
      const get = await medianOf(() => service.state(scope, 'ko'));
      const answer = (await service.state(scope, 'ko')).data;
      expect([answer.state, answer.briefing?.diff?.goneItems.length]).toEqual(['done', 5]);
      console.info(
        `u45 perf diff: previous + reveal + diff ${fmt(pure)}, done GET warm ${fmt(get)}`,
      );
      expect(pure.median).toBeLessThanOrEqual(20 * FACTOR);
      expect(get.median).toBeLessThanOrEqual(300 * FACTOR);
    } finally {
      world.store.set(original);
    }
  });
});
