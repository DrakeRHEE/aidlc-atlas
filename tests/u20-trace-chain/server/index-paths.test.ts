// U20 index plumbing (BR123.1, NFR6.204, NFR1.205; reliability-design.md section 2;
// scalability-design.md): the four answer paths - list read, detail read, LRU hit, signature
// reuse hit - carry the same traceState for the same snapshot; a reuse hit after a completion
// transition is not stale (completed is evaluated at answer time); and a code-generation file
// pushed past the 200-file cap counts as absent at the readIntentTrace level (cap -> judgement).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createSafeFs,
  createTraceLimiter,
  readIntentTrace,
} from '../../../src/server/record-reader/index.ts';
import {
  isCodeGenTraceabilityPath,
  decideTraceState,
  deriveCodeGenReadUncertain,
} from '../../../src/server/u9-traceability/trace-state.ts';
import type { TraceListRow, TraceView } from '../../../src/shared/contracts/index.ts';
import { linked, linkedFiles, empty } from '../../u9-traceability/fixtures/intents.ts';
import {
  call,
  enc,
  keyOf,
  readWorkspace,
  tempWorkspace,
  u9App,
  type IntentSpec,
  type TempWorkspace,
  type U9App,
} from '../../u9-traceability/fixtures/u9-setup.ts';

const CG = 'construction/u1-api/code-generation/traceability.json';

/** An in-flight intent with trace files but no unit code-generation file (the not-yet case). */
function noCodeGen(dirName: string): IntentSpec {
  const files = { ...linkedFiles(2) };
  delete (files as Record<string, string>)[CG];
  return { dirName, status: 'in-flight', files };
}

let ws: TempWorkspace;
let server: U9App;
beforeAll(async () => {
  ws = tempWorkspace([
    linked('261001-cg-inflight', 1, 'in-flight'), // in-flight with a code-generation file
    noCodeGen('261002-not-yet'), // in-flight without one
    linked('261003-complete', 1, 'complete'), // complete
    empty('261004-none'), // no trace file at all
  ]);
  server = await u9App(await readWorkspace(ws.root, 'snap-paths'));
}, 30_000);
afterAll(async () => {
  await server.cleanup();
  ws.cleanup();
});

const stateOfList = async (dir: string) => {
  const rows = (await call(server.app, '/api/v1/trace/intents')).body.data as TraceListRow[];
  return rows.find((r) => r.intentKey === keyOf(server.store.get(), dir))!.traceState;
};
const stateOfDetail = async (dir: string) => {
  const key = keyOf(server.store.get(), dir);
  const res = await call(server.app, `/api/v1/intents/${enc(key)}/trace`);
  expect(res.status).toBe(200);
  return (res.body.data as TraceView).traceState;
};

describe('U20 four answer paths agree (NFR6.204)', () => {
  it('judges the same traceState on the list read, the detail read, the cache hit and the reuse hit', async () => {
    const expected: Array<[string, string]> = [
      ['261001-cg-inflight', 'traced'], // AC7.3.3: in-flight + code-generation file
      ['261002-not-yet', 'not-yet'],
      ['261003-complete', 'traced'], // AC7.3.2
      ['261004-none', 'none'],
    ];
    // Path 1 - list read (fresh server: every row judged by readSummary).
    for (const [dir, state] of expected) expect(await stateOfList(dir), dir).toBe(state);
    const listReads = server.u9.index.counts.listReads;
    expect(listReads).toBeGreaterThan(0);
    // Path 2 - detail read (first C15 of each intent reads and builds the chain).
    for (const [dir, state] of expected) expect(await stateOfDetail(dir), dir).toBe(state);
    expect(server.u9.index.counts.detailReads).toBeGreaterThan(0);
    // Path 3 - LRU hit (second C15 answers from the cached chain, no new read).
    const detailReads = server.u9.index.counts.detailReads;
    for (const [dir, state] of expected) expect(await stateOfDetail(dir), dir).toBe(state);
    expect(server.u9.index.counts.detailReads).toBe(detailReads);
    // Path 4 - signature reuse hit (a new snapshot over unchanged files reuses the summaries).
    server.store.set(Object.freeze({ ...(await readWorkspace(ws.root, 'snap-paths-2')) }));
    const reused = server.u9.index.counts.reused;
    for (const [dir, state] of expected) expect(await stateOfList(dir), dir).toBe(state);
    expect(server.u9.index.counts.reused).toBeGreaterThan(reused);
  }, 30_000);

  it('does not go stale on a reuse hit after a completion transition (NFR6.204)', async () => {
    // Only intents.json changes (status in-flight -> complete): the trace files and their
    // signature stay, so the next list build reuses the summaries - and the judgement still
    // moves on, because completed is evaluated at answer time from the snapshot.
    // U26 (BR241.2, replacing U20 AC7.3.2 for this cell only): the intent has trace files but no
    // code-generation file and its read is certain, so on completion it moves to before-tracing
    // (it moved to traced before U26). The same four assertions check the same transition.
    expect(await stateOfList('261002-not-yet')).toBe('not-yet');
    const intents = [
      { dir: '261001-cg-inflight', status: 'in-flight' },
      { dir: '261002-not-yet', status: 'complete' }, // the transition
      { dir: '261003-complete', status: 'complete' },
      { dir: '261004-none', status: 'in-flight' },
    ];
    writeFileSync(
      join(ws.root, 'aidlc', 'spaces', 'default', 'intents', 'intents.json'),
      JSON.stringify(
        intents.map((intent, i) => ({
          uuid: `0199${String(i).padStart(4, '0')}-0000-7000-8000-000000000000`,
          slug: intent.dir.replace(/^\d+-/, ''),
          dirName: intent.dir,
          scope: 'feature',
          status: intent.status,
        })),
        null,
        2,
      ),
    );
    server.store.set(await readWorkspace(ws.root, 'snap-paths-3'));
    const reused = server.u9.index.counts.reused;
    const listReads = server.u9.index.counts.listReads;
    expect(await stateOfList('261002-not-yet')).toBe('before-tracing');
    expect(server.u9.index.counts.reused).toBeGreaterThan(reused); // served by the reuse path
    expect(server.u9.index.counts.listReads).toBe(listReads); // no re-read of the files
    expect(await stateOfDetail('261002-not-yet')).toBe('before-tracing'); // C15 agrees (answer-time completed)
  }, 30_000);
});

describe('U20 cap boundary at the readIntentTrace level (NFR1.205)', () => {
  it('counts a code-generation file pushed past the 200-file cap as absent: not-yet', async () => {
    // 200 functional-design files sort before construction/zz-cap/..., so the one
    // code-generation file is the 201st candidate and is cut by the cap.
    const files: Record<string, string> = {};
    for (let i = 1; i <= 200; i += 1) {
      files[`construction/u${String(i).padStart(3, '0')}-fd/functional-design/traceability.json`] =
        '{"coverage": []}';
    }
    files['construction/zz-cap/code-generation/traceability.json'] = '{"coverage": []}';
    const capWs = tempWorkspace([{ dirName: '261105-cap', status: 'in-flight', files }]);
    try {
      const records = await readIntentTrace(
        {
          sourceId: 'cap',
          workspaceRoot: capWs.root,
          intentDirRelative: 'aidlc/spaces/default/intents/261105-cap',
        },
        {
          fs: await createSafeFs(capWs.root),
          limiter: createTraceLimiter(4),
          signal: new AbortController().signal,
        },
      );
      expect(records.issues.some((i) => i.reason === 'too-many-files')).toBe(true);
      expect(records.files).toHaveLength(200);
      const hasCodeGenTraceability = records.files.some((f) =>
        isCodeGenTraceabilityPath(f.relativePath),
      );
      expect(hasCodeGenTraceability).toBe(false); // the cut file counts as absent
      // U26 (BR241.5): the judgement input gained codeGenReadUncertain - derived here from the
      // same read's issues, as the index does; the in-flight answer is unchanged.
      const codeGenReadUncertain = deriveCodeGenReadUncertain(
        records.issues,
        'aidlc/spaces/default/intents/261105-cap',
      );
      expect(
        decideTraceState({
          completed: false,
          hasTrace: true,
          hasCodeGenTraceability,
          codeGenReadUncertain,
        }),
      ).toBe('not-yet');
    } finally {
      capWs.cleanup();
    }
  }, 60_000);
});
