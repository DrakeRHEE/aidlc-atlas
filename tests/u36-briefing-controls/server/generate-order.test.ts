// U36 POST order (BR365.1, BR365.2, BR366.2-BR366.4; performance-design.md PD-1, PD-1a;
// security-design.md SD-1; scalability-design.md SCD-1) in the simulation over the U33 test port:
// the three blocks, a cache hit and a join leave the ledger as it was; five POSTs of one key call
// the port once and count once; five keys at two left pass two; while the ledger write is held,
// switching off, changing the model with a consent or changing the data mode sends nothing and
// takes the count back; a failed write ends in service-error for the joined POST too; the watch
// time and close() while writing take the count back. Every value is made up.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import type { BriefingLang } from '../../../src/shared/contracts/index.ts';
import { FAKE_MODEL_CONFIG } from '../../../src/server/u11-briefing/briefing/port.ts';
import {
  WATCH_EXTRA_MS,
  type BriefingScopeQuery,
} from '../../../src/server/u11-briefing/briefing/service.ts';
import { USAGE_SECTION } from '../../../src/server/u11-briefing/briefing/usage-ledger.ts';
import {
  briefingSnapshot,
  DONE,
  intentScope,
  settle,
  spaceScope,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { consentOf, controlledSetup, type ControlledSetup } from '../fixtures/controls-setup.ts';

const doneScope = { kind: 'intent', key: DONE } as const;

const hashOf = async (s: ControlledSetup, scope: BriefingScopeQuery, lang: BriefingLang = 'ko') =>
  (await s.service.state(scope, lang)).data.packHash;
const post = (
  s: ControlledSetup,
  scope: BriefingScopeQuery,
  packHash: string,
  lang: BriefingLang = 'ko',
  regenerate = false,
) => s.service.generate({ scope, lang, packHash, regenerate });
const aborted = (s: ControlledSetup) =>
  s.log
    .lines()
    .filter((l) => l.event === 'briefing-send-aborted')
    .map((l) => l.reason);

/** Holds the ledger's section write until the returned function is called. */
function holdWrites(s: ControlledSetup): () => void {
  let release: () => void = () => undefined;
  s.sections.gate(USAGE_SECTION).hold = new Promise<void>((r) => (release = r));
  return () => {
    s.sections.gate(USAGE_SECTION).hold = null;
    release();
  };
}

describe('U36 checks before sending (BR365.1 (8)-(10), BR365.2)', () => {
  it('blocks without a consent, at the count limit and over the token limit, counting nothing', async () => {
    const s = await controlledSetup();
    const hash = await hashOf(s, spaceScope);
    s.setControls({ consent: null });
    const consent = await post(s, spaceScope, hash);
    expect([consent.status, consent.data.state, consent.data.outcome]).toEqual([
      200,
      'blocked',
      { code: 'consent-required' },
    ]);
    s.setControls({ consent: consentOf(s.settings()), periodLimit: 1 });
    s.ledger.reserve(s.clock.now());
    const count = await post(s, spaceScope, hash);
    expect([count.data.outcome?.code, count.data.usage?.used, count.data.usage?.nextAt]).toEqual([
      'count-limit',
      1,
      new Date(s.clock.now() + 24 * 3_600_000).toISOString(),
    ]);
    const tight = await controlledSetup({ model: { ...FAKE_MODEL_CONFIG, maxInputTokens: 100 } });
    const tokens = await post(tight, spaceScope, await hashOf(tight, spaceScope));
    expect(tokens.data.outcome).toMatchObject({ code: 'token-limit', maxInputTokens: 100 });
    expect(tokens.data.outcome!.estimatedInputTokens).toBeGreaterThan(100);
    await settle(10);
    expect([
      s.port.calls.length,
      tight.port.calls.length,
      s.ledger.size,
      tight.ledger.size,
    ]).toEqual([0, 0, 1, 0]);
    expect((await s.service.state(spaceScope, 'ko')).data.state).toBe('ready');
    const blocked = s.log.lines().filter((l) => l.event === 'briefing-blocked');
    expect(blocked.map((l) => l.code)).toEqual(['consent-required', 'count-limit']);
  });

  it('counts a started job once, and neither a join nor a cache hit (BR366.3)', async () => {
    const s = await controlledSetup();
    const hash = await hashOf(s, spaceScope);
    const first = post(s, spaceScope, hash);
    const second = post(s, spaceScope, hash);
    expect([(await first).status, (await second).status]).toEqual([202, 202]);
    expect((await first).data.usage).toEqual({ used: 1, limit: 20, periodDays: 1 });
    await settle(10);
    expect(s.port.calls).toHaveLength(1);
    const cached = await post(s, spaceScope, hash);
    expect([cached.status, cached.data.state, s.ledger.size]).toEqual([200, 'done', 1]);
    expect(s.sections.raws.get(USAGE_SECTION)?.sentAt).toHaveLength(1);
  });
});

describe('U36 concurrent POSTs (SCD-1)', () => {
  it('calls the port once for five POSTs of one key and counts one', async () => {
    const s = await controlledSetup();
    const hash = await hashOf(s, intentScope);
    const answers = await Promise.all(Array.from({ length: 5 }, () => post(s, intentScope, hash)));
    expect(answers.map((a) => a.status)).toEqual([202, 202, 202, 202, 202]);
    await settle(10);
    expect([s.port.calls.length, s.ledger.size]).toEqual([1, 1]);
  });

  it('passes two of five keys when two calls are left, the others blocked', async () => {
    const s = await controlledSetup({ controls: { periodLimit: 3 } });
    s.ledger.reserve(s.clock.now());
    const keys: Array<[BriefingScopeQuery, BriefingLang]> = [
      [spaceScope, 'ko'],
      [spaceScope, 'en'],
      [intentScope, 'ko'],
      [intentScope, 'en'],
      [doneScope, 'ko'],
    ];
    const hashes = await Promise.all(keys.map(([scope, lang]) => hashOf(s, scope, lang)));
    const answers = await Promise.all(
      keys.map(([scope, lang], i) => post(s, scope, hashes[i]!, lang)),
    );
    expect(answers.filter((a) => a.status === 202)).toHaveLength(2);
    expect(answers.filter((a) => a.data.outcome?.code === 'count-limit')).toHaveLength(3);
    await settle(10);
    expect([s.port.calls.length, s.ledger.size]).toEqual([2, 3]);
  });
});

describe('U36 the one read before the call (PD-1 (13), PD-1a, SD-1)', () => {
  it('sends nothing and takes the count back when switched off while the ledger is written', async () => {
    const s = await controlledSetup();
    const release = holdWrites(s);
    expect((await post(s, spaceScope, await hashOf(s, spaceScope))).status).toBe(202);
    s.setControls({ enabled: false });
    release();
    await settle(10);
    expect([s.port.calls.length, s.ledger.size, aborted(s)]).toEqual([0, 0, ['disabled']]);
    expect(s.sections.raws.get(USAGE_SECTION)?.sentAt).toEqual([]);
    expect((await s.service.state(spaceScope, 'ko')).data.state).toBe('off');
  });

  it('sends nothing when the model changed with a new consent meanwhile (recipient-changed)', async () => {
    const s = await controlledSetup();
    const release = holdWrites(s);
    await post(s, spaceScope, await hashOf(s, spaceScope));
    s.setSettings({ modelId: 'anthropic.claude-opus-5-5' });
    s.setControls({ consent: consentOf(s.settings()) });
    release();
    await settle(10);
    expect([s.port.calls.length, s.ledger.size, aborted(s)]).toEqual([0, 0, ['recipient-changed']]);
    expect((await s.service.state(spaceScope, 'ko')).data.state).toBe('ready');
  });

  it('sends nothing when the consent or the data mode changed meanwhile', async () => {
    const s = await controlledSetup();
    let release = holdWrites(s);
    const hash = await hashOf(s, spaceScope);
    await post(s, spaceScope, hash);
    s.setSettings({ region: 'eu-west-3' });
    release();
    await settle(10);
    release = holdWrites(s);
    s.setSettings({ region: 'us-east-1' });
    await post(s, spaceScope, hash);
    s.store.set(briefingSnapshot({ dataMode: 'real' }));
    release();
    await settle(10);
    expect(aborted(s)).toEqual(['consent', 'mode-changed']);
    expect([s.port.calls.length, s.real.calls.length, s.ledger.size]).toEqual([0, 0, 0]);
  });
});

describe('U36 a mode change during the pack awaits (review R-02)', () => {
  it('answers 409 when the simulation turns into real mode, for the POST and the preview', async () => {
    let release: () => void = () => undefined;
    let gate: Promise<void> = Promise.resolve();
    const s = await controlledSetup({
      get gate() {
        return gate;
      },
    });
    const hash = await hashOf(s, spaceScope);
    gate = new Promise<void>((r) => (release = r));
    const posted = post(s, spaceScope, hash);
    await settle();
    s.store.set(briefingSnapshot({ dataMode: 'real' }));
    release();
    await expect(posted).rejects.toMatchObject({ statusCode: 409, code: 'READ_IN_PROGRESS' });
    s.store.set(briefingSnapshot());
    gate = new Promise<void>((r) => (release = r));
    const previewed = s.service.preview(spaceScope, 'ko');
    await settle();
    s.store.set(briefingSnapshot({ dataMode: 'real' }));
    release();
    await expect(previewed).rejects.toMatchObject({ statusCode: 409 });
    await settle(10);
    expect([s.port.calls.length, s.real.calls.length, s.ledger.size]).toEqual([0, 0, 0]);
  });
});

describe('U36 ledger write failure and the ends while writing (BR366.4, PD-1a)', () => {
  it('ends in service-error without sending when the write fails, the joined POST too', async () => {
    const s = await controlledSetup();
    const release = holdWrites(s);
    s.sections.gate(USAGE_SECTION).fail = Object.assign(new Error('write failed'), { code: 'EIO' });
    const hash = await hashOf(s, spaceScope);
    await post(s, spaceScope, hash);
    const joined = await post(s, spaceScope, hash);
    expect(joined.status).toBe(202);
    release();
    await settle(10);
    expect([s.port.calls.length, s.ledger.size]).toEqual([0, 0]);
    const state = await s.service.state(spaceScope, 'ko');
    expect([state.data.state, state.data.outcome]).toEqual(['failed', { code: 'service-error' }]);
    const failed = s.log.lines().filter((l) => l.event === 'briefing-usage-write-failed');
    expect(failed.map((l) => [l.errorName, l.code, l.level])).toEqual([['Error', 'EIO', 50]]);
  });

  it('takes the count back when the watch time runs out or the app closes while writing', async () => {
    const s = await controlledSetup();
    let release = holdWrites(s);
    await post(s, spaceScope, await hashOf(s, spaceScope));
    s.clock.advance(FAKE_MODEL_CONFIG.timeoutMs + WATCH_EXTRA_MS);
    release();
    await settle(10);
    const timedOut = await s.service.state(spaceScope, 'ko');
    expect([timedOut.data.state, timedOut.data.outcome?.code]).toEqual(['failed', 'timeout']);
    release = holdWrites(s);
    await post(s, intentScope, await hashOf(s, intentScope));
    await s.service.close();
    release();
    await settle(10);
    expect(aborted(s)).toEqual(['timeout', 'closed']);
    expect([s.port.calls.length, s.ledger.size]).toEqual([0, 0]);
  });
});
