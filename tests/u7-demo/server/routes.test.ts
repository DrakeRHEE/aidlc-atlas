// U7 route (C8 with the U7 additions, NFR1.61, NFR2.40, NFR5.9) through Fastify inject: the
// answer shape, keys only, both modes, GET only, the 409 after five snapshot changes and the
// one-slot cache of the automatic choice.
import { describe, expect, it } from 'vitest';
import { DEMO_REQUIRED_FIELDS, type FeaturedTargets } from '../../../src/shared/contracts/index.ts';
import {
  CHECKOUT_INTENT,
  HOST,
  alphaIntent,
  intentAt,
  realSnapshot,
  sampleSnapshot,
  u7App,
  u7Setup,
} from '../fixtures/u7-setup.ts';

const get = async (app: Awaited<ReturnType<typeof u7App>>, method: 'GET' | 'POST' = 'GET') => {
  // A write request carries this computer's Origin, so U1's Origin hook lets it through.
  const headers = method === 'GET' ? { host: HOST } : { host: HOST, origin: `http://${HOST}` };
  const res = await app.inject({ method, url: '/api/v1/demo/featured', headers });
  return { status: res.statusCode, body: res.json() as Answer, text: res.body };
};

interface Answer {
  readonly data: FeaturedTargets & Record<string, unknown>;
  readonly meta: Record<string, unknown>;
  readonly error?: Record<string, unknown>;
}

describe('U7 /demo/featured', () => {
  it('answers exactly the C8 fields with the C1 meta', async () => {
    const setup = u7Setup(await sampleSnapshot());
    const app = await u7App(setup);
    const res = await get(app);
    expect(res.status).toBe(200);
    expect(Object.keys(res.body.data)).toEqual([...DEMO_REQUIRED_FIELDS]);
    expect(res.body.meta).toMatchObject({
      dataMode: 'demo',
      snapshotId: 'demo-demo',
      partial: false,
      failedSources: [],
    });
    await app.close();
  });

  it('carries keys only: no names, titles or labels (NFR2.40)', async () => {
    const setup = u7Setup(await sampleSnapshot());
    const app = await u7App(setup);
    const res = await get(app);
    expect(res.body.data.featuredIntentKey).toBe(CHECKOUT_INTENT);
    // The intent's slug appears inside its key only; the state file's project text never does.
    for (const word of ['label', 'name', 'title', '"checkout-redesign"', '데모 결제']) {
      expect(JSON.stringify(res.body.data), word).not.toContain(word);
    }
    await app.close();
  });

  it('answers the mode of the current snapshot: config in sample mode, auto in real mode', async () => {
    const setup = u7Setup(await sampleSnapshot());
    const app = await u7App(setup);
    expect((await get(app)).body.data).toMatchObject({ mode: 'demo', basis: 'config' });
    setup.store.set(realSnapshot([intentAt('only', '2026-10-01T00:00:00Z')]));
    expect((await get(app)).body.data).toMatchObject({
      mode: 'real',
      basis: 'auto',
      featuredIntentKey: alphaIntent('only'),
    });
    setup.store.set(realSnapshot([], { snapshotId: 'snap-empty' }));
    expect((await get(app)).body.data).toMatchObject({ mode: 'real', basis: 'none' });
    await app.close();
  });

  it('has no write route: POST gets 404 (NFR5.9)', async () => {
    const app = await u7App(u7Setup(await sampleSnapshot()));
    expect((await get(app, 'POST')).status).toBe(404);
    await app.close();
  });

  it('answers 409 READ_IN_PROGRESS when the snapshot keeps changing (5 attempts)', async () => {
    let n = 0;
    const setup = u7Setup(realSnapshot([intentAt('only', '2026-10-01T00:00:00Z')]), {
      // The doors always answer from a newer snapshot than the one the request started with.
      snapshotIdOf: () => `moved-${(n += 1)}`,
    });
    const app = await u7App(setup);
    const res = await get(app);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({ code: 'READ_IN_PROGRESS' });
    expect(setup.doors.decisions.calls).toBe(5);
    await app.close();
  });

  it('reuses the automatic choice of the same snapshot and recomputes for a new one (NFR1.61)', async () => {
    const setup = u7Setup(realSnapshot([intentAt('only', '2026-10-01T00:00:00Z')]));
    const app = await u7App(setup);
    let started = performance.now();
    await get(app);
    expect(performance.now() - started).toBeLessThan(1000);
    started = performance.now();
    await get(app);
    expect(performance.now() - started).toBeLessThan(100);
    expect(setup.demo.builds).toBe(1);
    expect(setup.doors.decisions.calls).toBe(1);
    setup.store.set(
      realSnapshot([intentAt('other', '2026-10-02T00:00:00Z')], { snapshotId: 's2' }),
    );
    expect((await get(app)).body.data.featuredIntentKey).toBe(alphaIntent('other'));
    expect(setup.demo.builds).toBe(2);
    await app.close();
  });
});
