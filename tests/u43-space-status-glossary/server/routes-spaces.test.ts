// U43 GET /api/v1/anomalies/spaces (C49; rules.md BR434.1, BR439.1; security-design.md SD-1):
// the real Fastify boundary and the real U32 route plugin over the U32 door doubles. The answer
// is { data: { items }, meta } with exactly the C49 fields per item and the shared snapshot meta;
// any query is 400 with the fixed field `query` and echoes nothing; another Host is refused by
// the app's guard; every answer says no-store; sample mode answers the same way; the items come
// in the urgent-first order. Every value is made up.
import { afterEach, describe, expect, it } from 'vitest';
import {
  alphaSnapshot,
  anomalyApp,
  anomalySetup,
  call,
  OPEN,
  run,
  SPACE_KEY,
} from '../../u32-anomalies/fixtures/anomaly-doors.ts';
import { HOST } from '../../u32-anomalies/fixtures/anomaly-doors.ts';

const PATH = '/api/v1/anomalies/spaces';
const apps: { close(): Promise<unknown> }[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.close();
});

async function world(options: Parameters<typeof anomalySetup>[0] = {}) {
  const setup = anomalySetup({
    runs: [
      run({
        stageRunId: `${OPEN}#r`,
        intentKey: OPEN,
        stage: 'user-stories',
        startedAt: '2026-10-20T00:00:00.000Z',
      }),
    ],
    ...options,
  });
  const app = await anomalyApp(setup);
  apps.push(app);
  return { setup, app };
}

type Items = Array<Record<string, unknown>>;
const itemsOf = (body: { data?: unknown }): Items => (body.data as { items: Items }).items;

describe('U43 GET /anomalies/spaces (BR439.1, SD-1)', () => {
  it('answers { data: { items }, meta } with exactly the C49 fields', async () => {
    const { app } = await world();
    const answer = await call(app, PATH);
    expect(answer.status).toBe(200);
    expect(Object.keys(answer.body).sort()).toEqual(['data', 'meta']);
    expect(Object.keys(answer.body.data as object)).toEqual(['items']);
    const [item] = itemsOf(answer.body);
    expect(Object.keys(item!).sort()).toEqual(['counts', 'label', 'spaceKey', 'stale', 'top']);
    expect(item).toMatchObject({
      spaceKey: SPACE_KEY,
      label: 'default',
      counts: { inProgress: 1, completed: 1, blocked: 1 },
      stale: false,
    });
    expect(answer.body.meta).toEqual({
      dataMode: 'real',
      snapshotId: 'snap-u32',
      readAt: expect.any(String),
      partial: false,
      failedSources: [],
    });
  });

  it('refuses any query with the fixed field and echoes nothing', async () => {
    const { app } = await world();
    const sample = 'secret-sample-q4';
    for (const url of [`${PATH}?${sample}=1`, `${PATH}?spaceKey=a`, `${PATH}?a=`]) {
      const answer = await call(app, url);
      expect(answer.status, url).toBe(400);
      expect(answer.body.error?.code).toBe('INVALID_INPUT');
      expect(answer.body.error?.details?.fields).toEqual([{ field: 'query', reason: 'invalid' }]);
      expect(answer.text).not.toContain(sample);
      expect(answer.headers['cache-control']).toBe('no-store');
    }
  });

  it('is refused for another Host by the shared guard', async () => {
    const { app, setup } = await world();
    const res = await app.inject({ method: 'GET', url: PATH, headers: { host: 'evil.example' } });
    expect(res.statusCode).toBe(403);
    expect(setup.doors.calls.directory).toBe(0);
    const ok = await app.inject({ method: 'GET', url: PATH, headers: { host: HOST } });
    expect(ok.statusCode).toBe(200);
  });

  it('says no-store on 200 and 409', async () => {
    const { app } = await world();
    expect((await call(app, PATH)).headers['cache-control']).toBe('no-store');
    let n = 0;
    const busy = await world({ snapshotIdOf: () => `other-${(n += 1)}` });
    const conflict = await call(busy.app, PATH);
    expect(conflict.status).toBe(409);
    expect(conflict.body.error?.code).toBe('READ_IN_PROGRESS');
    expect(conflict.headers['cache-control']).toBe('no-store');
  });

  it('answers in sample mode the same way', async () => {
    const { app } = await world({ snapshot: alphaSnapshot({ dataMode: 'demo' }) });
    const answer = await call(app, PATH);
    expect(answer.status).toBe(200);
    expect(answer.body.meta).toMatchObject({ dataMode: 'demo' });
    expect(itemsOf(answer.body)).toHaveLength(1);
  });

  it('keeps the urgent-first order of the service (BR434.1)', async () => {
    const { app, setup } = await world();
    const answer = await call(app, PATH);
    const service = await setup.service.spaceStatuses();
    expect(itemsOf(answer.body).map((i) => i.spaceKey)).toEqual(
      service.data.items.map((i) => i.spaceKey),
    );
    expect((itemsOf(answer.body)[0]!.top as { severity: string }).severity).toBe('high');
  });
});
