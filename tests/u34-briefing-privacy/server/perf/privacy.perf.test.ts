// U34 timings with 2,000 people (NFR1.341-NFR1.343, NFR1.345-NFR1.347; performance-design.md
// section 3): the U33 perf worlds through the real BriefingService and AnomalyService with the
// people world's doors. Limits are the design's - GET cold 1,000 ms and warm 300 ms, the pure pack
// of the one space of 2,000 intents (about 150 facts, names in its labels) 40 ms, a cache hit with
// the reverse step 300 ms - twice the times on GitHub Actions. Every figure is the MEDIAN of five
// measured runs after one unmeasured warm-up (team.md: stabilise the measurement, never raise the
// limit). A cold run uses a new snapshot id (so the base name index is built again), a new
// BriefingService and an empty anomaly list. In the `perf` group (one file at a time).
import { beforeAll, describe, expect, it } from 'vitest';
import { FACT_LIMITS } from '../../../../src/shared/contracts/index.ts';
import { RETRY } from '../../../../src/server/snapshot/index.ts';
import {
  buildFactPack,
  type FactPackInput,
} from '../../../../src/server/u11-briefing/briefing/fact-pack.ts';
import { gatherMaterials } from '../../../../src/server/u11-briefing/briefing/materials.ts';
import {
  FAKE_MODEL_CONFIG,
  type BriefingModelPort,
} from '../../../../src/server/u11-briefing/briefing/port.ts';
import {
  buildNameMatcher,
  peopleIdentities,
} from '../../../../src/server/u11-briefing/briefing/privacy.ts';
import {
  BriefingService,
  type BriefingScopeQuery,
} from '../../../../src/server/u11-briefing/briefing/service.ts';
import { restamp, settle } from '../../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { AS_OF, type BriefingWorld } from '../../../u33-briefing-thread/fixtures/briefing-world.ts';
import { koreanName, peopleOneSpace, peopleWorld } from '../../fixtures/people-world.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const RUNS = 5;

let world: BriefingWorld;
let wide: BriefingWorld & { spaceKey: string };

beforeAll(() => {
  world = peopleWorld();
  wide = peopleOneSpace();
}, 180_000);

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

/** A port that names the pack's first person fact in every sentence (so the reverse step works). */
const namingPort = (): BriefingModelPort => ({
  async generate(input) {
    const fact = input.pack.facts.find((f) => f.subject.kind === 'person') ?? input.pack.facts[0]!;
    const s = (p: string) => ({
      text: `${fact.subject.label}${p} 결정 ${String(fact.value)}건`,
      factIds: [fact.id],
    });
    return {
      ok: true,
      output: {
        summary: s('이'),
        verdict: 'watch',
        items: [s('은'), s('의'), s('과')],
        anomalyNotes: [],
        nextDecisions: [s('이')],
      },
      usage: { inputTokens: 1, outputTokens: 1 },
      stopReason: 'end_turn',
    };
  },
  async describeRecipient() {
    return { crossRegion: false };
  },
});

function serviceOf(w: BriefingWorld, port: BriefingModelPort = namingPort()): BriefingService {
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
async function coldWarm(name: string, w: BriefingWorld, scope: BriefingScopeQuery) {
  let service = serviceOf(w);
  const cold = await medianOf(
    () => service.state(scope, 'ko'),
    () => {
      w.store.set(restamp(w.store.get(), `u34-cold-${(round += 1)}`));
      w.anomalies.clearMemo();
      service = serviceOf(w);
    },
  );
  const warm = await medianOf(() => service.state(scope, 'ko'));
  console.info(`u34 perf GET ${name}: cold ${fmt(cold)}, warm ${fmt(warm)}`);
  expect(service.matcherBuilds).toBe(1);
  expect(cold.median).toBeLessThanOrEqual(1_000 * FACTOR);
  expect(warm.median).toBeLessThanOrEqual(300 * FACTOR);
}

describe('U34 timings with 2,000 people (NFR1.341-NFR1.343)', () => {
  it('answers GET for a space, an intent and one space of 2,000 intents within cold 1,000 ms and warm 300 ms (NFR1.341)', async () => {
    await coldWarm('space', world, { kind: 'space', key: world.spaceKeys[7]! });
    await coldWarm('intent', world, { kind: 'intent', key: world.intentKeys[3]! });
    await coldWarm('one space of 2,000', wide, { kind: 'space', key: wide.spaceKey });
  });

  it('builds the pure pack of the one space (names in its labels) within 40 ms (NFR1.342 (2))', async () => {
    const answer = await wide.doors.people();
    const started = performance.now();
    const base = buildNameMatcher(peopleIdentities(answer));
    const indexMs = performance.now() - started;
    const gathered = await gatherMaterials(wide.doors, wide.store, {
      scope: { kind: 'space', key: wide.spaceKey, label: 's0' },
      asOf: AS_OF,
      baseMatcher: () => base,
    });
    if (gathered === RETRY || !('space' in gathered)) throw new Error('no space input');
    // Every row and anomaly label names one of the people (the name texts the gate must scan).
    const input: FactPackInput = {
      ...gathered,
      space: {
        ...gathered.space,
        rows: gathered.space.rows.map((r, i) => ({
          ...r,
          label: `${r.label} ${koreanName(i)} 검토`,
        })),
      },
      anomalies: gathered.anomalies.map((a, i) => ({
        ...a,
        target: { ...a.target, label: `${a.target.label} ${koreanName(100 + i)} 확인` },
      })),
    };
    const built = buildFactPack(input);
    const build = await medianOf(() => buildFactPack(input));
    const persons = built.pack.facts.filter((f) => f.subject.kind === 'person').length;
    console.info(
      `u34 perf pure: base index ${base.size} texts ${indexMs.toFixed(1)} ms (two-code-point keys), pack ${built.pack.facts.length} facts, ${persons} person facts, ${built.pseudonymCount} pseudonyms, ${fmt(build)}`,
    );
    expect(built.pack.facts.length).toBeLessThanOrEqual(FACT_LIMITS.space);
    expect(built.pseudonymCount).toBeGreaterThan(persons);
    expect(JSON.stringify(built.pack)).not.toContain(koreanName(0));
    expect(build.median).toBeLessThanOrEqual(40 * FACTOR);
  });

  it('answers a cache hit with the names reversed within 300 ms warm (NFR1.343)', async () => {
    const scope = { kind: 'space', key: world.spaceKeys[2]! } as const;
    const service = serviceOf(world);
    const { packHash } = (await service.state(scope, 'ko')).data;
    await service.generate({ scope, lang: 'ko', packHash, regenerate: false });
    await settle();
    const get = await medianOf(() => service.state(scope, 'ko'));
    const post = await medianOf(() =>
      service.generate({ scope, lang: 'ko', packHash, regenerate: false }),
    );
    const done = (await service.state(scope, 'ko')).data;
    console.info(`u34 perf cache hit + reverse: GET ${fmt(get)}, POST ${fmt(post)}`);
    expect(done.state).toBe('done');
    expect(done.briefing?.summary?.text).not.toContain('사람 ');
    expect(get.median).toBeLessThanOrEqual(300 * FACTOR);
    expect(post.median).toBeLessThanOrEqual(300 * FACTOR);
  });
});
