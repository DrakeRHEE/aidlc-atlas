// U43 evidence row term ids (rules.md BR438.3; performance-design.md PD-6; reliability-design.md
// RD-4): the briefing answer puts the glossary term on an evidence row whose source has one (the
// cost fact) and on no other row; the cache file written in real mode holds no termId, its entry
// is still version 2, and a restarted service reading that file puts the term on again. A test
// port cites the pack's cost and wait facts. Made-up values; no model or network is called.
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { BriefingState } from '../../../src/shared/contracts/index.ts';
import { BRIEFINGS_DIR, createBriefingCacheStore } from '../../../src/server/app-settings/index.ts';
import { CACHE_ENTRY_VERSION } from '../../../src/server/u11-briefing/briefing/cache-codec.ts';
import type {
  BriefingGenerateInput,
  BriefingModelPort,
} from '../../../src/server/u11-briefing/briefing/port.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';
import {
  briefingSetup,
  briefingSnapshot,
  settle,
  spaceScope,
  testPort,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';

let tmp: TmpDataDir;
beforeEach(() => {
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
});
afterEach(() => tmp.cleanup());

const disk = () =>
  createBriefingCacheStore({ dataDir: tmp.dataDir, logger: memoryLogger().logger });

/** A port whose output cites the pack's cost fact and a wait fact (no digits in the text). */
function citingPort(): BriefingModelPort & { calls: BriefingGenerateInput[] } {
  const base = testPort();
  const calls: BriefingGenerateInput[] = [];
  return {
    calls,
    describeRecipient: base.describeRecipient,
    async generate(input) {
      calls.push(input);
      const cost = input.pack.facts.find((f) => f.termId === 'cost')!.id;
      const wait = input.pack.facts.find((f) => f.source === 'u4.aggregate.waitHours')!.id;
      const s = (text: string, factIds: string[]) => ({ text, factIds });
      return {
        ok: true,
        output: {
          summary: s('비용과 대기를 함께 봅니다', [cost, wait]),
          verdict: 'watch',
          items: [s('비용 안건', [cost]), s('대기 안건', [wait]), s('둘 다', [cost, wait])],
          anomalyNotes: [],
          nextDecisions: [],
        },
        usage: { inputTokens: 100, outputTokens: 40 },
        stopReason: 'end_turn',
      };
    },
  };
}

const rowsOf = (state: BriefingState) => state.briefing!.summary!.evidence;

async function doneState(setup: ReturnType<typeof briefingSetup>): Promise<BriefingState> {
  const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
  await setup.service.generate({ scope: spaceScope, lang: 'ko', packHash, regenerate: false });
  await settle();
  const state = (await setup.service.state(spaceScope, 'ko')).data;
  expect(state.state).toBe('done');
  return state;
}

describe('U43 evidence term ids (BR438.3)', () => {
  it('puts the term on the cost row of the answer and on no other row', async () => {
    const setup = briefingSetup({ port: citingPort() as never });
    const rows = rowsOf(await doneState(setup));
    expect(rows).toHaveLength(2);
    const cost = rows.find((r) => r.source.startsWith('u5.ledger.'))!;
    const wait = rows.find((r) => r.source === 'u4.aggregate.waitHours')!;
    expect(cost.termId).toBe('cost');
    expect(Object.hasOwn(wait, 'termId')).toBe(false);
  });

  it('writes no termId into the cache file, which stays a version 2 entry', async () => {
    const setup = briefingSetup({
      snapshot: briefingSnapshot({ dataMode: 'real', readAt: '2026-11-04T10:20:00.000Z' }),
      disk: disk(),
      port: citingPort() as never,
    });
    await doneState(setup);
    await setup.service.idle();
    const files = readdirSync(join(tmp.dataDir, BRIEFINGS_DIR));
    expect(files).toHaveLength(1);
    const text = readFileSync(join(tmp.dataDir, BRIEFINGS_DIR, files[0]!), 'utf8');
    expect(text).not.toContain('termId');
    expect(text).toContain('u5.ledger.');
    expect((JSON.parse(text) as { version: number }).version).toBe(2);
    expect(CACHE_ENTRY_VERSION).toBe(2);
  });

  it('puts the term on again when a restarted service answers from the file', async () => {
    const snapshot = briefingSnapshot({ dataMode: 'real', readAt: '2026-11-04T10:20:00.000Z' });
    const first = briefingSetup({ snapshot, disk: disk(), port: citingPort() as never });
    await doneState(first);
    await first.service.idle();
    const restarted = briefingSetup({ snapshot, disk: disk(), port: citingPort() as never });
    restarted.service.startLoading();
    const state = (await restarted.service.state(spaceScope, 'ko')).data;
    expect(state.state).toBe('done');
    expect(rowsOf(state).find((r) => r.source.startsWith('u5.ledger.'))?.termId).toBe('cost');
  });
});
