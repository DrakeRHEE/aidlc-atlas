// U32 route (C48; BR327.1; security-design.md S5, S8; reliability-design.md R3, R4): the real
// Fastify boundary and the real U32 route over the door doubles. A closed query (unknown names,
// both names, empty and long values are 400 with a fixed field; an unknown key or a prototype
// name is 404), no-store on every answer, the 409 after five changing snapshots and the 404
// before any door is read. Every value is made up.
import { afterEach, describe, expect, it } from 'vitest';
import { MAX_KEY_LENGTH } from '../../../src/shared/contracts/index.ts';
import {
  alphaSnapshot,
  anomalyApp,
  anomalySetup,
  call,
  OPEN,
  restamp,
  SPACE_KEY,
} from '../fixtures/anomaly-doors.ts';

const PATH = '/api/v1/anomalies';
const apps: { close(): Promise<unknown> }[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.close();
});

async function world(options: Parameters<typeof anomalySetup>[0] = {}) {
  const setup = anomalySetup(options);
  const app = await anomalyApp(setup);
  apps.push(app);
  return { setup, app };
}

const fieldOf = (body: { error?: { details?: Record<string, unknown> } }) =>
  (body.error?.details?.fields as Array<{ field: string }> | undefined)?.[0]?.field;

describe('U32 GET /anomalies (BR327.1)', () => {
  it('answers the three scopes in the { data, meta } envelope', async () => {
    const { app } = await world();
    const org = await call(app, PATH);
    expect(org.status).toBe(200);
    expect(org.body.data?.scope).toEqual({ kind: 'org' });
    expect(org.body.meta).toMatchObject({ snapshotId: 'snap-u32', dataMode: 'real' });
    const space = await call(app, `${PATH}?spaceKey=${encodeURIComponent(SPACE_KEY)}`);
    expect(space.body.data?.scope).toEqual({ kind: 'space', key: SPACE_KEY, label: 'default' });
    const intent = await call(app, `${PATH}?intentKey=${encodeURIComponent(OPEN)}`);
    expect(intent.body.data?.scope).toEqual({ kind: 'intent', key: OPEN, label: 'open' });
  });

  it('refuses unknown names, both names, empty and long values with fixed fields (S5)', async () => {
    const { app } = await world();
    const sample = 'secret-sample-z9';
    const cases: Array<[string, string]> = [
      [`${PATH}?${sample}=1`, 'query'],
      [`${PATH}?spaceKey=a&intentKey=b`, 'query'],
      [`${PATH}?spaceKey=a&spaceKey=b`, 'query'],
      [`${PATH}?spaceKey=`, 'spaceKey'],
      [`${PATH}?intentKey=${'k'.repeat(MAX_KEY_LENGTH + 1)}`, 'intentKey'],
    ];
    for (const [url, field] of cases) {
      const answer = await call(app, url);
      expect(answer.status, url.slice(0, 60)).toBe(400);
      expect(answer.body.error?.code).toBe('INVALID_INPUT');
      expect(fieldOf(answer.body)).toBe(field);
      expect(answer.text).not.toContain(sample);
    }
  });

  it('answers 404 for an unknown key and for prototype names (lookupKey, S5)', async () => {
    const { app } = await world();
    for (const key of ['nope/never', '__proto__', 'constructor', 'toString']) {
      expect((await call(app, `${PATH}?spaceKey=${key}`)).status).toBe(404);
      expect((await call(app, `${PATH}?intentKey=${key}`)).status).toBe(404);
    }
  });

  it('says no-store on 200, 400, 404 and 409 answers (S8)', async () => {
    const { app } = await world();
    for (const url of [PATH, `${PATH}?x=1`, `${PATH}?spaceKey=nope`]) {
      expect((await call(app, url)).headers['cache-control']).toBe('no-store');
    }
    let n = 0;
    const busy = await world({ snapshotIdOf: () => `other-${(n += 1)}` });
    const conflict = await call(busy.app, PATH);
    expect(conflict.status).toBe(409);
    expect(conflict.headers['cache-control']).toBe('no-store');
  });

  it('answers 409 READ_IN_PROGRESS after five attempts of a changing snapshot (R3)', async () => {
    const holder: { store?: { set(s: ReturnType<typeof alphaSnapshot>): void } } = {};
    let n = 0;
    const { setup, app } = await world({
      afterAwait: (door) => {
        if (door === 'trace') holder.store?.set(restamp(alphaSnapshot(), `moved-${(n += 1)}`));
      },
    });
    holder.store = setup.store;
    const answer = await call(app, PATH);
    expect(answer.status).toBe(409);
    expect(answer.body.error?.code).toBe('READ_IN_PROGRESS');
    expect(setup.doors.calls.trace).toBe(5);
  });

  it('answers 404 before any door is read (R4)', async () => {
    const { setup, app } = await world();
    expect(
      (await call(app, `${PATH}?intentKey=${encodeURIComponent(`${SPACE_KEY}/missing`)}`)).status,
    ).toBe(404);
    expect(setup.doors.calls).toEqual({ decisions: 0, directory: 0, cost: 0, trace: 0 });
  });

  it('answers an empty organization with zero items and complete, never a 404', async () => {
    const { app } = await world({ snapshot: alphaSnapshot({ intents: [], rows: [] }) });
    const answer = await call(app, PATH);
    expect(answer.status).toBe(200);
    expect(answer.body.data).toMatchObject({ items: [], total: 0, readState: 'complete' });
  });
});
