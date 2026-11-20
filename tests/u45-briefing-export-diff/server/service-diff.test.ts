import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U45 BriefingService diff (AC13.2.1, AC13.2.2; BR453.1, BR453.4, BR453.6; NFR2.455, NFR2.456,
// NFR2.457, NFR6.452, NFR6.453; performance-design.md PD-1; security-design.md SD-3, SD-4;
// reliability-design.md RD-3): both done branches (the current key and the latest one) carry the
// diff from the previous entry of the same scope and language; the first briefing, an all-dropped
// one and a sample carry none; the diff has exactly its keys and none of the previous summary or
// kept items; the previous table is read without renewing the LRU; a restarted service compares
// with a previous entry that lost its table (pseudonymsKept); a damaged previous entry means no
// diff and the same log lines; a GET beside a POST is whole or without a diff; the cache files
// keep their shape. Made-up doors, port answers and cache entries only.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { BriefingState, Fact, FactPack } from '../../../src/shared/contracts/index.ts';
import { BRIEFINGS_DIR, createBriefingCacheStore } from '../../../src/server/app-settings/index.ts';
import {
  encodeEntry,
  type BriefingCacheEntry,
} from '../../../src/server/u11-briefing/briefing/cache-codec.ts';
import { fileNameOf, keyIdOf } from '../../../src/server/u11-briefing/briefing/key.ts';
import { FAKE_MODEL_CONFIG } from '../../../src/server/u11-briefing/briefing/port.ts';
import { promptFor } from '../../../src/server/u11-briefing/briefing/prompt.ts';
import type { BriefingService } from '../../../src/server/u11-briefing/briefing/service.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';
import {
  briefingSetup,
  briefingSnapshot,
  OPEN,
  settle,
  SPACE_KEY,
  spaceScope,
  testPort,
  type TestPort,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { controlledSetup } from '../../u36-briefing-controls/fixtures/controls-setup.ts';

let tmp: TmpDataDir;
beforeEach(() => {
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
});
afterEach(() => tmp.cleanup());

const dir = () => join(tmp.dataDir, BRIEFINGS_DIR);
const disk = () =>
  createBriefingCacheStore({ dataDir: tmp.dataDir, logger: memoryLogger().logger });
const real = () => briefingSnapshot({ dataMode: 'real' });
const body = (packHash: string) => ({
  scope: spaceScope,
  lang: 'ko' as const,
  packHash,
  regenerate: false,
});

/**
 * Distinct (source, label) targets among the pack's intent and stage facts, in pack order (four in
 * this world: the open intent's status, wait and cost, and its stage's dwell time).
 */
function targets(pack: FactPack): Fact[] {
  const seen = new Set<string>();
  return pack.facts.filter((f) => {
    const key = JSON.stringify([f.source, f.subject.label]);
    if (!['intent', 'stage'].includes(f.subject.kind) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * A port whose answer cites targets of the pack it gets: `pick` names the target places of the
 * three items, `tag` starts every text (texts carry no digits, so the checks keep them).
 */
function citingPort(script: { tag: string; pick: number[]; dropAll?: boolean }[]): TestPort {
  const port = testPort();
  port.generate = async (input) => {
    port.calls.push(input);
    const { tag, pick, dropAll } = script.shift()!;
    const facts = targets(input.pack);
    const one = (text: string, fact: Fact | undefined) => ({
      text: `${tag} ${text}`,
      factIds: dropAll === true ? [] : [fact!.id],
    });
    const words = ['하나', '둘', '셋', '넷', '다섯'];
    return {
      ok: true,
      output: {
        summary: one('요약', facts[0]),
        verdict: 'watch',
        items: pick.map((p, i) => one(words[i]!, facts[p])),
        anomalyNotes: [one('특이점', facts[0])],
        nextDecisions: [],
      },
      usage: { inputTokens: 10, outputTokens: 4 },
      stopReason: 'end_turn',
    };
  };
  return port;
}

const pseudonymsOf = (service: BriefingService) =>
  (service as unknown as { pseudonyms: Map<string, unknown> }).pseudonyms;
const realSlot = (service: BriefingService) =>
  (
    service as unknown as {
      slots: { real: { entries: Map<string, { data: BriefingCacheEntry }> } };
    }
  ).slots.real;

/** Two briefings of the open space: A (waits 5) then, an hour of data later, B (waits 6). */
async function twoBriefings(options: { disk?: boolean } = {}) {
  const waits: Record<string, number> = { [OPEN]: 5 };
  const port = citingPort([
    { tag: '가', pick: [0, 1, 2] },
    { tag: '나', pick: [0, 1, 3] },
  ]);
  const setup = briefingSetup({
    snapshot: real(),
    waitHours: waits,
    port,
    ...(options.disk === true ? { disk: disk() } : {}),
  });
  const first = (await setup.service.state(spaceScope, 'ko')).data;
  await setup.service.generate(body(first.packHash));
  await settle();
  setup.clock.advance(60_000);
  waits[OPEN] = 6;
  const second = (await setup.service.state(spaceScope, 'ko')).data;
  await setup.service.generate(body(second.packHash));
  await settle();
  await setup.service.idle();
  return { setup, waits, a: first.packHash, b: second.packHash };
}

describe('U45 diff in the done answers (AC13.2.1, BR453.6, SD-3)', () => {
  it('adds the diff to a done answer of the current key with exactly its keys', async () => {
    const { setup, b } = await twoBriefings();
    const answer = (await setup.service.state(spaceScope, 'ko')).data;
    expect([answer.state, answer.dataChanged, answer.packHash]).toEqual(['done', false, b]);
    const diff = answer.briefing!.diff!;
    expect(Object.keys(diff)).toEqual(['previousGeneratedAt', 'newItems', 'goneItems']);
    expect(diff.previousGeneratedAt).toBe('2026-11-04T10:30:00.000Z');
    expect(diff.newItems).toEqual([2]);
    expect(diff.goneItems.map((s) => s.text)).toEqual(['가 셋']);
    expect(Object.keys(diff.goneItems[0]!)).toEqual(['text', 'evidence']);
    // Only the gone item of the previous briefing travels: no summary, note or kept item of it.
    const json = JSON.stringify(answer);
    for (const text of ['가 요약', '가 특이점', '가 하나', '가 둘']) {
      expect(json).not.toContain(text);
    }
  });

  it('adds the diff to the latest entry shown as changed data, compared with the one before', async () => {
    const { setup, waits } = await twoBriefings();
    waits[OPEN] = 7;
    const answer = (await setup.service.state(spaceScope, 'ko')).data;
    expect([answer.state, answer.dataChanged]).toEqual(['done', true]);
    expect(answer.briefing!.items.map((s) => s.text)).toEqual(['나 하나', '나 둘', '나 셋']);
    expect(answer.briefing!.diff?.goneItems.map((s) => s.text)).toEqual(['가 셋']);
  });

  it('adds no diff to the first briefing, nor to the first one shown as changed data (AC13.2.2)', async () => {
    const waits: Record<string, number> = { [OPEN]: 5 };
    const setup = briefingSetup({
      snapshot: real(),
      waitHours: waits,
      port: citingPort([{ tag: '가', pick: [0, 1, 2] }]),
    });
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    const posted = await setup.service.generate(body(packHash));
    expect(posted.status).toBe(202);
    await settle();
    const first = (await setup.service.state(spaceScope, 'ko')).data;
    expect(first.state).toBe('done');
    expect('diff' in first.briefing!).toBe(false);
    waits[OPEN] = 6;
    const changed = (await setup.service.state(spaceScope, 'ko')).data;
    expect([changed.dataChanged, 'diff' in changed.briefing!]).toEqual([true, false]);
  });

  it('adds no diff to an all-dropped briefing and none in sample mode', async () => {
    const waits: Record<string, number> = { [OPEN]: 5 };
    const port = citingPort([
      { tag: '가', pick: [0, 1, 2] },
      { tag: '나', pick: [0, 1, 2], dropAll: true },
    ]);
    const setup = briefingSetup({ snapshot: real(), waitHours: waits, port });
    await setup.service.generate(body((await setup.service.state(spaceScope, 'ko')).data.packHash));
    await settle();
    setup.clock.advance(60_000);
    waits[OPEN] = 6;
    await setup.service.generate(body((await setup.service.state(spaceScope, 'ko')).data.packHash));
    await settle();
    const dropped = (await setup.service.state(spaceScope, 'ko')).data;
    expect([dropped.briefing?.allDropped, dropped.briefing?.diff]).toEqual([true, undefined]);

    const one = (text: string) => ({ text, factIds: ['f-1'] });
    const samples = JSON.stringify({
      schemaVersion: 1,
      marker: 'atlas-briefing-samples-v1',
      samples: [
        {
          scope: spaceScope,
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
    const sample = await controlledSetup({ fakeFlag: false, samples });
    const ready = (await sample.service.state(spaceScope, 'ko')).data;
    const done = await sample.service.generate(body(ready.packHash));
    expect([done.data.state, done.data.sample, 'diff' in done.data.briefing!]).toEqual([
      'done',
      true,
      false,
    ]);
    const again = (await sample.service.state(spaceScope, 'ko')).data;
    expect([again.state, 'diff' in again.briefing!]).toEqual(['done', false]);
  });
});

describe('U45 previous pseudonym table (NFR2.455, NFR2.456, SD-4)', () => {
  it('reads the previous table without renewing it; the shown table goes to the end', async () => {
    const { setup, a, b } = await twoBriefings();
    const tables = pseudonymsOf(setup.service);
    // Put the previous pack's table last and the shown one first, then answer a GET with a diff.
    const aTable = tables.get(a)!;
    tables.delete(a);
    tables.set(a, aTable);
    const before = [...tables.keys()];
    expect(before.at(-1)).toBe(a);
    const answer = (await setup.service.state(spaceScope, 'ko')).data;
    expect(answer.briefing?.diff).toBeDefined();
    const after = [...tables.keys()];
    expect(after.at(-1)).toBe(b);
    expect(after.indexOf(a)).toBe(before.filter((k) => k !== b).indexOf(a));
  });

  it('compares with a previous entry that lost its table after a restart (pseudonymsKept)', async () => {
    mkdirSync(dir(), { mode: 0o700 });
    const probe = briefingSetup({ snapshot: real() });
    const shownHash = (await probe.service.state(spaceScope, 'ko')).data.packHash;
    const person = {
      factId: 'f-2',
      label: '사람 2',
      value: 3,
      unit: 'count',
      source: 'u4.events.humanDecisionsByPerson',
    };
    const previous: BriefingCacheEntry = {
      version: 2,
      estimatedCostCents: null,
      key: {
        scopeKind: 'space',
        scopeKey: SPACE_KEY,
        lang: 'ko',
        packHash: '1'.repeat(64),
        modelId: FAKE_MODEL_CONFIG.modelId,
        promptVersion: promptFor('space').version,
      },
      generatedAt: '2026-11-04T08:00:00.000Z',
      asOf: '2026-11-04T08:00:00.000Z',
      model: 'fake',
      usage: { inputTokens: 1, outputTokens: 1 },
      briefing: {
        summary: { text: '이전 요약', factIds: ['f-2'], evidence: [person] },
        verdict: 'watch',
        items: [{ text: '사람 2의 결정 세 건', factIds: ['f-2'], evidence: [person] }],
        anomalyNotes: [],
        nextDecisions: [],
        droppedCount: 0,
        allDropped: false,
      },
    };
    writeFileSync(join(dir(), fileNameOf(keyIdOf(previous.key))), encodeEntry(previous), {
      mode: 0o600,
    });
    const setup = briefingSetup({
      snapshot: real(),
      disk: disk(),
      port: citingPort([{ tag: '나', pick: [0, 1, 2] }]),
    });
    await setup.service.startLoading();
    const shown = (await setup.service.state(spaceScope, 'ko')).data;
    expect([shown.packHash, shown.dataChanged, shown.briefing?.diff]).toEqual([
      shownHash,
      true,
      undefined,
    ]);
    await setup.service.generate(body(shownHash));
    await settle();
    const answer = (await setup.service.state(spaceScope, 'ko')).data;
    const diff = answer.briefing!.diff!;
    expect(diff).toEqual({
      previousGeneratedAt: '2026-11-04T08:00:00.000Z',
      newItems: [0, 1, 2],
      goneItems: [{ text: '사람 2의 결정 세 건', evidence: [person] }],
      pseudonymsKept: true,
    });
    expect(answer.briefing!.pseudonymsKept).toBeUndefined();
  });
});

describe('U45 a previous entry that cannot be read, two tabs, files (RD-3, NFR6.452, NFR6.453)', () => {
  it('answers 200 without a diff and without a new log line when the previous items are gone', async () => {
    const { setup, a } = await twoBriefings();
    const slot = realSlot(setup.service);
    const [keyId, entry] = [...slot.entries.entries()].find(([, e]) => e.data.key.packHash === a)!;
    slot.entries.set(keyId, {
      ...entry,
      data: { ...entry.data, briefing: { ...entry.data.briefing, items: undefined as never } },
    });
    const lines = setup.log.lines().length;
    const answer = await setup.service.state(spaceScope, 'ko');
    expect([answer.status, answer.data.state, answer.data.briefing?.diff]).toEqual([
      200,
      'done',
      undefined,
    ]);
    expect(setup.log.lines()).toHaveLength(lines);
    // A previous entry that left the slot (another tab's prune) is no previous either.
    slot.entries.delete(keyId);
    expect((await setup.service.state(spaceScope, 'ko')).data.briefing?.diff).toBeUndefined();
  });

  it('answers a GET beside a POST whole: both 200 or 202, the diff complete or absent', async () => {
    const { setup, waits } = await twoBriefings();
    setup.port.generate = citingPort([{ tag: '다', pick: [0, 2, 3] }]).generate;
    const before = (await setup.service.state(spaceScope, 'ko')).data;
    waits[OPEN] = 8;
    setup.clock.advance(60_000);
    const fresh = (await setup.service.state(spaceScope, 'ko')).data;
    const [post, get] = await Promise.all([
      setup.service.generate(body(fresh.packHash)),
      setup.service.state(spaceScope, 'ko'),
    ]);
    expect([post.status, get.status]).toEqual([202, 200]);
    const whole = (s: BriefingState) => {
      const diff = s.briefing?.diff;
      if (diff === undefined) return true;
      return (
        diff.newItems.every((i) => i < s.briefing!.items.length) &&
        diff.goneItems.every((g) => g.text.length > 0)
      );
    };
    expect(whole(get.data)).toBe(true);
    await settle();
    const after = await setup.service.state(spaceScope, 'ko');
    expect([after.status, after.data.state]).toEqual([200, 'done']);
    expect(whole(after.data)).toBe(true);
    expect(after.data.briefing?.diff?.previousGeneratedAt).toBe(before.briefing?.generatedAt);
  });

  it('keeps the cache files and the log fields as they were (no diff stored, no new line)', async () => {
    const { setup } = await twoBriefings({ disk: true });
    const events = new Set(setup.log.lines().map((l) => l.event));
    const answer = (await setup.service.state(spaceScope, 'ko')).data;
    expect(answer.briefing?.diff).toBeDefined();
    const files = readdirSync(dir()).filter((n) => n.endsWith('.json'));
    expect(files).toHaveLength(2);
    for (const name of files) {
      const text = readFileSync(join(dir(), name), 'utf8');
      expect(Object.keys(JSON.parse(text) as object).sort()).toEqual([
        'asOf',
        'briefing',
        'estimatedCostCents',
        'generatedAt',
        'key',
        'model',
        'usage',
        'version',
      ]);
      expect(text).not.toContain('previousGeneratedAt');
    }
    expect(new Set(setup.log.lines().map((l) => l.event))).toEqual(events);
    expect(JSON.stringify(setup.log.lines())).not.toContain('가 셋');
  });
});
