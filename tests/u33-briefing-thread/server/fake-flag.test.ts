// U33 test-only fake switch (BR337.2; security-design.md SC-7, S8; observability-design.md O4) over
// the real server on the demo records: without ATLAS_E2E_FAKE_BRIEFING briefings are off and no
// warn line is written; with it (sample mode) the state is ready and one warn line is written at
// start-up; in real mode the switch is ignored and the model is never called. Made-up values.
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { startServer, type RunningServer } from '../../../src/server/main.ts';
import { DEMO_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { freePort, memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDir, removeDir } from '../../u1-walking-skeleton/server/helpers/workspace.ts';
import { controlledSetup } from '../../u36-briefing-controls/fixtures/controls-setup.ts';
import { settle, spaceScope } from '../fixtures/briefing-doors.ts';

const running: RunningServer[] = [];
const cleanups: Array<() => void> = [];
afterEach(async () => {
  for (const s of running.splice(0)) await s.close();
  for (const c of cleanups.splice(0)) c();
});

async function serve(flag: string | undefined) {
  const dataParent = makeTmpDir();
  cleanups.push(() => removeDir(dataParent));
  const port = await freePort();
  const log = memoryLogger('debug');
  const result = await startServer({
    env: {
      ATLAS_DEMO_SELF: 'off',
      ATLAS_DATA_DIR: join(dataParent, 'app-data'),
      ATLAS_PORT: String(port),
      ...(flag === undefined ? {} : { ATLAS_E2E_FAKE_BRIEFING: flag }),
    },
    logger: log.logger,
    sources: [
      { sourceId: 'demo:orders', kind: 'demo-fixture', location: join(DEMO_ROOT, 'orders') },
    ],
    readOptions: { claudeHome: join(dataParent, 'no-claude') },
  });
  if (!result.ok) throw new Error('server did not start');
  running.push(result.server);
  const space = result.server.manager.get().spaces[0]!.spaceKey;
  const res = await fetch(
    `http://127.0.0.1:${port}/api/v1/briefings?spaceKey=${encodeURIComponent(space)}&lang=ko`,
  );
  const body = (await res.json()) as { data: { state: string } };
  const warns = log.lines().filter((l) => l.event === 'briefing-fake-enabled');
  return { status: res.status, state: body.data.state, warns };
}

// U36 (BR368.2, BR368.3, BR368.8, BR368.9): sample mode without the switch now answers the fixed
// sample of the orders team (ready) instead of off; with the switch the sample data runs the
// real-mode controls, off until a consent; real mode still ignores the switch. The service of the
// third test is made with the U36 controls (fakeBriefingPolicy is gone).
describe('U33 fake switch (S8)', () => {
  it('answers the fixed sample without the switch and writes no warn line', async () => {
    const answer = await serve(undefined);
    expect(answer).toMatchObject({ status: 200, state: 'ready' });
    expect(answer.warns).toHaveLength(0);
    expect((await serve('0')).state).toBe('ready');
  });

  it('turns the simulation on in sample mode (off by default) with one warn line at start-up', async () => {
    const answer = await serve('1');
    expect(answer).toMatchObject({ status: 200, state: 'off' });
    expect(answer.warns).toHaveLength(1);
    expect(answer.warns[0]!.level).toBe(40);
  });

  it('ignores the switch in real mode: off, and the model is never called', async () => {
    const setup = await controlledSetup({
      mode: 'real',
      fakeFlag: true,
      controls: { enabled: false },
    });
    const state = await setup.service.state(spaceScope, 'ko');
    expect(state.data.state).toBe('off');
    const posted = await setup.service.generate({
      scope: spaceScope,
      lang: 'ko',
      packHash: 'a'.repeat(64),
      regenerate: false,
    });
    expect(posted.data.state).toBe('off');
    await settle();
    expect(setup.port.calls.length + setup.real.calls.length).toBe(0);
  });
});
