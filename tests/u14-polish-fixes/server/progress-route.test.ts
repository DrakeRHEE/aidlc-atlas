// U14 GET /api/v1/intents/progress (C29; NFR2.51, NFR2.52, NFR2.55, NFR7.51) through Fastify
// inject over a small made-up snapshot: the C29 row shape with no-store, unknown keys left
// out, the 400 vectors naming no value, no clash with /intents/:intentKey, no key in any log
// line and the earlier /intents answer unchanged.
import { afterEach, describe, expect, it } from 'vitest';
import {
  INTENT_PROGRESS_REQUIRED_FIELDS,
  type StageChecklistItem,
} from '../../../src/shared/contracts/index.ts';
import { call, enc, u3App, type U3App } from '../../u3-hierarchy-people/fixtures/app.ts';
import {
  intentRecord,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';

const PROJECT = 'github.com/made-up-progress/secret-app';
const DONE_KEY = `${PROJECT}/default/261001-finished-work`;
const OPEN_KEY = `${PROJECT}/default/261001-open-work`;

const line = (mark: string, mode = 'EXECUTE'): StageChecklistItem => ({
  stage: `stage-${mark}`,
  mark,
  mode,
  phase: 'construction',
});

const apps: U3App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

async function progressApp() {
  const snapshot = snapshotOf([
    workspace({
      sourceId: 'local-progress',
      remote: `https://${PROJECT}`,
      spaces: [
        spaceRecord('default', [
          intentRecord({
            slug: 'finished-work',
            status: 'complete',
            currentStage: null,
            stageChecklist: [line('x'), line('x'), line('S', 'SKIP'), line('X'), line(' ', 'skip')],
          }),
          intentRecord({
            slug: 'open-work',
            status: 'in-flight',
            stageChecklist: [line('x'), line('-'), line(' ')],
          }),
        ]),
      ],
    }),
  ]);
  const app = await u3App({ snapshot, level: 'debug' });
  apps.push(app);
  return app;
}

const progress = (app: U3App['app'], query: string) =>
  call(app, 'GET', `/api/v1/intents/progress?${query}`);

const fieldsOf = (body: { error?: Record<string, unknown> }) =>
  ((body.error?.details as { fields?: Array<{ field: string }> } | undefined)?.fields ?? []).map(
    (f) => f.field,
  );

describe('U14 GET /intents/progress (C29)', () => {
  it('answers C29 rows in request order with no-store', async () => {
    const { app } = await progressApp();
    const res = await progress(app, `keys=${enc(DONE_KEY)},${enc(OPEN_KEY)}`);
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body.data).toEqual([
      { intentKey: DONE_KEY, completed: true, doneStages: 3, totalStages: 3 },
      { intentKey: OPEN_KEY, completed: false, doneStages: 1, totalStages: 3 },
    ]);
    for (const row of res.body.data as object[])
      expect(Object.keys(row)).toEqual([...INTENT_PROGRESS_REQUIRED_FIELDS]);
    expect(res.body.meta).toMatchObject({ dataMode: 'demo', partial: false });
  });

  it('leaves unknown keys out of the answer without an error', async () => {
    const { app } = await progressApp();
    const res = await progress(app, `keys=${enc('nobody/x/y/z')},${enc(DONE_KEY)}`);
    expect(res.status).toBe(200);
    expect((res.body.data as Array<{ intentKey: string }>).map((r) => r.intentKey)).toEqual([
      DONE_KEY,
    ]);
    const none = await progress(app, `keys=${enc('nobody/x/y/z')}`);
    expect(none.body.data).toEqual([]);
  });

  it('refuses an unknown query name and a missing keys value with 400', async () => {
    const { app } = await progressApp();
    const unknown = await progress(app, `keys=${enc(DONE_KEY)}&extra=1`);
    expect(unknown.status).toBe(400);
    expect(fieldsOf(unknown.body)).toEqual(['query']);
    expect(unknown.text).not.toContain('extra');
    const missing = await call(app, 'GET', '/api/v1/intents/progress');
    expect(missing.status).toBe(400);
    expect((await progress(app, 'keys=')).status).toBe(400);
  });

  it('refuses empty pieces, 51 keys and 8,001 characters naming only the field', async () => {
    const { app } = await progressApp();
    for (const value of ['a,,b', 'a,', ',']) {
      const res = await progress(app, `keys=${value}`);
      expect(res.status, value).toBe(400);
      expect(fieldsOf(res.body), value).toEqual(['keys']);
    }
    const many = Array.from({ length: 51 }, (_, i) => `secret-key-${i}`).join(',');
    const tooMany = await progress(app, `keys=${many}`);
    expect(tooMany.status).toBe(400);
    expect(fieldsOf(tooMany.body)).toEqual(['keys']);
    expect(tooMany.text).not.toContain('secret-key');
    const long = await progress(app, `keys=${'q'.repeat(8_001)}`);
    expect(long.status).toBe(400);
    expect(fieldsOf(long.body)).toEqual(['/keys']);
    expect(long.text).not.toContain('qqqq');
  });

  it('does not clash with /intents/:intentKey', async () => {
    const { app } = await progressApp();
    const detail = await call(app, 'GET', `/api/v1/intents/${enc(DONE_KEY)}`);
    expect(detail.status).toBe(200);
    expect((detail.body.data as { intentKey: string }).intentKey).toBe(DONE_KEY);
    const progressPath = await progress(app, `keys=${enc(DONE_KEY)}`);
    expect(Array.isArray(progressPath.body.data)).toBe(true);
  });

  it('writes no key value into any log line and logs the route pattern only (NFR2.55)', async () => {
    const { app, double } = await progressApp();
    await progress(app, `keys=${enc(DONE_KEY)}`);
    await progress(app, `keys=${enc(DONE_KEY)},,`);
    const text = double.log.text();
    expect(text).not.toContain('finished-work');
    expect(text).not.toContain('made-up-progress');
    const routes = double.log
      .lines()
      .filter((l) => l.msg === 'request')
      .map((l) => l.route);
    expect(routes).toContain('/api/v1/intents/progress');
  });

  it('keeps the /intents list answer unchanged (no progress fields, NFR7.51)', async () => {
    const { app } = await progressApp();
    const list = await call(app, 'GET', '/api/v1/intents');
    expect(list.status).toBe(200);
    const done = (list.body.data as Array<Record<string, unknown>>).find(
      (i) => i.intentKey === DONE_KEY,
    );
    expect(done).toMatchObject({ status: 'complete', currentStage: null });
    expect(Object.keys(done ?? {})).not.toEqual(
      expect.arrayContaining(['doneStages', 'totalStages', 'completed']),
    );
  });
});
