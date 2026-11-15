// U33 jobs (AC3.4.4, AC3.4.6; BR335.4, BR335.6; reliability-design.md sections 2-3; NFR1.339,
// NFR6.332, NFR6.333, NFR6.336): two POSTs of one key start one call; with the material door held,
// two POSTs of one (scope, lang) - same key or another - still start one; GET while a job runs
// reads no door and answers generating with the job's hash; the watch time fails the job with
// timeout and drops the late answer; a failure turns to ready after 15 minutes; five snapshot
// changes give 409; a snapshot change during a job does not stop it. Made-up values.
import { describe, expect, it } from 'vitest';
import {
  FAILED_KEEP_MS,
  WATCH_EXTRA_MS,
} from '../../../src/server/u11-briefing/briefing/service.ts';
import { FAKE_MODEL_CONFIG } from '../../../src/server/u11-briefing/briefing/port.ts';
import {
  briefingSetup,
  intentScope,
  restamp,
  settle,
  spaceScope,
  testPort,
} from '../fixtures/briefing-doors.ts';

const body = (packHash: string, regenerate = false) => ({
  scope: spaceScope,
  lang: 'ko' as const,
  packHash,
  regenerate,
});

const events = (setup: ReturnType<typeof briefingSetup>) =>
  setup.log
    .lines()
    .map((l) => l.event)
    .filter((e) => typeof e === 'string' && e.startsWith('briefing-'));

describe('U33 one job per (scope, lang) (BR335.4)', () => {
  it('starts one call for two POSTs of the same key', async () => {
    const setup = briefingSetup();
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    const [a, b] = [
      await setup.service.generate(body(packHash)),
      await setup.service.generate(body(packHash)),
    ];
    expect([a.status, b.status]).toEqual([202, 202]);
    await settle();
    expect(setup.port.calls).toHaveLength(1);
    expect(events(setup).filter((e) => e === 'briefing-job-joined')).toHaveLength(1);
  });

  it('starts one call when two POSTs pass the job check together behind a slow door', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const open = briefingSetup();
    const { packHash } = (await open.service.state(spaceScope, 'ko')).data;
    const setup = briefingSetup({ gate });
    const first = setup.service.generate(body(packHash));
    const second = setup.service.generate(body(packHash, true));
    release();
    const answers = await Promise.all([first, second]);
    expect(answers.map((a) => a.status)).toEqual([202, 202]);
    await settle();
    expect(setup.port.calls).toHaveLength(1);
    expect(events(setup).filter((e) => e === 'briefing-job-started')).toHaveLength(1);
    expect(events(setup).filter((e) => e === 'briefing-job-joined')).toHaveLength(1);
  });

  it('joins a POST of another key (the data changed) to the running job of the same scope', async () => {
    let release: () => void = () => undefined;
    const until = new Promise<void>((resolve) => (release = resolve));
    const setup = briefingSetup({ port: testPort([{ kind: 'wait', until }]) });
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate(body(packHash));
    const joined = await setup.service.generate(body('b'.repeat(64)));
    expect(joined.status).toBe(202);
    expect(joined.data.packHash).toBe(packHash);
    release();
    await settle();
    expect(setup.port.calls).toHaveLength(1);
  });

  it('answers generating with the job hash and reads no door while a job runs (NFR1.339)', async () => {
    const setup = briefingSetup({ port: testPort([{ kind: 'hang' }]) });
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate(body(packHash));
    const before = { ...setup.calls };
    const builds = setup.service.packBuilds;
    const during = await setup.service.state(spaceScope, 'ko');
    expect(during.data.state).toBe('generating');
    expect(during.data.packHash).toBe(packHash);
    expect(setup.calls).toEqual(before);
    expect(setup.service.packBuilds).toBe(builds);
  });
});

describe('U33 watch time and failures (BR335.6)', () => {
  it('fails a silent call with timeout at timeoutMs + 5 s and drops its late answer', async () => {
    let release: () => void = () => undefined;
    const until = new Promise<void>((resolve) => (release = resolve));
    const setup = briefingSetup({ port: testPort([{ kind: 'wait', until }]) });
    const { packHash } = (await setup.service.state(intentScope, 'ko')).data;
    await setup.service.generate({ ...body(packHash), scope: intentScope });
    await settle();
    setup.clock.advance(FAKE_MODEL_CONFIG.timeoutMs + WATCH_EXTRA_MS - 1);
    expect((await setup.service.state(intentScope, 'ko')).data.state).toBe('generating');
    setup.clock.advance(1);
    expect(setup.port.calls[0]!.signal.aborted).toBe(true);
    const failed = await setup.service.state(intentScope, 'ko');
    expect(failed.data.outcome).toEqual({ code: 'timeout' });
    release();
    await settle();
    expect((await setup.service.state(intentScope, 'ko')).data.state).toBe('failed');
    const done = setup.log.lines().filter((l) => l.event === 'briefing-job-done');
    expect(done).toHaveLength(1);
    expect(done[0]).toMatchObject({ result: 'failed', code: 'timeout', level: 40 });
  });

  it('keeps a failure for 15 minutes, then answers ready again', async () => {
    const setup = briefingSetup({ port: testPort([{ kind: 'fail', code: 'credentials' }]) });
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate(body(packHash));
    await settle();
    setup.clock.advance(FAILED_KEEP_MS - 1);
    expect((await setup.service.state(spaceScope, 'ko')).data.state).toBe('failed');
    setup.clock.advance(1);
    expect((await setup.service.state(spaceScope, 'ko')).data.state).toBe('ready');
  });

  it('turns a thrown port error into service-error and an output of the wrong shape into invalid-output', async () => {
    const setup = briefingSetup({
      port: testPort([{ kind: 'throw' }, { kind: 'output', output: { summary: 'x' } }]),
    });
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate(body(packHash));
    await settle();
    expect((await setup.service.state(spaceScope, 'ko')).data.outcome).toEqual({
      code: 'service-error',
    });
    await setup.service.generate(body(packHash));
    await settle();
    expect((await setup.service.state(spaceScope, 'ko')).data.outcome).toEqual({
      code: 'invalid-output',
    });
  });
});

describe('U33 snapshot changes (NFR6.336)', () => {
  it('answers 409 READ_IN_PROGRESS when the snapshot changes in all five attempts', async () => {
    let n = 0;
    const setup = briefingSetup({
      afterAwait: (door) => {
        if (door === 'trace') setup.store.set(restamp(setup.store.get(), `snap-${(n += 1)}`));
      },
    });
    await expect(setup.service.state(spaceScope, 'ko')).rejects.toMatchObject({
      statusCode: 409,
      code: 'READ_IN_PROGRESS',
    });
    expect(n).toBe(5);
  });

  it('keeps a running job when the snapshot changes; it ends under its own key', async () => {
    let release: () => void = () => undefined;
    const until = new Promise<void>((resolve) => (release = resolve));
    const setup = briefingSetup({ port: testPort([{ kind: 'wait', until }]) });
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate(body(packHash));
    setup.store.set(restamp(setup.store.get(), 'snap-next'));
    release();
    await settle();
    const after = await setup.service.state(spaceScope, 'ko');
    expect(after.data.state).toBe('done');
    expect(after.data.briefing?.packHash).toBe(packHash);
    expect(after.data.dataChanged).toBe(false);
  });

  it('ends running jobs without a result on close()', async () => {
    const setup = briefingSetup({ port: testPort([{ kind: 'hang' }]) });
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate(body(packHash));
    await settle();
    await setup.service.close();
    expect(setup.service.runningJobs).toBe(0);
    expect(setup.port.calls[0]!.signal.aborted).toBe(true);
    expect(setup.clock.pending()).toBe(0);
    expect(events(setup).filter((e) => e === 'briefing-job-done')).toHaveLength(0);
  });
});
