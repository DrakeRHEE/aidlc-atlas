// U33 cache (AC3.4.1-AC3.4.3, AC3.4.5; BR336.1-BR336.3; reliability-design.md sections 4-5;
// scalability-design.md section 3) with the real briefing cache store in a temporary app data
// folder: a re-read inside the same hour reuses the key (no call), one changed fact calls once,
// real mode writes briefings/<keyId>.json and a restarted service answers from it, sample mode
// writes nothing, a failed write keeps the entry in memory and is written again after the next
// success, start-up cleans temporary, broken and expired files and keeps 200 at most, requests
// wait 2 s at most for loading, and close() waits 2 s at most for the queue. Made-up values.
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BRIEFINGS_DIR, createBriefingCacheStore } from '../../../src/server/app-settings/index.ts';
import { nodeWriteOps } from '../../../src/server/app-settings/sections.ts';
import {
  encodeEntry,
  type BriefingCacheEntry,
} from '../../../src/server/u11-briefing/briefing/cache-codec.ts';
import { fileNameOf, keyIdOf } from '../../../src/server/u11-briefing/briefing/key.ts';
import {
  BRIEFING_MAX_ITEMS,
  CLOSE_WAIT_MS,
  LOAD_WAIT_MS,
  type BriefingDiskCache,
} from '../../../src/server/u11-briefing/briefing/service.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';
import {
  briefingSetup,
  briefingSnapshot,
  fakeClock,
  OPEN,
  restamp,
  settle,
  spaceScope,
  testPort,
} from '../fixtures/briefing-doors.ts';

let tmp: TmpDataDir;
beforeEach(() => {
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
});
afterEach(() => tmp.cleanup());

const dir = () => join(tmp.dataDir, BRIEFINGS_DIR);
const disk = (ops = nodeWriteOps) =>
  createBriefingCacheStore({ dataDir: tmp.dataDir, logger: memoryLogger().logger, ops });
const real = (readAt = '2026-11-04T10:20:00.000Z') =>
  briefingSnapshot({ dataMode: 'real', readAt });
const body = (packHash: string) => ({
  scope: spaceScope,
  lang: 'ko' as const,
  packHash,
  regenerate: false,
});
const discarded = (setup: ReturnType<typeof briefingSetup>) =>
  setup.log
    .lines()
    .filter((l) => l.event === 'briefing-cache-discarded')
    .map((l) => l.reason);

function entryAt(n: number, generatedAt: string): BriefingCacheEntry {
  const sentence = { text: '요약', factIds: ['f-1'], evidence: [] };
  // U35 (RD-4): the codec's entry version is 2, with the cost field (null: the fake has no price).
  return {
    version: 2,
    estimatedCostCents: null,
    key: {
      scopeKind: 'space',
      scopeKey: `github.com/demo-u33/other/s${n}`,
      lang: 'ko',
      packHash: n.toString(16).padStart(64, '0'),
      modelId: 'fake',
      promptVersion: 'u33-1',
    },
    generatedAt,
    asOf: '2026-11-04T09:00:00.000Z',
    model: 'fake',
    usage: { inputTokens: 1, outputTokens: 1 },
    briefing: {
      summary: sentence,
      verdict: 'watch',
      items: [],
      anomalyNotes: [],
      nextDecisions: [],
      droppedCount: 0,
      allDropped: false,
    },
  };
}

const writeEntry = (entry: BriefingCacheEntry): string => {
  const name = fileNameOf(keyIdOf(entry.key));
  writeFileSync(join(dir(), name), encodeEntry(entry), { mode: 0o600 });
  return name;
};

describe('U33 cache key across re-reads (AC3.4.2, BR336.1)', () => {
  it('keeps the key inside the same hour (new snapshot id) and asks anomalies at asOfHour', async () => {
    const asked: string[] = [];
    const setup = briefingSetup({ snapshot: real(), anomalyAsOf: asked });
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate(body(packHash));
    await settle();
    setup.store.set(restamp(real('2026-11-04T10:55:00.000Z'), 'snap-reread'));
    const again = await setup.service.state(spaceScope, 'ko');
    expect(again.data.packHash).toBe(packHash);
    expect(again.data.state).toBe('done');
    expect((await setup.service.generate(body(packHash))).status).toBe(200);
    expect(setup.port.calls).toHaveLength(1);
    expect(new Set(asked)).toEqual(new Set(['2026-11-04T10:00:00.000Z']));
  });

  it('calls once more when one fact changes, and shows the new hour as changed data', async () => {
    const waits: Record<string, number> = { [OPEN]: 5 };
    const setup = briefingSetup({ snapshot: real(), waitHours: waits });
    const first = (await setup.service.state(spaceScope, 'ko')).data.packHash;
    await setup.service.generate(body(first));
    await settle();
    waits[OPEN] = 6;
    const second = (await setup.service.state(spaceScope, 'ko')).data.packHash;
    expect(second).not.toBe(first);
    await setup.service.generate(body(second));
    await settle();
    expect(setup.port.calls).toHaveLength(2);
    setup.store.set(restamp(real('2026-11-04T11:05:00.000Z'), 'snap-next-hour'));
    const nextHour = await setup.service.state(spaceScope, 'ko');
    expect(nextHour.data.dataChanged).toBe(true);
  });
});

describe('U33 disk cache (AC3.4.5, BR336.2, SC-5)', () => {
  it('writes the real-mode result to briefings/<keyId>.json and answers from it after a restart', async () => {
    const setup = briefingSetup({ snapshot: real(), disk: disk() });
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate(body(packHash));
    await settle();
    await setup.service.idle();
    const files = readdirSync(dir());
    expect(files).toHaveLength(1);
    expect(files[0]).toMatch(/^[0-9a-f]{32}\.json$/);
    expect(statSync(join(dir(), files[0]!)).mode & 0o777).toBe(0o600);
    const restarted = briefingSetup({ snapshot: real(), disk: disk() });
    await restarted.service.startLoading();
    const answer = await restarted.service.state(spaceScope, 'ko');
    expect(answer.data.state).toBe('done');
    expect(restarted.port.calls).toHaveLength(0);
  });

  it('keeps sample-mode results in memory only (no briefings folder)', async () => {
    const setup = briefingSetup({ snapshot: briefingSnapshot(), disk: disk() });
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate(body(packHash));
    await settle();
    await setup.service.idle();
    expect(setup.service.entryCount('sample')).toBe(1);
    expect(existsSync(dir())).toBe(false);
  });

  it('keeps a failed write in memory and writes it again after the next success', async () => {
    let failing = true;
    const ops = {
      ...nodeWriteOps,
      rename: async (from: string, to: string) => {
        if (failing) throw Object.assign(new Error('disk full'), { code: 'ENOSPC' });
        return nodeWriteOps.rename(from, to);
      },
    };
    const waits: Record<string, number> = { [OPEN]: 5 };
    const setup = briefingSetup({ snapshot: real(), disk: disk(ops), waitHours: waits });
    const first = (await setup.service.state(spaceScope, 'ko')).data.packHash;
    await setup.service.generate(body(first));
    await settle();
    await setup.service.idle();
    expect((await setup.service.state(spaceScope, 'ko')).data.state).toBe('done');
    const failed = setup.log.lines().find((l) => l.event === 'briefing-cache-write-failed');
    expect(failed).toMatchObject({ errorName: 'Error', errorCode: 'ENOSPC' });
    failing = false;
    waits[OPEN] = 7;
    const second = (await setup.service.state(spaceScope, 'ko')).data.packHash;
    await setup.service.generate(body(second));
    await settle();
    await setup.service.idle();
    expect(readdirSync(dir()).filter((n) => n.endsWith('.json'))).toHaveLength(2);
  });
});

describe('U33 start-up loading (NFR6.335, scalability-design.md section 3)', () => {
  it('sweeps temporary files, deletes broken and expired ones with their reason, keeps others', async () => {
    mkdirSync(dir(), { mode: 0o700 });
    const good = writeEntry(entryAt(1, '2026-11-04T08:00:00.000Z'));
    const expired = writeEntry(entryAt(2, '2026-09-01T00:00:00.000Z'));
    writeFileSync(join(dir(), `${'d'.repeat(32)}.json`), '{"version":1,');
    writeFileSync(
      join(dir(), `${'e'.repeat(32)}.json`),
      JSON.stringify({ ...entryAt(3, '2026-11-04T08:00:00.000Z'), extra: 1 }),
    );
    writeFileSync(join(dir(), `${good}.tmp-1-aa`), 'half');
    writeFileSync(join(dir(), 'notes.txt'), 'keep');
    const setup = briefingSetup({ snapshot: real(), disk: disk() });
    await setup.service.startLoading();
    expect(readdirSync(dir()).sort()).toEqual([good, 'notes.txt'].sort());
    expect(setup.service.entryCount('real')).toBe(1);
    const reasons = discarded(setup);
    expect(reasons.sort()).toEqual(['corrupt', 'expired', 'unknown-field']);
    expect(existsSync(join(dir(), expired))).toBe(false);
  });

  it('keeps at most 200 entries, dropping the oldest', async () => {
    mkdirSync(dir(), { mode: 0o700 });
    const base = Date.parse('2026-11-01T00:00:00.000Z');
    const names = Array.from({ length: BRIEFING_MAX_ITEMS + 2 }, (_, n) =>
      writeEntry(entryAt(n, new Date(base + n * 60_000).toISOString())),
    );
    const setup = briefingSetup({ snapshot: real(), disk: disk() });
    await setup.service.startLoading();
    expect(setup.service.entryCount('real')).toBe(BRIEFING_MAX_ITEMS);
    expect(readdirSync(dir())).toHaveLength(BRIEFING_MAX_ITEMS);
    expect(existsSync(join(dir(), names[0]!))).toBe(false);
    expect(existsSync(join(dir(), names[1]!))).toBe(false);
    expect(existsSync(join(dir(), names[2]!))).toBe(true);
  });

  it('answers from memory after waiting 2 s at most for a loading that hangs', async () => {
    const hanging: BriefingDiskCache = {
      enabled: () => true,
      list: () => new Promise(() => undefined),
      load: async () => ({ kind: 'none' }),
      write: async () => 'written',
      remove: async () => undefined,
      sweepTemp: async () => 0,
    };
    const clock = fakeClock();
    const setup = briefingSetup({ snapshot: real(), disk: hanging, clock });
    void setup.service.startLoading();
    let answered = false;
    const pending = setup.service.state(spaceScope, 'ko').then((a) => {
      answered = true;
      return a;
    });
    await settle();
    expect(answered).toBe(false);
    clock.advance(LOAD_WAIT_MS);
    expect((await pending).data.state).toBe('ready');
  });

  it('turns the disk cache off with an unreadable line when the folder cannot be listed', async () => {
    const broken: BriefingDiskCache = {
      enabled: () => true,
      list: async () => {
        throw Object.assign(new Error('denied'), { code: 'EACCES' });
      },
      load: async () => ({ kind: 'none' }),
      write: async () => {
        throw new Error('must not write');
      },
      remove: async () => undefined,
      sweepTemp: async () => 0,
    };
    const setup = briefingSetup({ snapshot: real(), disk: broken });
    await setup.service.startLoading();
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate(body(packHash));
    await settle();
    await setup.service.idle();
    expect(discarded(setup)).toEqual(['unreadable']);
    expect(setup.log.lines().some((l) => l.event === 'briefing-cache-write-failed')).toBe(false);
  });

  it('waits 2 s at most for the write queue on close()', async () => {
    const slow: BriefingDiskCache = {
      enabled: () => true,
      list: async () => [],
      load: async () => ({ kind: 'none' }),
      write: () => new Promise(() => undefined),
      remove: async () => undefined,
      sweepTemp: async () => 0,
    };
    const clock = fakeClock();
    const setup = briefingSetup({ snapshot: real(), disk: slow, clock, port: testPort() });
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate(body(packHash));
    await settle();
    let closed = false;
    const closing = setup.service.close().then(() => (closed = true));
    await settle();
    expect(closed).toBe(false);
    clock.advance(CLOSE_WAIT_MS);
    await closing;
    expect(closed).toBe(true);
  });
});
