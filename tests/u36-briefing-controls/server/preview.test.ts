// U36 preview (C51; BR364.1, BR364.2; NFR1.366, NFR2.361, NFR2.362, NFR2.367): the route's closed
// query, no-store and the sample-mode 400; the service's branches in order - off, a running job,
// no consent, the count limit, the token limit and a pass - none of which calls the port or counts;
// the preview's pack is exactly the pack the same hash's POST puts in the request's data area; the
// demo simulation's preview holds no demo person's name; and the size bound behind the 160 KB
// limit (the answer is the data area plus a small fixed part, and the data area of a pack within
// 40,000 estimated tokens is at most 120,000 bytes). Every value is made up.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FAKE_MODEL_CONFIG } from '../../../src/server/u11-briefing/briefing/port.ts';
import {
  dataTextOf,
  estimateTokens,
} from '../../../src/server/u11-briefing/briefing/wire-request.ts';
import { briefingApp, get } from '../../u33-briefing-thread/fixtures/briefing-app.ts';
import {
  settle,
  spaceScope,
  SPACE_KEY,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { demoWorld } from '../../u34-briefing-privacy/fixtures/demo-world.ts';
import {
  call,
  consentOf,
  controlledSetup,
  DEMO_SCOPES,
  demoServer,
  enableSimulation,
  queryOf,
  type DemoServer,
} from '../fixtures/controls-setup.ts';

const Q = `spaceKey=${encodeURIComponent(SPACE_KEY)}&lang=ko`;

describe('U36 GET /briefings/preview route (NFR2.367)', () => {
  it('takes the closed query with no-store and answers 400 mode in sample mode', async () => {
    const s = await controlledSetup();
    const app = await briefingApp({ ...s, calls: s.calls, port: s.port } as never);
    const ok = await get(app, `/api/v1/briefings/preview?${Q}`);
    expect([ok.status, ok.headers['cache-control']]).toEqual([200, 'no-store']);
    expect(ok.body.data).toMatchObject({ packHash: expect.stringMatching(/^[0-9a-f]{64}$/) });
    const unknown = await get(app, `/api/v1/briefings/preview?${Q}&extra=1`);
    expect(unknown.body.error?.details).toMatchObject({ fields: [{ field: 'query' }] });
    expect(unknown.status).toBe(400);
    await app.close();
    const sample = await controlledSetup({ fakeFlag: false });
    const sampleApp = await briefingApp(sample as never);
    const refused = await get(sampleApp, `/api/v1/briefings/preview?${Q}`);
    expect([refused.status, refused.body.error?.details?.fields]).toEqual([
      400,
      [{ field: 'mode', reason: 'invalid' }],
    ]);
    await sampleApp.close();
  });
});

describe('U36 preview branches (BR364.1)', () => {
  it('stops at off, a running job, the consent, the count and the tokens, and passes otherwise', async () => {
    const s = await controlledSetup();
    s.setControls({ enabled: false });
    const off = (await s.service.preview(spaceScope, 'ko')).data;
    expect([off.blocked, off.pack, off.packHash]).toEqual([{ code: 'disabled' }, undefined, '']);
    s.setControls({ enabled: true, consent: null });
    expect((await s.service.preview(spaceScope, 'ko')).data.blocked).toEqual({
      code: 'consent-required',
    });
    s.setControls({ consent: consentOf(s.settings()), periodLimit: 1 });
    s.ledger.reserve(s.clock.now());
    const count = (await s.service.preview(spaceScope, 'ko')).data;
    expect([count.blocked, count.usage.used, count.pack?.facts.length]).toEqual([
      { code: 'count-limit' },
      1,
      count.pack?.facts.length,
    ]);
    expect(count.pack).toBeDefined();
    s.setControls({ periodLimit: 20 });
    const pass = (await s.service.preview(spaceScope, 'ko')).data;
    expect(pass.blocked).toBeUndefined();
    expect(pass).toMatchObject({ model: 'fake', usage: { used: 1, limit: 20, periodDays: 1 } });
    expect(pass.factCounts.reduce((n, r) => n + r.count, 0)).toBe(pass.pack!.facts.length);
    expect(pass.estimatedInputTokens).toBeGreaterThan(estimateTokens(dataTextOf(pass.pack!, 'ko')));
    const tight = await controlledSetup({
      model: { ...FAKE_MODEL_CONFIG, maxInputTokens: pass.estimatedInputTokens - 1 },
    });
    expect((await tight.service.preview(spaceScope, 'ko')).data.blocked).toEqual({
      code: 'token-limit',
      maxInputTokens: pass.estimatedInputTokens - 1,
    });
    const exact = await controlledSetup({
      model: { ...FAKE_MODEL_CONFIG, maxInputTokens: pass.estimatedInputTokens },
    });
    expect((await exact.service.preview(spaceScope, 'ko')).data.blocked).toBeUndefined();
    await s.service.generate({
      scope: spaceScope,
      lang: 'ko',
      packHash: pass.packHash,
      regenerate: false,
    });
    const running = (await s.service.preview(spaceScope, 'ko')).data;
    expect([running.running, running.packHash]).toEqual([true, pass.packHash]);
    await settle(10);
    expect([tight.port.calls.length, exact.port.calls.length, tight.ledger.size]).toEqual([
      0, 0, 0,
    ]);
    expect(s.ledger.size).toBe(2);
    const lines = s.log.lines().filter((l) => l.event === 'briefing-preview');
    expect(
      Object.keys(lines[0]!).filter(
        (k) => !['level', 'time', 'pid', 'hostname', 'msg'].includes(k),
      ),
    ).toEqual(['event', 'scopeKind', 'lang', 'facts', 'estimatedInputTokens']);
  });
});

describe('U36 preview pack = the sent pack (BR364.2, NFR2.362)', () => {
  it('shows exactly the data area the same hash POST hands the port', async () => {
    const s = await controlledSetup();
    const preview = (await s.service.preview(spaceScope, 'en')).data;
    await s.service.generate({
      scope: spaceScope,
      lang: 'en',
      packHash: preview.packHash,
      regenerate: false,
    });
    await settle(10);
    const sent = s.port.calls[0]!;
    expect(dataTextOf(sent.pack, sent.lang)).toBe(dataTextOf(preview.pack!, 'en'));
    expect(JSON.stringify(sent.pack)).toBe(JSON.stringify(preview.pack));
  });

  it('bounds the answer: the data area plus a small fixed part, 3 bytes a token at most', async () => {
    const s = await controlledSetup();
    const data = (await s.service.preview(spaceScope, 'ko')).data;
    const answer = Buffer.byteLength(JSON.stringify({ data }), 'utf8');
    const area = Buffer.byteLength(dataTextOf(data.pack!, 'ko'), 'utf8');
    expect(answer - area).toBeLessThanOrEqual(2_048);
    for (const text of [
      'a'.repeat(3_000),
      '가'.repeat(3_000),
      '𝔸'.repeat(1_000),
      'x가'.repeat(900),
    ]) {
      expect(Buffer.byteLength(text, 'utf8')).toBeLessThanOrEqual(3 * estimateTokens(text));
    }
    expect(3 * 40_000 + 2_048).toBeLessThanOrEqual(160 * 1024);
  });
});

describe('U36 demo simulation preview (NFR2.362)', () => {
  let s: DemoServer;
  beforeAll(async () => {
    s = await demoServer({ ATLAS_E2E_FAKE_BRIEFING: '1' });
    await enableSimulation(s);
  }, 60_000);
  afterAll(async () => s.close());

  it('holds pseudonyms and no demo person name or e-mail, and never loads the client', async () => {
    const world = await demoWorld();
    try {
      const names = world.people.people
        .flatMap((p) => [p.displayName, ...p.emails])
        .filter((n) => n.trim().length >= 2);
      for (const scope of DEMO_SCOPES) {
        const res = await call(s, `/briefings/preview?${queryOf(scope, 'ko')}`);
        const text = JSON.stringify(res.body.data);
        expect(res.status).toBe(200);
        expect(names.filter((n) => text.includes(n))).toEqual([]);
      }
      const defaultPack = await call(s, `/briefings/preview?${queryOf(DEMO_SCOPES[0], 'ko')}`);
      expect(defaultPack.body.data.pseudonymCount).toBe(2);
      expect(JSON.stringify(defaultPack.body.data.pack)).toContain('사람 1');
    } finally {
      await world.cleanup();
    }
    expect(s.loads.loads).toBe(0);
  });
});
