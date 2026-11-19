// U36 fixed sample briefings (BR368.1-BR368.7; AC3.7.1-AC3.7.5; NFR2.368, NFR8.364; Q3 A) over the
// real server on the demo records without the test-only switch (sample mode): the six samples of
// demo/briefing-samples.json are the three demo scopes in ko and en, each one's pack hash is the
// current demo pack's (BR368.5 - a demo change shows here), the POST answers done with nothing
// dropped and 3-5 items, model 'sample', zero tokens and cost, no ledger file and no client load;
// GET answers ready, done after the POST, and off + sample for a scope without a sample. The
// sample file holds no demo person's name or e-mail and is at most 32 KB. A missing or broken file
// (service level) means no sample with one warn line. Every request goes to the loopback.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  parseSampleFile,
  sampleKeyOf,
} from '../../../src/server/u11-briefing/briefing/sample-briefings.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { demoWorld } from '../../u34-briefing-privacy/fixtures/demo-world.ts';
import { spaceScope } from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import {
  call,
  controlledSetup,
  DEMO_SCOPES,
  demoServer,
  queryOf,
  type DemoServer,
} from '../fixtures/controls-setup.ts';

const FILE = join(APP_ROOT, 'demo', 'briefing-samples.json');
const LANGS = ['ko', 'en'] as const;

let s: DemoServer;
beforeAll(async () => {
  s = await demoServer();
}, 60_000);
afterAll(async () => s.close());

describe('U36 sample file contents (BR368.1, BR368.5)', () => {
  it('holds the three demo scopes in ko and en, each with the current demo pack hash', async () => {
    const parsed = parseSampleFile(readFileSync(FILE, 'utf8'));
    expect(parsed.ok && parsed.dropped).toBe(0);
    const samples = parsed.ok ? parsed.samples : new Map();
    // U44 (BR444.1): the org scope's ko and en samples join the six (tests/u44-org-briefing).
    expect(samples.size).toBe(8);
    for (const scope of DEMO_SCOPES) {
      for (const lang of LANGS) {
        const sample = samples.get(sampleKeyOf(scope.kind, scope.key, lang));
        const state = await call(s, `/briefings?${queryOf(scope, lang)}`);
        expect([scope.key, lang, state.body.data.state, state.body.data.sample]).toEqual([
          scope.key,
          lang,
          'ready',
          true,
        ]);
        expect(state.body.data.packHash).toBe(sample?.packHash);
      }
    }
  });

  it('keeps every sentence through the verifier: 0 dropped, 3-5 items, sample model (AC3.7.2)', async () => {
    for (const scope of DEMO_SCOPES) {
      for (const lang of LANGS) {
        const { packHash } = (await call(s, `/briefings?${queryOf(scope, lang)}`)).body.data;
        const body = {
          [scope.kind === 'space' ? 'spaceKey' : 'intentKey']: scope.key,
          lang,
          packHash,
        };
        const res = await call(s, '/briefings', { method: 'POST', body });
        const b = res.body.data.briefing;
        expect([scope.key, lang, res.status, res.body.data.state]).toEqual([
          scope.key,
          lang,
          200,
          'done',
        ]);
        expect([
          b.droppedCount,
          b.allDropped,
          b.model,
          b.inputTokens,
          b.estimatedCostCents,
        ]).toEqual([0, false, 'sample', 0, 0]);
        expect(b.items.length >= 3 && b.items.length <= 5).toBe(true);
        expect(b.summary.evidence.length).toBeGreaterThan(0);
        expect(res.body.data).toMatchObject({ sample: true, regenerateAllowed: false });
        const again = await call(s, `/briefings?${queryOf(scope, lang)}`);
        expect(again.body.data.state).toBe('done');
      }
    }
    expect(s.loads.loads).toBe(0);
    expect(existsSync(join(s.tmp.dataDir, 'briefing-usage.json'))).toBe(false);
  });

  it('answers off + sample for a demo scope without a sample, with no enable link to follow', async () => {
    const spaces = s.server.manager.get().spaces.map((sp) => sp.spaceKey);
    const other = spaces.find((k) => !DEMO_SCOPES.some((d) => d.key === k))!;
    const res = await call(s, `/briefings?${queryOf({ kind: 'space', key: other }, 'ko')}`);
    expect(res.body.data).toMatchObject({ state: 'off', sample: true, packHash: '' });
    const preview = await call(s, `/briefings/preview?${queryOf(DEMO_SCOPES[0], 'ko')}`);
    expect([preview.status, preview.body.error.details.fields]).toEqual([
      400,
      [{ field: 'mode', reason: 'invalid' }],
    ]);
  });

  it('holds demo data only (no demo person name or e-mail) and stays within 32 KB (SD-6)', async () => {
    const text = readFileSync(FILE, 'utf8');
    expect(statSync(FILE).size).toBeLessThanOrEqual(32 * 1024);
    const world = await demoWorld();
    try {
      const names = [
        ...world.people.people.flatMap((p) => [p.displayName, ...p.emails]),
        ...world.laneNames,
      ].filter((n) => n.trim().length >= 2);
      expect(names.length).toBeGreaterThan(0);
      expect(names.filter((n) => text.includes(n))).toEqual([]);
      expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    } finally {
      await world.cleanup();
    }
  });
});

describe('U36 sample file problems (BR368.4)', () => {
  it('has no sample when the file is missing or broken, with one warn line each', async () => {
    for (const [samples, reason] of [
      [null, 'read-failed'],
      ['{not json', 'not-json'],
    ] as const) {
      const setup = await controlledSetup({ fakeFlag: false, samples });
      const answer = await setup.service.state(spaceScope, 'ko');
      expect(answer.data).toMatchObject({ state: 'off', sample: true });
      await setup.service.state(spaceScope, 'en');
      const lines = setup.log.lines().filter((l) => l.event === 'briefing-samples-unreadable');
      expect(lines.map((l) => [l.reason, l.level])).toEqual([[reason, 40]]);
    }
  });

  it('answers a made-up sample of the test scope without the port, and 409 for an old hash', async () => {
    const one = (text: string) => ({ text, factIds: ['f-1'] });
    const file = JSON.stringify({
      schemaVersion: 1,
      marker: 'atlas-briefing-samples-v1',
      samples: [
        {
          scope: spaceScope,
          lang: 'ko',
          packHash: 'e'.repeat(64),
          output: {
            summary: one('요약'),
            verdict: 'watch',
            items: [one('하나'), one('둘'), one('셋')],
            anomalyNotes: [],
            nextDecisions: [],
          },
        },
        { scope: spaceScope, lang: 'en', packHash: 'bad', output: {} },
      ],
    });
    const setup = await controlledSetup({ fakeFlag: false, samples: file });
    const ready = await setup.service.state(spaceScope, 'ko');
    expect(ready.data).toMatchObject({ state: 'ready', sample: true, regenerateAllowed: false });
    await expect(
      setup.service.generate({
        scope: spaceScope,
        lang: 'ko',
        packHash: 'f'.repeat(64),
        regenerate: false,
      }),
    ).rejects.toMatchObject({ statusCode: 409 });
    const done = await setup.service.generate({
      scope: spaceScope,
      lang: 'ko',
      packHash: ready.data.packHash,
      regenerate: false,
    });
    expect(done.data).toMatchObject({ state: 'done', sample: true, dataChanged: false });
    expect(done.data.briefing?.droppedCount).toBe(0);
    expect(setup.port.calls).toHaveLength(0);
    expect(setup.ledger.size).toBe(0);
    expect((await setup.service.state(spaceScope, 'en')).data).toMatchObject({
      state: 'off',
      sample: true,
    });
    const bad = setup.log.lines().filter((l) => l.event === 'briefing-samples-unreadable');
    expect(bad.map((l) => l.reason)).toEqual(['bad-sample']);
  });
});
