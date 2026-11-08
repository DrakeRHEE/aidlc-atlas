// U20 answer shapes (BR123.2, C38; NFR1.203, NFR7.201): traceState is ALWAYS filled on the C15
// view and on every C17 row, as one of the three contract values; the required fields stay, in
// order, with traceState the only addition; the required-field constants themselves are
// unchanged; broken counts and gauges stay in a not-yet answer (hiding them is the screen's job).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  TRACE_LIST_REQUIRED_FIELDS,
  TRACE_REQUIRED_FIELDS,
  TRACE_STATES,
  type TraceListRow,
  type TraceView,
} from '../../../src/shared/contracts/index.ts';
import { empty, linked, linkedFiles } from '../../u9-traceability/fixtures/intents.ts';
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

function noCodeGen(dirName: string): IntentSpec {
  const files = { ...linkedFiles(2) };
  delete (files as Record<string, string>)[CG];
  return { dirName, status: 'in-flight', files };
}

let ws: TempWorkspace;
let server: U9App;
beforeAll(async () => {
  ws = tempWorkspace([linked('261011-traced'), noCodeGen('261012-not-yet'), empty('261013-none')]);
  server = await u9App(await readWorkspace(ws.root, 'snap-u20-routes'));
}, 30_000);
afterAll(async () => {
  await server.cleanup();
  ws.cleanup();
});

const view = async (dir: string) => {
  const key = keyOf(server.store.get(), dir);
  const res = await call(server.app, `/api/v1/intents/${enc(key)}/trace`);
  expect(res.status).toBe(200);
  return res.body.data as TraceView;
};
const rows = async () =>
  (await call(server.app, '/api/v1/trace/intents')).body.data as TraceListRow[];

describe('U20 C38 answers (BR123.2)', () => {
  it('always fills traceState on the C15 view with one of the three values', async () => {
    expect((await view('261011-traced')).traceState).toBe('traced');
    expect((await view('261012-not-yet')).traceState).toBe('not-yet');
    expect((await view('261013-none')).traceState).toBe('none');
    for (const dir of ['261011-traced', '261012-not-yet', '261013-none']) {
      expect(TRACE_STATES).toContain((await view(dir)).traceState);
    }
  });

  it('always fills traceState on every C17 row', async () => {
    const list = await rows();
    expect(list).toHaveLength(3);
    for (const row of list) expect(TRACE_STATES, row.intentKey).toContain(row.traceState);
    const byDir = (dir: string) =>
      list.find((r) => r.intentKey === keyOf(server.store.get(), dir))!;
    expect(byDir('261011-traced').traceState).toBe('traced');
    expect(byDir('261012-not-yet').traceState).toBe('not-yet');
    expect(byDir('261013-none').traceState).toBe('none');
  });

  it('keeps every required field, in order, with traceState the only addition (C15 and C17)', async () => {
    const data = await view('261012-not-yet');
    const viewKeys = Object.keys(data);
    expect(viewKeys.filter((k) => k !== 'traceState')).toEqual([
      ...TRACE_REQUIRED_FIELDS.TraceView,
    ]);
    expect(viewKeys).toContain('traceState');
    for (const row of await rows()) {
      const keys = Object.keys(row).filter(
        (k) => !['topFr', 'subFr', 'nfrMet', 'traceState'].includes(k),
      );
      expect(keys, row.intentKey).toEqual([...TRACE_LIST_REQUIRED_FIELDS]);
      expect(Object.keys(row), row.intentKey).toContain('traceState');
    }
  });

  it('leaves the required-field constants unchanged (NFR7.201)', () => {
    expect(TRACE_REQUIRED_FIELDS.TraceView).not.toContain('traceState');
    expect(TRACE_LIST_REQUIRED_FIELDS).not.toContain('traceState');
    expect(TRACE_LIST_REQUIRED_FIELDS).toEqual([
      'intentKey',
      'label',
      'orgName',
      'projectName',
      'spaceName',
      'hasTrace',
      'completed',
      'brokenCount',
    ]);
  });

  it('keeps broken counts and gauges in a not-yet answer - hiding them is the screen job (BR124.4)', async () => {
    const data = await view('261012-not-yet');
    expect(data.traceState).toBe('not-yet');
    expect(data.gauges.subFr.denominator).toBeGreaterThan(0);
    expect(typeof data.brokenCount).toBe('number');
    const row = (await rows()).find(
      (r) => r.intentKey === keyOf(server.store.get(), '261012-not-yet'),
    )!;
    expect(row.topFr).toBeDefined();
    expect(typeof row.brokenCount).toBe('number');
  });
});
