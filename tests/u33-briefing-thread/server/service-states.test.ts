// U33 BriefingService states and the POST check order (AC3.1.1-AC3.1.3, AC3.4.1, AC3.4.3; BR335.1
// -BR335.5, BR335.7, BR336.4; functional-spec.md section 4.1): off without a pack, ready, a 202
// generating that answers 202 again when joined, done with the briefing, failed, done + dataChanged
// after one fact changes, regenerateAllowed only for an all-dropped briefing, both 409 reasons, a
// 404 before any door, ko and en asked once each, and GET never starting a call. Made-up values.
import { describe, expect, it } from 'vitest';
import { BriefingConflictError } from '../../../src/server/u11-briefing/briefing/service.ts';
import {
  briefingSetup,
  intentScope,
  OPEN,
  settle,
  spaceScope,
  testPort,
} from '../fixtures/briefing-doors.ts';

const post = (
  setup: ReturnType<typeof briefingSetup>,
  packHash: string,
  extra: {
    regenerate?: boolean;
    lang?: 'ko' | 'en';
    scope?: typeof spaceScope | typeof intentScope;
  } = {},
) =>
  setup.service.generate({
    scope: extra.scope ?? spaceScope,
    lang: extra.lang ?? 'ko',
    packHash,
    regenerate: extra.regenerate ?? false,
  });

/** A bad output: every sentence names a number the facts do not hold. */
const allDroppedOutput = () => {
  const bad = { text: '대기 999시간', factIds: ['f-1'] };
  return {
    summary: bad,
    verdict: 'unclear',
    items: [bad, bad, bad],
    anomalyNotes: [],
    nextDecisions: [],
  };
};

describe('U33 briefing states (BR335.2)', () => {
  it('answers off without building a pack or reading a door when briefings are off', async () => {
    const setup = briefingSetup({ enabled: false });
    const answer = await setup.service.state(spaceScope, 'ko');
    expect(answer.data).toEqual({
      scope: { kind: 'space', key: spaceScope.key, label: 'default' },
      lang: 'ko',
      sample: false,
      state: 'off',
      packHash: '',
    });
    expect(setup.service.packBuilds).toBe(0);
    expect(setup.calls.decisions + setup.calls.directory).toBe(0);
    const posted = await post(setup, 'a'.repeat(64));
    expect(posted.status).toBe(200);
    expect(posted.data.state).toBe('off');
    expect(setup.port.calls).toHaveLength(0);
  });

  it('answers ready, then 202 generating on POST, then done after the call (one call)', async () => {
    const setup = briefingSetup();
    const ready = await setup.service.state(spaceScope, 'ko');
    expect(ready.data.state).toBe('ready');
    expect(ready.data.packHash).toMatch(/^[0-9a-f]{64}$/);
    expect(ready.data.regenerateAllowed).toBe(false);
    const started = await post(setup, ready.data.packHash);
    expect(started.status).toBe(202);
    expect(started.data.state).toBe('generating');
    expect(setup.port.calls).toHaveLength(0);
    await settle();
    expect(setup.port.calls).toHaveLength(1);
    const done = await setup.service.state(spaceScope, 'ko');
    expect(done.data.state).toBe('done');
    expect(done.data.dataChanged).toBe(false);
    expect(done.data.briefing?.model).toBe('fake');
    expect(done.data.briefing?.packHash).toBe(ready.data.packHash);
    expect(done.data.briefing?.items.length).toBeGreaterThanOrEqual(3);
  });

  it('answers 200 done for a POST of the cached key with no new call', async () => {
    const setup = briefingSetup();
    const ready = await setup.service.state(spaceScope, 'ko');
    await post(setup, ready.data.packHash);
    await settle();
    const again = await post(setup, ready.data.packHash);
    expect(again.status).toBe(200);
    expect(again.data.state).toBe('done');
    expect(setup.port.calls).toHaveLength(1);
  });

  it('answers failed for the failed key and starts again on the next POST (BR335.6)', async () => {
    const setup = briefingSetup({ port: testPort([{ kind: 'fail', code: 'refusal' }]) });
    const ready = await setup.service.state(intentScope, 'ko');
    await post(setup, ready.data.packHash, { scope: intentScope });
    await settle();
    const failed = await setup.service.state(intentScope, 'ko');
    expect(failed.data.state).toBe('failed');
    expect(failed.data.outcome).toEqual({ code: 'refusal' });
    const retried = await post(setup, ready.data.packHash, { scope: intentScope });
    expect(retried.status).toBe(202);
    await settle();
    expect(setup.port.calls).toHaveLength(2);
    expect((await setup.service.state(intentScope, 'ko')).data.state).toBe('done');
  });

  it('shows the earlier briefing as done + dataChanged once a fact changes (BR336.4)', async () => {
    const waits: Record<string, number> = { [OPEN]: 5 };
    const setup = briefingSetup({ waitHours: waits });
    const ready = await setup.service.state(intentScope, 'ko');
    await post(setup, ready.data.packHash, { scope: intentScope });
    await settle();
    waits[OPEN] = 9;
    const changed = await setup.service.state(intentScope, 'ko');
    expect(changed.data.state).toBe('done');
    expect(changed.data.dataChanged).toBe(true);
    expect(changed.data.packHash).not.toBe(ready.data.packHash);
    expect(changed.data.briefing?.packHash).toBe(ready.data.packHash);
    const fresh = await post(setup, changed.data.packHash, { scope: intentScope });
    expect(fresh.status).toBe(202);
  });

  it('allows a regenerate only for an all-dropped briefing; else 409 regenerate-not-needed', async () => {
    const setup = briefingSetup({
      port: testPort([{ kind: 'output', output: allDroppedOutput() }]),
    });
    const ready = await setup.service.state(spaceScope, 'ko');
    await post(setup, ready.data.packHash);
    await settle();
    const dropped = await setup.service.state(spaceScope, 'ko');
    expect(dropped.data.briefing?.allDropped).toBe(true);
    expect(dropped.data.regenerateAllowed).toBe(true);
    const again = await post(setup, ready.data.packHash, { regenerate: true });
    expect(again.status).toBe(202);
    await settle();
    const good = await setup.service.state(spaceScope, 'ko');
    expect(good.data.briefing?.allDropped).toBe(false);
    expect(good.data.regenerateAllowed).toBe(false);
    await expect(post(setup, ready.data.packHash, { regenerate: true })).rejects.toMatchObject({
      statusCode: 409,
      details: { reason: 'regenerate-not-needed' },
    });
  });

  it('refuses a stale pack hash with 409 pack-changed and calls nothing', async () => {
    const setup = briefingSetup();
    const error = await post(setup, 'f'.repeat(64)).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BriefingConflictError);
    expect(error).toMatchObject({
      statusCode: 409,
      code: 'CONFLICT',
      details: { reason: 'pack-changed' },
    });
    await settle();
    expect(setup.port.calls).toHaveLength(0);
  });

  it('answers 404 for an unknown scope key before any door is read', async () => {
    const setup = briefingSetup();
    await expect(setup.service.state({ kind: 'space', key: 'nope' }, 'ko')).rejects.toMatchObject({
      statusCode: 404,
    });
    await expect(
      post(setup, 'a'.repeat(64), { scope: { kind: 'intent', key: 'nope' } as never }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(setup.calls.decisions + setup.calls.directory).toBe(0);
  });

  it('makes ko and en briefings apart, one call each, with the language passed (BR335.7)', async () => {
    const setup = briefingSetup();
    const ko = await setup.service.state(spaceScope, 'ko');
    const en = await setup.service.state(spaceScope, 'en');
    expect(en.data.packHash).toBe(ko.data.packHash);
    await post(setup, ko.data.packHash, { lang: 'ko' });
    await post(setup, en.data.packHash, { lang: 'en' });
    await settle();
    expect(setup.port.calls.map((c) => c.lang).sort()).toEqual(['en', 'ko']);
    const enView = (await setup.service.state(spaceScope, 'en')).data.briefing;
    const koView = (await setup.service.state(spaceScope, 'ko')).data.briefing;
    expect(enView?.summary?.text).toMatch(/^Summary/);
    expect(koView?.summary?.text).toMatch(/^요약/);
  });

  it('never calls the model from GET, however often it is asked (BR335.1)', async () => {
    const setup = briefingSetup();
    for (let i = 0; i < 10; i += 1) await setup.service.state(spaceScope, 'ko');
    await settle();
    expect(setup.port.calls).toHaveLength(0);
    expect(setup.service.runningJobs).toBe(0);
  });
});
