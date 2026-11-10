// U26 four answer paths (BR241.4, BR243.3, BR243.4, C46; NFR1.263, NFR7.261, NFR7.262;
// performance-design.md "cache"): the list read, the detail read, the LRU hit and the
// signature-reuse hit carry the same traceState for the same snapshot - including the
// read-uncertain case (a completed intent whose construction read failed stays traced) on the
// detail -> list cross path (chainOf writes the reuse map) and the list's LRU-hit path
// (summarize answers from the cached chain). The existing figures (gauges, broken counts, the
// broken-count order) do not move. Every record is made up and lives in a temporary folder.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  TRACE_LIST_REQUIRED_FIELDS,
  TRACE_REQUIRED_FIELDS,
  TRACE_STATES,
  type TraceListRow,
  type TraceView,
} from '../../../src/shared/contracts/index.ts';
import { broken, empty, linked, linkedFiles } from '../../u9-traceability/fixtures/intents.ts';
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
const FD = 'construction/u1-api/functional-design/traceability.json';
const US = 'inception/user-stories/traceability.json';

/** Trace files without the unit's code-generation file, with optional replacements. */
function withoutCodeGen(replace: Record<string, string> = {}): Record<string, string> {
  const files: Record<string, string> = { ...linkedFiles(2), ...replace };
  delete files[CG];
  return files;
}

/** A completed intent with trace records but no code-generation file: before-tracing. */
const before = (dirName: string): IntentSpec => ({
  dirName,
  status: 'complete',
  files: withoutCodeGen(),
});
/** The same, but a construction file could not be parsed: the read is uncertain -> traced. */
const uncertain = (dirName: string): IntentSpec => ({
  dirName,
  status: 'complete',
  files: withoutCodeGen({ [FD]: '{ not json' }),
});
/** The same, but the failed file is an inception one: certainly outside construction. */
const outside = (dirName: string): IntentSpec => ({
  dirName,
  status: 'complete',
  files: withoutCodeGen({ [US]: '{ not json' }),
});

const EXPECTED: ReadonlyArray<readonly [string, string]> = [
  ['261201-before', 'before-tracing'],
  ['261202-uncertain', 'traced'], // BR241.5
  ['261203-outside', 'before-tracing'], // BR241.5: relaxed only when certain
  ['261204-cg-complete', 'traced'], // BR241.3: a code-generation file is never before-tracing
  ['261205-broken', 'traced'], // AC6.3.1: a real break stays a break
  ['261206-in-flight', 'not-yet'], // unchanged U20 cell
  ['261207-none', 'none'],
];

function specs(): IntentSpec[] {
  return [
    before('261201-before'),
    uncertain('261202-uncertain'),
    outside('261203-outside'),
    linked('261204-cg-complete', 2, 'complete'),
    { ...broken('261205-broken'), status: 'complete' },
    { dirName: '261206-in-flight', status: 'in-flight', files: withoutCodeGen() },
    empty('261207-none', 'complete'),
  ];
}

const listOf = async (server: U9App): Promise<TraceListRow[]> => {
  const res = await call(server.app, '/api/v1/trace/intents');
  expect(res.status).toBe(200);
  return res.body.data as TraceListRow[];
};
const rowOf = async (server: U9App, dir: string): Promise<TraceListRow> =>
  (await listOf(server)).find((r) => r.intentKey === keyOf(server.store.get(), dir))!;
const detailOf = async (server: U9App, dir: string): Promise<TraceView> => {
  const key = keyOf(server.store.get(), dir);
  const res = await call(server.app, `/api/v1/intents/${enc(key)}/trace`);
  expect(res.status).toBe(200);
  return res.body.data as TraceView;
};

describe('U26 four answer paths agree on before-tracing (BR241.4, NFR7.261)', () => {
  let ws: TempWorkspace;
  let server: U9App;
  beforeAll(async () => {
    ws = tempWorkspace(specs(), 'atlas-u26-ws-');
    server = await u9App(await readWorkspace(ws.root, 'u26-snap-1'));
  }, 30_000);
  afterAll(async () => {
    await server.cleanup();
    ws.cleanup();
  });

  it('path 1 - the fresh list read judges every cell', async () => {
    for (const [dir, state] of EXPECTED)
      expect((await rowOf(server, dir)).traceState, dir).toBe(state);
    expect(server.u9.index.counts.listReads).toBe(EXPECTED.length);
  });

  it('paths 2 and 3 - the detail read and the LRU hit answer the same value', async () => {
    for (const [dir, state] of EXPECTED)
      expect((await detailOf(server, dir)).traceState, dir).toBe(state);
    const reads = server.u9.index.counts.detailReads;
    expect(reads).toBe(EXPECTED.length);
    for (const [dir, state] of EXPECTED)
      expect((await detailOf(server, dir)).traceState, dir).toBe(state);
    expect(server.u9.index.counts.detailReads).toBe(reads); // answered from the LRU
  });

  it('path 4 - the signature reuse hit over unchanged files answers the same value', async () => {
    server.store.set(Object.freeze({ ...(await readWorkspace(ws.root, 'u26-snap-2')) }));
    const reused = server.u9.index.counts.reused;
    const listReads = server.u9.index.counts.listReads;
    for (const [dir, state] of EXPECTED)
      expect((await rowOf(server, dir)).traceState, dir).toBe(state);
    expect(server.u9.index.counts.reused - reused).toBe(EXPECTED.length);
    expect(server.u9.index.counts.listReads).toBe(listReads); // nothing read again
  });

  it('keeps the gauges, broken counts and broken-count order (BR243.3, BR243.4, NFR7.262)', async () => {
    const rows = await listOf(server);
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i - 1]!.brokenCount).toBeGreaterThanOrEqual(rows[i]!.brokenCount);
    }
    // The before-tracing row's figures are the chain's figures, as for any traced row.
    for (const dir of ['261201-before', '261205-broken']) {
      const row = rows.find((r) => r.intentKey === keyOf(server.store.get(), dir))!;
      const view = await detailOf(server, dir);
      expect(row.topFr, dir).toEqual(view.gauges.topFr);
      expect(row.subFr, dir).toEqual(view.gauges.subFr);
      expect(row.nfrMet, dir).toEqual(view.gauges.nfr);
      expect(row.brokenCount, dir).toBe(view.brokenCount);
    }
    // The before-tracing intent still shows its breaks (nothing hidden, FR6.3), and the made-up
    // broken intent keeps its two broken links (AC6.3.1).
    const beforeRow = rows.find((r) => r.intentKey === keyOf(server.store.get(), '261201-before'))!;
    expect(beforeRow.brokenCount).toBeGreaterThan(0);
    const brokenRow = rows.find((r) => r.intentKey === keyOf(server.store.get(), '261205-broken'))!;
    expect(brokenRow.brokenCount).toBe(2);
  });

  it('keeps every required field; traceState stays one of the four values (NFR7.261)', async () => {
    for (const row of await listOf(server)) {
      for (const field of TRACE_LIST_REQUIRED_FIELDS) expect(row, field).toHaveProperty(field);
      expect(TRACE_STATES).toContain(row.traceState);
    }
    const view = await detailOf(server, '261201-before');
    for (const field of TRACE_REQUIRED_FIELDS.TraceView) expect(view, field).toHaveProperty(field);
    expect(view.readIssueCount).toBe(0);
  });
});

describe('U26 cache paths carry the read uncertainty (NFR1.263; performance-design.md R-03)', () => {
  const pair = (): IntentSpec[] => [before('261211-before'), uncertain('261212-uncertain')];
  const pairExpected: ReadonlyArray<readonly [string, string]> = [
    ['261211-before', 'before-tracing'],
    ['261212-uncertain', 'traced'],
  ];

  it('detail -> list cross path: the reuse map entry the detail read wrote keeps uncertain=true', async () => {
    const ws = tempWorkspace(pair(), 'atlas-u26-cross-');
    const server = await u9App(await readWorkspace(ws.root, 'u26-cross-1'));
    try {
      // Detail first: chainOf builds the chains and writes the reuse map (no list read yet).
      for (const [dir, state] of pairExpected) {
        expect((await detailOf(server, dir)).traceState, dir).toBe(state);
      }
      expect(server.u9.index.counts.listReads).toBe(0);
      expect(server.u9.index.reusedSummaries).toBe(pairExpected.length);
      // A new snapshot over unchanged files empties the LRU: the list must take the reuse map.
      server.store.set(Object.freeze({ ...(await readWorkspace(ws.root, 'u26-cross-2')) }));
      for (const [dir, state] of pairExpected) {
        expect((await rowOf(server, dir)).traceState, dir).toBe(state);
      }
      expect(server.u9.index.counts.reused).toBe(pairExpected.length);
      expect(server.u9.index.counts.listReads).toBe(0); // served only by the detail's summaries
    } finally {
      await server.cleanup();
      ws.cleanup();
    }
  }, 30_000);

  it('list LRU-hit path: the list answers from the cached chain with uncertain=true', async () => {
    const ws = tempWorkspace(pair(), 'atlas-u26-lru-');
    const server = await u9App(await readWorkspace(ws.root, 'u26-lru-1'));
    try {
      for (const [dir, state] of pairExpected) {
        expect((await detailOf(server, dir)).traceState, dir).toBe(state);
      }
      expect(server.u9.index.cachedChains).toBe(pairExpected.length);
      // Same snapshot: summarize finds each chain in the LRU before any reuse or read.
      for (const [dir, state] of pairExpected) {
        expect((await rowOf(server, dir)).traceState, dir).toBe(state);
      }
      expect(server.u9.index.counts.listReads).toBe(0);
      expect(server.u9.index.counts.reused).toBe(0);
    } finally {
      await server.cleanup();
      ws.cleanup();
    }
  }, 30_000);

  it('derives from the whole issue list: a loss past the 200 issues a C15 answer keeps still holds traced (BR241.5; review R-02)', async () => {
    // Exactly 200 trace files (the cap - no too-many-files), each with one broken line: 200
    // harmless broken-line issues (the file is still read). The verification summary is read
    // last and is over its 2 MB limit, so its too-large issue - a loss below construction/ - is
    // the 201st, past the 200 readIssues the chain keeps. Judged on the cut list the intent
    // would drop to before-tracing; judged on the whole list it stays traced.
    const files: Record<string, string> = {};
    for (let i = 1; i <= 200; i += 1) {
      files[`construction/u${String(i).padStart(3, '0')}-fd/functional-design/traceability.json`] =
        '{"coverage": [1]}';
    }
    files['construction/build-and-test/build-and-test-summary.md'] = 'x'.repeat(
      2 * 1024 * 1024 + 1,
    );
    const ws = tempWorkspace(
      [{ dirName: '261214-late-loss', status: 'complete', files }],
      'atlas-u26-late-',
    );
    const server = await u9App(await readWorkspace(ws.root, 'u26-late-1'));
    try {
      expect((await rowOf(server, '261214-late-loss')).traceState).toBe('traced');
      const view = await detailOf(server, '261214-late-loss');
      expect(view.readIssueCount).toBe(201);
      expect(view.readIssues).toHaveLength(200);
      // Nothing in the kept 200 could have hidden a code-generation file ...
      expect(view.readIssues.every((i) => i.reason === 'broken-line')).toBe(true);
      // ... yet both paths stay traced, because the 201st issue (cut from the answer) counts.
      expect(view.readIssuesTruncated).toBe(true);
      expect(view.traceState).toBe('traced');
    } finally {
      await server.cleanup();
      ws.cleanup();
    }
  }, 60_000);

  it('a completed intent whose files pass the 200-file cap stays traced on every path (BR241.5 (1))', async () => {
    // 201 functional-design files and no code-generation file: the cap leaves a too-many-files
    // issue, so the read is uncertain and the completed intent is not relaxed.
    const files: Record<string, string> = withoutCodeGen();
    for (let i = 1; i <= 200; i += 1) {
      files[`construction/u${String(i).padStart(3, '0')}-fd/functional-design/traceability.json`] =
        '{"coverage": []}';
    }
    const ws = tempWorkspace(
      [{ dirName: '261213-cap', status: 'complete', files }],
      'atlas-u26-cap-',
    );
    const server = await u9App(await readWorkspace(ws.root, 'u26-cap-1'));
    try {
      expect((await rowOf(server, '261213-cap')).traceState).toBe('traced');
      const view = await detailOf(server, '261213-cap');
      expect(view.readIssues.some((i) => i.reason === 'too-many-files')).toBe(true);
      expect(view.traceState).toBe('traced');
    } finally {
      await server.cleanup();
      ws.cleanup();
    }
  }, 60_000);
});
