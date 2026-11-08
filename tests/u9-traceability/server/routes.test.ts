// U9 routes through Fastify inject (C15-C17; BR92.2, BR92.3; security-design.md sections 2-3;
// NFR2.33, NFR2.35, NFR2.37): the C15 shape with no-store, the C16 200/100 rule with nextOffset,
// the C17 rows and their order, 400 without values, 404, a path-shaped nodePath that never
// reaches the file system, read issues relative to the intent folder, and log lines without
// values. A temporary workspace in the real record shape is read with the real reader.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { nodeSafeFs, type SafeFs } from '../../../src/server/record-reader/safe-fs.ts';
import {
  TRACE_LIST_REQUIRED_FIELDS,
  TRACE_REQUIRED_FIELDS,
  type TraceListRow,
  type TraceNodesData,
  type TraceView,
} from '../../../src/shared/contracts/index.ts';
import { badJson, broken, empty, linked, wide } from '../fixtures/intents.ts';
import {
  call,
  enc,
  keyOf,
  readWorkspace,
  tempWorkspace,
  u9App,
  type TempWorkspace,
  type U9App,
} from '../fixtures/u9-setup.ts';

let ws: TempWorkspace;
let server: U9App;
const fsCalls: string[] = [];
const counting: SafeFs = {
  readFile: (p) => (fsCalls.push(p), nodeSafeFs.readFile(p)),
  readdir: (p) => (fsCalls.push(p), nodeSafeFs.readdir(p)),
  stat: (p) => (fsCalls.push(p), nodeSafeFs.stat(p)),
  lstat: (p) => (fsCalls.push(p), nodeSafeFs.lstat(p)),
  realpath: (p) => (fsCalls.push(p), nodeSafeFs.realpath(p)),
  open: (p) => (fsCalls.push(p), nodeSafeFs.open!(p)),
};

beforeAll(async () => {
  ws = tempWorkspace([
    linked('261001-alpha'),
    broken('261002-beta'),
    wide('261003-wide', 250),
    badJson('261004-bad'),
    empty('261005-none'),
    linked('261006-gamma', 1, 'in-flight'),
  ]);
  server = await u9App(await readWorkspace(ws.root, 'snap-routes'), { fsFor: () => counting });
}, 30_000);
afterAll(async () => {
  await server.cleanup();
  ws.cleanup();
});

const key = (dir: string) => keyOf(server.store.get(), dir);
const trace = (dir: string, query = '') =>
  call(server.app, `/api/v1/intents/${enc(key(dir))}/trace${query}`);
const nodes = (dir: string, query: string) =>
  call(server.app, `/api/v1/intents/${enc(key(dir))}/trace/nodes?${query}`);

describe('U9 routes (C15-C17)', () => {
  it('answers C15 in contract shape with cache-control no-store', async () => {
    const res = await trace('261001-alpha');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    const data = res.body.data as TraceView;
    // U20 (BR123.2, FD section 4): every required field, in order; the optional traceState key
    // (always filled by the server) is the one allowed addition.
    expect(Object.keys(data).filter((k) => k !== 'traceState')).toEqual([
      ...TRACE_REQUIRED_FIELDS.TraceView,
    ]);
    expect(data.hasTrace).toBe(true);
    expect(data.gauges.subFr).toMatchObject({ numerator: 2, denominator: 2 });
    expect(data.roots.map((r) => r.label)).toEqual([
      'FR1',
      'NFR1',
      'team-targets',
      'orphan-nfr-detail',
      'unknown-story-ac',
    ]);
    expect(Object.keys(data.roots[0]!)).toEqual([
      ...TRACE_REQUIRED_FIELDS.TraceNodeView,
      'children',
    ]);
    for (const child of data.roots[0]!.children!) {
      expect(Object.keys(child)).toEqual(TRACE_REQUIRED_FIELDS.TraceNodeView);
    }
    expect(Object.keys(res.body.meta ?? {})).toEqual([
      'dataMode',
      'snapshotId',
      'readAt',
      'partial',
      'failedSources',
    ]);
  });

  it('gives all children up to 200, else pages of 100 with nextOffset (C15, C16)', async () => {
    const view = (await trace('261003-wide')).body.data as TraceView;
    const root = view.roots[0]!;
    expect([root.childCount, root.children!.length, root.nextOffset]).toEqual([250, 100, 100]);
    const second = (await nodes('261003-wide', `path=${enc(root.nodePath)}&offset=100`)).body
      .data as TraceNodesData;
    expect([second.total, second.children.length, second.nextOffset]).toEqual([250, 100, 200]);
    expect(second.children[0]!.label).toBe('FR1.101');
    const last = (await nodes('261003-wide', `path=${enc(root.nodePath)}&offset=200`)).body
      .data as TraceNodesData;
    expect([last.children.length, last.nextOffset]).toEqual([50, null]);
    const small = view.roots[1]!; // an empty group: all (none) at once
    const all = (await nodes('261003-wide', `path=${enc(small.nodePath)}`)).body
      .data as TraceNodesData;
    expect([all.total, all.nextOffset]).toEqual([0, null]);
    expect(Object.keys(all)).toEqual(TRACE_REQUIRED_FIELDS.TraceNodesData);
  });

  it('lists every intent in C17 shape: most broken first, then by name; no-trace rows without gauges', async () => {
    const res = await call(server.app, '/api/v1/trace/intents');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    const rows = res.body.data as TraceListRow[];
    expect(rows).toHaveLength(6);
    expect(rows[0]!.intentKey).toBe(key('261002-beta'));
    expect(rows[0]!.brokenCount).toBe(2);
    // The unreadable functional-design file leaves one broken link in 261004-bad.
    expect(rows[1]!.intentKey).toBe(key('261004-bad'));
    expect(rows.map((r) => r.brokenCount)).toEqual([2, 1, 0, 0, 0, 0]);
    const labels = rows.slice(2).map((r) => r.label);
    const byName = new Intl.Collator('ko', { sensitivity: 'base', numeric: true });
    expect(labels, labels.join(',')).toEqual([...labels].sort(byName.compare));
    const none = rows.find((r) => r.intentKey === key('261005-none'))!;
    // U20 (BR123.2, FD section 4): every required field, in order; the optional traceState key
    // (always filled by the server) is the one allowed addition.
    expect(Object.keys(none).filter((k) => k !== 'traceState')).toEqual([
      ...TRACE_LIST_REQUIRED_FIELDS,
    ]);
    expect(none.hasTrace).toBe(false);
    const alpha = rows.find((r) => r.intentKey === key('261001-alpha'))!;
    expect([alpha.completed, alpha.topFr?.numerator, alpha.nfrMet?.numerator]).toEqual([
      true,
      1,
      2,
    ]);
  });

  it('refuses unknown query names, bad paths and offsets with 400 and the field name only', async () => {
    const root = ((await trace('261001-alpha')).body.data as TraceView).roots[0]!.nodePath;
    const cases: Array<[string, Promise<Awaited<ReturnType<typeof call>>>, string]> = [
      ['secretvalue', trace('261001-alpha', '?secretvalue=1'), 'query'],
      ['secretvalue', call(server.app, '/api/v1/trace/intents?secretvalue=2'), 'query'],
      ['bad%20path', nodes('261001-alpha', 'path=bad%20path'), 'path'],
      ['-7', nodes('261001-alpha', `path=${enc(root)}&offset=-7`), 'offset'],
      ['1.5', nodes('261001-alpha', `path=${enc(root)}&offset=1.5`), 'offset'],
      ['', nodes('261001-alpha', 'offset=0'), 'path'],
    ];
    for (const [value, pending, field] of cases) {
      const res = await pending;
      expect(res.status, field).toBe(400);
      expect(res.body.error?.code).toBe('INVALID_INPUT');
      expect(res.body.error?.details?.fields).toEqual([{ field, reason: 'invalid' }]);
      if (value) expect(res.text).not.toContain(value);
      expect(res.headers['cache-control']).toBe('no-store');
    }
  });

  it('answers 404 for an unknown intent and for a row the chain does not have', async () => {
    expect((await call(server.app, `/api/v1/intents/${enc('no/such/intent')}/trace`)).status).toBe(
      404,
    );
    expect(
      (await call(server.app, `/api/v1/intents/${enc('no/such/intent')}/trace/nodes?path=fr%3AFR1`))
        .status,
    ).toBe(404);
    expect((await nodes('261001-alpha', 'path=fr%3AFR404')).status).toBe(404);
  });

  it('never turns a path-shaped nodePath into a file read: 404 without a file system call', async () => {
    await trace('261001-alpha');
    const before = fsCalls.length;
    for (const path of [
      'file:..%2F..%2Fetc%2Fpasswd',
      'file:%2Fetc%2Fpasswd',
      `h:${'A'.repeat(43)}`,
    ]) {
      expect((await nodes('261001-alpha', `path=${enc(path)}`)).status, path).toBe(404);
    }
    expect((await nodes('261001-alpha', `path=${enc('../etc/passwd')}`)).status).toBe(400);
    expect(fsCalls.length).toBe(before);
  });

  it('gives read issues relative to the intent folder, never an absolute path', async () => {
    const res = await trace('261004-bad');
    const data = res.body.data as TraceView;
    expect(data.readIssueCount).toBe(1);
    expect(data.readIssues).toEqual([
      {
        filePath: 'construction/u1-api/functional-design/traceability.json',
        line: null,
        reason: 'invalid-json',
      },
    ]);
    expect(data.readIssuesTruncated).toBe(false);
    // (The intentKey of a workspace without a remote is its path key; the issues never carry it.)
    const issuesText = JSON.stringify(data.readIssues);
    expect(issuesText).not.toContain(ws.root);
    expect(issuesText).not.toContain('aidlc/spaces');
    expect(data.readIssues.every((i) => !i.filePath.startsWith('/'))).toBe(true);
  });

  it('logs counts and times only: no key, path or value in the U9 lines', async () => {
    await trace('261006-gamma');
    await trace('261006-gamma', '?leakvalue=1');
    const lines = server.log.lines().filter((l) => String(l.event ?? '').startsWith('trace-'));
    expect(lines.map((l) => l.event)).toEqual(
      expect.arrayContaining(['trace-built', 'trace-invalid-input', 'trace-list-built']),
    );
    const allowed: Record<string, string[]> = {
      'trace-built': ['event', 'files', 'rows', 'issues', 'readMs', 'computeMs'],
      'trace-invalid-input': ['event', 'field'],
      'trace-list-built': ['event', 'intents', 'ms'],
    };
    for (const line of lines) {
      const keys = Object.keys(line).filter(
        (k) => !['level', 'time', 'pid', 'hostname', 'msg'].includes(k),
      );
      expect(keys.sort(), String(line.event)).toEqual(
        [...(allowed[String(line.event)] ?? [])].sort(),
      );
    }
    const text = server.log.text();
    expect(text).not.toContain('261006-gamma');
    expect(text).not.toContain('leakvalue');
    expect(text).not.toContain(ws.root);
  });
});
