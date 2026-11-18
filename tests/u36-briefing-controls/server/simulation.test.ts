// U36 test-only simulation (BR368.8, BR368.9; security-design.md SD-4; NFR2.366): with
// ATLAS_E2E_FAKE_BRIEFING=1 on the demo records the settings answer the real-mode shape, briefings
// start off, a consent turns them on, the preview and the POST run through the fake port (model
// 'fake') and the real client is never loaded; real data ignores the switch - the fake port is
// never called; a change from sample to real data mid-run uses the real port from the next request
// on. Every request goes to the loopback.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  briefingSnapshot,
  settle,
  spaceScope,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import {
  call,
  controlledSetup,
  DEMO_SCOPES,
  demoServer,
  enableSimulation,
  queryOf,
  type ControlledSetup,
  type DemoServer,
} from '../fixtures/controls-setup.ts';

describe('U36 simulation on the demo records (BR368.8)', () => {
  let s: DemoServer;
  beforeAll(async () => {
    s = await demoServer({ ATLAS_E2E_FAKE_BRIEFING: '1' });
  }, 60_000);
  afterAll(async () => s.close());

  it('answers the real-mode settings, off until a consent, then the fake port without the client', async () => {
    const view = (await call(s, '/briefings/settings')).body.data;
    expect(view).toMatchObject({ sampleMode: false, enabled: false, consent: { state: 'none' } });
    const q = queryOf(DEMO_SCOPES[2], 'ko');
    expect((await call(s, `/briefings?${q}`)).body.data).toMatchObject({
      state: 'off',
      sample: false,
    });
    await enableSimulation(s);
    const ready = (await call(s, `/briefings?${q}`)).body.data;
    expect(ready).toMatchObject({ state: 'ready', sample: false, usage: { used: 0, limit: 200 } });
    const preview = (await call(s, `/briefings/preview?${q}`)).body.data;
    expect(preview).toMatchObject({ model: 'fake', packHash: ready.packHash });
    const posted = await call(s, '/briefings', {
      method: 'POST',
      body: { intentKey: DEMO_SCOPES[2].key, lang: 'ko', packHash: preview.packHash },
    });
    expect(posted.status).toBe(202);
    await vi.waitFor(async () => {
      expect((await call(s, `/briefings?${q}`)).body.data.state).toBe('done');
    });
    const done = (await call(s, `/briefings?${q}`)).body.data;
    expect([done.briefing.model, done.usage.used, s.loads.loads]).toEqual(['fake', 1, 0]);
  });
});

describe('U36 real data ignores the switch (BR368.9)', () => {
  it('never calls the fake port in real mode, also after a change from sample data', async () => {
    const post = (s: ControlledSetup, lang: 'ko' | 'en', packHash: string) =>
      s.service.generate({ scope: spaceScope, lang, packHash, regenerate: false });
    const real = await controlledSetup({ mode: 'real', fakeFlag: true });
    await post(real, 'ko', (await real.service.state(spaceScope, 'ko')).data.packHash);
    await settle(10);
    expect([real.port.calls.length, real.real.calls.length]).toEqual([0, 1]);

    const moved = await controlledSetup();
    await post(moved, 'ko', (await moved.service.state(spaceScope, 'ko')).data.packHash);
    await settle(10);
    expect([moved.port.calls.length, moved.real.calls.length]).toEqual([1, 0]);
    moved.store.set(briefingSnapshot({ dataMode: 'real' }));
    await post(moved, 'en', (await moved.service.state(spaceScope, 'en')).data.packHash);
    await settle(10);
    expect([moved.port.calls.length, moved.real.calls.length]).toEqual([1, 1]);
    expect(moved.real.calls[0]!.modelId).toBe(moved.settings().modelId);
  });
});
