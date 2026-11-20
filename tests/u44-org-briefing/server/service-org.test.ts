import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U44 org service (BR441.2-BR441.4, BR442.6, BR442.9, BR443.1, BR445.1; PD-1, PD-7; NFR1.447-
// NFR1.449, NFR2.441-NFR2.444, NFR6.444, NFR10.441, NFR10.442):
//   - the org pack memo: a second request at the same hour reads no material door, a new snapshot
//     or the next hour (same snapshot id, new readAt) builds once, another language builds none;
//     a build that ends after the snapshot moved on never takes the slot; a hit renews the pack's
//     pseudonym table; clearMemo() empties the slot;
//   - five POSTs of (org, ko) at once call the port once; an org and a space POST at once with one
//     generation left call it once and block the other with count-limit; the U36 count table's
//     org row (a sent success and a sent refusal count, a blocked consent counts nothing);
//   - the org key uses u44-2 (u44-1 before Build and Test loop-back 2) and the org instructions
//     reach the port;
//   - on the 300-people world: the preview's pseudonym count is the label pseudonyms' and there is
//     no person fact; no real name from any label source (intent, space, project, the ' #2' case,
//     an e-mail form) and no record text reaches the pack;
//   - rollback: a U44 org cache file is corrupt to the frozen earlier rule, and the service
//     removes such a file at start-up while it reads the space file beside it;
//   - the token worst case of a 150-fact org pack with 120-code-point labels stays within 40,000.
// Every value is made up; nothing leaves the process.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { BRIEFINGS_DIR, createBriefingCacheStore } from '../../../src/server/app-settings/index.ts';
import { buildFactPack } from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import { FAKE_MODEL_CONFIG } from '../../../src/server/u11-briefing/briefing/port.ts';
import {
  ORG_BRIEFING_INSTRUCTIONS,
  ORG_PROMPT_VERSION,
} from '../../../src/server/u11-briefing/briefing/prompt.ts';
import {
  BriefingService,
  requestTokensOf,
} from '../../../src/server/u11-briefing/briefing/service.ts';
import { DEFAULT_BRIEFING_SETTINGS } from '../../../src/server/u11-briefing/briefing/settings-rules.ts';
import { UsageLedger } from '../../../src/server/u11-briefing/briefing/usage-ledger.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';
import {
  briefingSnapshot,
  restamp,
  settle,
  spaceScope,
  testPort,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { AS_OF } from '../../u33-briefing-thread/fixtures/briefing-world.ts';
import { AS_OF_HOUR, anomalyInput, SAMPLE_TEXT } from '../../u33-briefing-thread/fixtures/packs.ts';
import {
  consentOf,
  memorySections,
  PROFILE,
} from '../../u36-briefing-controls/fixtures/controls-setup.ts';
import { LOOSE_EMAIL, orgWorld, type OrgWorld } from '../fixtures/org-world.ts';
import { ORG_SCOPE, orgControlled, orgSetup } from '../fixtures/org-setup.ts';

const stateOf = (s: { service: BriefingService }, lang: 'ko' | 'en' = 'ko') =>
  s.service.state(ORG_SCOPE, lang);

describe('U44 org pack memo (PD-1, NFR1.448)', () => {
  it('reads no door again at the same hour, once for a new snapshot, none for another language', async () => {
    const s = orgSetup();
    await stateOf(s);
    const first = { directory: s.calls.directory, builds: s.service.packBuilds };
    await stateOf(s);
    await stateOf(s, 'en');
    expect([s.calls.directory, s.service.packBuilds]).toEqual([first.directory, first.builds]);
    s.store.set(restamp(s.store.get(), 'snap-u44-2'));
    await stateOf(s);
    await stateOf(s, 'en');
    expect(s.service.packBuilds).toBe(first.builds + 1);
  });

  it('builds once more when the hour passes on the same snapshot id (real mode)', async () => {
    const s = orgSetup({ snapshot: briefingSnapshot({ dataMode: 'real' }) });
    await stateOf(s);
    const builds = s.service.packBuilds;
    s.store.set(restamp(s.store.get(), 'snap-u33', '2026-11-04T11:05:00.000Z'));
    const next = await stateOf(s);
    await stateOf(s);
    expect(s.service.packBuilds).toBe(builds + 1);
    expect(next.data.state).toBe('ready');
    s.service.clearMemo();
    await stateOf(s);
    expect(s.service.packBuilds).toBe(builds + 2);
  });

  it('keeps a build that ended after the snapshot moved on out of the slot', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const s = orgSetup({ gate });
    const late = stateOf(s);
    await settle();
    s.store.set(restamp(s.store.get(), 'snap-u44-new'));
    const fresh = stateOf(s);
    await settle();
    release();
    const [a, b] = await Promise.all([late, fresh]);
    expect([a.data.state, b.data.state]).toEqual(['ready', 'ready']);
    const builds = s.service.packBuilds;
    const directory = s.calls.directory;
    await stateOf(s);
    expect([s.service.packBuilds, s.calls.directory]).toEqual([builds, directory]);
  });

  it('renews the pseudonym table on a hit (one look-up per request)', async () => {
    const s = orgSetup();
    await stateOf(s);
    const keep = vi.spyOn(
      s.service as unknown as { keepPseudonyms(hash: string, entries: unknown): void },
      'keepPseudonyms',
    );
    await stateOf(s);
    await stateOf(s, 'en');
    expect(keep).toHaveBeenCalledTimes(2);
    expect(s.service.pseudonymTableCount).toBe(1);
  });
});

describe('U44 org jobs and counts (NFR1.447, NFR1.449, NFR10.442)', () => {
  // Build and Test loop-back 2: the org version moved from u44-1 to u44-2.
  it('calls the port once for five POSTs of (org, ko) at once, with u44-2 and the org text', async () => {
    const s = orgSetup();
    const { packHash } = (await stateOf(s)).data;
    const posts = Array.from({ length: 5 }, () =>
      s.service.generate({ scope: ORG_SCOPE, lang: 'ko', packHash, regenerate: false }),
    );
    const answers = await Promise.all(posts);
    await settle();
    expect(answers.map((a) => a.status)).toEqual([202, 202, 202, 202, 202]);
    expect(s.port.calls).toHaveLength(1);
    expect(s.port.calls[0]!.instructions).toBe(ORG_BRIEFING_INSTRUCTIONS);
    const done = await stateOf(s);
    expect(done.data.state).toBe('done');
    const started = s.log.lines().find((l) => l.event === 'briefing-job-started');
    expect([started?.scopeKind, ORG_PROMPT_VERSION]).toEqual(['org', 'u44-2']);
  });

  it('keeps one generation left to one call when an org and a space POST come at once', async () => {
    const s = await orgControlled({ controls: { periodLimit: 1 } });
    const org = (await stateOf(s)).data.packHash;
    const space = (await s.service.state(spaceScope, 'ko')).data.packHash;
    const [a, b] = await Promise.all([
      s.service.generate({ scope: ORG_SCOPE, lang: 'ko', packHash: org, regenerate: false }),
      s.service.generate({ scope: spaceScope, lang: 'ko', packHash: space, regenerate: false }),
    ]);
    await settle(10);
    const states = [a.data.state, b.data.state].sort();
    expect(states).toEqual(['blocked', 'generating']);
    expect([a, b].find((x) => x.data.state === 'blocked')?.data.outcome?.code).toBe('count-limit');
    expect(s.port.calls).toHaveLength(1);
    expect(s.ledger.size).toBe(1);
  });

  it('counts an org call that went out - a success and a refusal - and never a blocked one', async () => {
    const port = testPort([{ kind: 'output' }, { kind: 'fail', code: 'refusal' }]);
    const s = await orgControlled({ port });
    const sizes: number[] = [];
    for (const lang of ['ko', 'en'] as const) {
      const { packHash } = (await stateOf(s, lang)).data;
      await s.service.generate({ scope: ORG_SCOPE, lang, packHash, regenerate: false });
      await settle(15);
      await vi.waitFor(() => expect(s.service.runningJobs).toBe(0));
      sizes.push(s.ledger.size);
    }
    expect(sizes).toEqual([1, 2]);
    expect((await stateOf(s, 'en')).data.outcome?.code).toBe('refusal');
    const blocked = await orgControlled({ controls: { consent: null } });
    const { packHash } = (await stateOf(blocked)).data;
    const answer = await blocked.service.generate({
      scope: ORG_SCOPE,
      lang: 'ko',
      packHash,
      regenerate: false,
    });
    expect([answer.data.state, answer.data.outcome?.code, blocked.ledger.size]).toEqual([
      'blocked',
      'consent-required',
      0,
    ]);
  });
});

/** The controlled service (simulation) over a world's doors. */
async function worldService(world: OrgWorld): Promise<BriefingService> {
  const ledger = await UsageLedger.open(memorySections(), { now: () => Date.now() });
  const settings = { ...DEFAULT_BRIEFING_SETTINGS, profileName: PROFILE };
  const controls = { enabled: true, periodLimit: 200, consent: consentOf(settings) };
  return new BriefingService({
    store: world.store,
    doors: world.doors,
    sampleAsOf: Promise.resolve(AS_OF),
    port: testPort(),
    model: FAKE_MODEL_CONFIG,
    real: { port: testPort(), settings: { current: () => settings } },
    controls: {
      fakeFlag: true,
      store: { current: () => controls },
      ledger,
      samples: Promise.resolve(null),
    },
    disk: null,
  });
}

describe('U44 org pack privacy on the 300-people world (BR442.6, BR442.9, NFR2.441-NFR2.442)', () => {
  let plain: OrgWorld;
  let every: OrgWorld;
  beforeAll(() => {
    plain = orgWorld();
    every = orgWorld({ spaceNames: true, projectNames: true, sameTwice: true, emails: true });
    // A made-up record text beside a door answer (an extra field) must never reach the pack.
    const list = every.doors.trace.list.bind(every.doors.trace);
    (every.doors as { trace: unknown }).trace = {
      list: async () => {
        const answer = await list();
        return { ...answer, rows: answer.rows.map((r) => ({ ...r, note: SAMPLE_TEXT })) };
      },
    };
  }, 120_000);

  it('previews the label pseudonyms only, with no person fact', async () => {
    const service = await worldService(plain);
    const preview = (await service.preview(ORG_SCOPE, 'ko')).data;
    const pack = preview.pack!;
    const text = JSON.stringify(pack);
    const numbers = new Set(text.match(/사람 [1-9][0-9]*/g) ?? []);
    expect(pack.facts.filter((f) => f.subject.kind === 'person')).toEqual([]);
    expect(preview.pseudonymCount).toBeGreaterThan(0);
    expect(preview.pseudonymCount).toBe(numbers.size);
    expect(plain.names.filter((n) => text.includes(n))).toEqual([]);
    expect(pack.facts.length).toBeLessThanOrEqual(150);
  });

  it('leaves no real name from any label source and no record text in the pack', async () => {
    const service = await worldService(every);
    const pack = (await service.preview(ORG_SCOPE, 'ko')).data.pack!;
    const text = JSON.stringify(pack);
    expect(every.names.filter((n) => text.includes(n))).toEqual([]);
    expect([text.includes(LOOSE_EMAIL), text.includes(SAMPLE_TEXT)]).toEqual([false, false]);
    const spaces = pack.facts.filter((f) => f.subject.kind === 'space');
    const labels = new Set(spaces.map((f) => f.subject.label));
    expect([...labels].some((l) => l.endsWith(' #2'))).toBe(true);
    expect([...labels].some((l) => l.includes('사람 '))).toBe(true);
  });
});

describe('U44 org rollback (BR445.1, NFR6.444)', () => {
  let tmp: TmpDataDir;
  beforeEach(() => {
    tmp = makeTmpDataDir();
    mkdirSync(tmp.dataDir, { mode: 0o700 });
  });
  afterEach(() => tmp.cleanup());
  const disk = () =>
    createBriefingCacheStore({ dataDir: tmp.dataDir, logger: memoryLogger().logger });

  it('removes an org file the reader refuses at start-up and reads the space file beside it', async () => {
    const real = briefingSnapshot({ dataMode: 'real' });
    const s = orgSetup({ snapshot: real, disk: disk() });
    for (const scope of [ORG_SCOPE, spaceScope] as const) {
      const { packHash } = (await s.service.state(scope, 'ko')).data;
      await s.service.generate({ scope, lang: 'ko', packHash, regenerate: false });
      await settle();
    }
    await s.service.idle();
    const dir = join(tmp.dataDir, BRIEFINGS_DIR);
    const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
    const read = (f: string) => readFileSync(join(dir, f), 'utf8');
    const orgFile = files.find((f) => read(f).includes('"scopeKind":"org"'))!;
    expect(files).toHaveLength(2);
    // The earlier versions refuse the scope kind 'org' (codec-org.test.ts keeps that rule frozen);
    // here the file carries a kind this version refuses the same way.
    const text = read(orgFile).replace('"scopeKind":"org"', '"scopeKind":"organization"');
    writeFileSync(join(dir, orgFile), text, { mode: 0o600 });
    const log = memoryLogger('debug');
    const restarted = orgSetup({ snapshot: real, disk: disk(), log });
    await restarted.service.startLoading();
    expect(restarted.service.entryCount('real')).toBe(1);
    const left = readdirSync(dir).filter((f) => f.endsWith('.json'));
    expect(left).toEqual(files.filter((f) => f !== orgFile));
    const discarded = log.lines().filter((l) => l.event === 'briefing-cache-discarded');
    const reasons = discarded.map((l) => l.reason);
    expect(reasons).toEqual(['corrupt']);
  });
});

describe('U44 token worst case (PD-7, NFR10.441)', () => {
  it('keeps a 150-fact org pack with 120-code-point labels within 40,000 input tokens', () => {
    const label = (n: number) => `${n} ${'가나다라마 Team-'.repeat(12)}`.slice(0, 116);
    const spaces = Array.from({ length: 30 }, (_, i) => ({
      spaceKey: `k/p/${i}`,
      name: 'default',
      project: label(i),
      inProgress: 9,
      complete: 9,
      blocked: 3,
      waitMaxHours: 99,
      cost: { cents: 99_999, hasUnpriced: false, noInfoReason: null },
    }));
    const built = buildFactPack({
      scope: { kind: 'org', label: 'organization' },
      asOfHour: AS_OF_HOUR,
      org: {
        totals: {
          inProgress: 999,
          complete: 999,
          elapsedHours: 99_999,
          waitHours: 99_999,
          humanDecisions: 9_999,
          aiReviews: 9_999,
          changesRequested: 999,
          totalCents: 9_999_999,
          hasUnpriced: true,
          traceStates: ['traced', 'none', 'not-yet', 'partial', 'broken', 'stale'].map((state) => ({
            state,
            count: 999,
          })),
          unresolvedLinks: 99,
        },
        spaces,
      },
      anomalies: Array.from({ length: 20 }, (_, i) =>
        anomalyInput(i, {
          target: { kind: 'intent', label: label(100 + i) },
          evidence: [1, 2, 3].map((v) => ({ value: 9_000 + v, unit: 'cents' as const })),
        }),
      ),
    });
    const tokens = requestTokensOf(built.pack, 'ko');
    const longest = Math.max(...built.pack.facts.map((f) => Array.from(f.subject.label).length));
    const facts = built.pack.facts.length;
    console.info(`u44 token worst: ${facts} facts, ${tokens} tokens, ${longest} cp`);
    expect(built.pack.facts.length).toBeGreaterThanOrEqual(145);
    expect(built.pack.facts.length).toBeLessThanOrEqual(150);
    expect(longest).toBe(120);
    expect(tokens).toBeLessThanOrEqual(40_000);
  });
});
