// U33 routes (AC4.6.1, AC4.6.2, AC3.1.4; BR338.1-BR338.3; security-design.md S1, S2): GET 400 for an
// unknown name, a name given twice, both keys, none, an empty value and a wrong lang, 404 for an
// unknown key; POST 403 without and with another Origin, 413 over 1 KiB, 415 for text/plain,
// 400 for an unknown field, both keys, no lang, a short hash, a non-boolean regenerate and no
// scope, 404, 409 pack-changed and regenerate-not-needed, 200 and 202; no-store on every answer
// (403 recorded); error bodies never repeat what was sent. Made-up values.
import { afterEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import {
  briefingSetup,
  settle,
  SPACE_KEY,
  type BriefingSetup,
} from '../fixtures/briefing-doors.ts';
import { briefingApp, get, post } from '../fixtures/briefing-app.ts';

let app: FastifyInstance | null = null;
afterEach(async () => {
  await app?.close();
  app = null;
});

async function open(options: Parameters<typeof briefingSetup>[0] = {}): Promise<BriefingSetup> {
  const setup = briefingSetup(options);
  app = await briefingApp(setup);
  return setup;
}

const SPACE = encodeURIComponent(SPACE_KEY);
const fieldOf = (answer: { body: { error?: { details?: Record<string, unknown> } } }) =>
  (answer.body.error?.details?.fields as { field: string }[] | undefined)?.[0]?.field;

describe('U33 GET /briefings (S1)', () => {
  it('answers the state with no-store, and 400 for six malformed queries', async () => {
    await open();
    const ok = await get(app!, `/api/v1/briefings?spaceKey=${SPACE}&lang=ko`);
    expect(ok.status).toBe(200);
    expect(ok.body.data?.state).toBe('ready');
    expect(ok.body.meta?.snapshotId).toBe('snap-u33');
    expect(ok.headers['cache-control']).toBe('no-store');
    const bad = [
      [`/api/v1/briefings?spaceKey=${SPACE}&lang=ko&x=1`, 'query'],
      [`/api/v1/briefings?spaceKey=${SPACE}&spaceKey=${SPACE}&lang=ko`, 'query'],
      [`/api/v1/briefings?spaceKey=${SPACE}&intentKey=${SPACE}&lang=ko`, 'scope'],
      ['/api/v1/briefings?lang=ko', 'scope'],
      ['/api/v1/briefings?spaceKey=&lang=ko', 'spaceKey'],
      [`/api/v1/briefings?spaceKey=${SPACE}&lang=fr`, 'lang'],
    ] as const;
    for (const [url, field] of bad) {
      const answer = await get(app!, url);
      expect(answer.status).toBe(400);
      expect(fieldOf(answer)).toBe(field);
      expect(answer.headers['cache-control']).toBe('no-store');
      expect(answer.text.includes('demo-u33')).toBe(false);
    }
  });

  it('answers 404 for an unknown key with no-store', async () => {
    await open();
    const answer = await get(app!, '/api/v1/briefings?intentKey=nope&lang=en');
    expect(answer.status).toBe(404);
    expect(answer.body.error?.code).toBe('NOT_FOUND');
    expect(answer.headers['cache-control']).toBe('no-store');
  });
});

describe('U33 POST /briefings (S2)', () => {
  it('refuses another or no Origin with 403 before the route (and records no-store)', async () => {
    const setup = await open();
    const body = { spaceKey: SPACE_KEY, lang: 'ko', packHash: 'a'.repeat(64) };
    const none = await post(app!, body, { 'content-type': 'application/json' });
    const other = await post(app!, body, {
      origin: 'http://evil.example',
      'content-type': 'application/json',
    });
    expect([none.status, other.status]).toEqual([403, 403]);
    expect(none.body.error?.code).toBe('FORBIDDEN_ORIGIN');
    // Recorded (SC-1): the app hook's 403 belongs to this route's context, so the plugin's onSend
    // hook runs for it too and it carries no-store as well.
    expect(other.headers['cache-control']).toBe('no-store');
    expect(none.headers['cache-control']).toBe('no-store');
    expect(setup.service.packBuilds).toBe(0);
  });

  it('answers 413 over 1 KiB and 415 for text/plain, both no-store', async () => {
    await open();
    const big = await post(app!, {
      spaceKey: SPACE_KEY,
      lang: 'ko',
      packHash: 'a'.repeat(64),
      pad: 'x'.repeat(1_100),
    });
    expect(big.status).toBe(413);
    expect(big.headers['cache-control']).toBe('no-store');
    const plain = await post(app!, 'lang=ko', {
      origin: 'http://127.0.0.1:4790',
      'content-type': 'text/plain',
    });
    expect(plain.status).toBe(415);
    expect(plain.headers['cache-control']).toBe('no-store');
  });

  it('answers 400 for six malformed bodies with a fixed field name', async () => {
    await open();
    const hash = 'a'.repeat(64);
    const bad = [
      [
        { spaceKey: SPACE_KEY, lang: 'ko', packHash: hash, extra: 'SAMPLE-RECORD-TEXT-7f3a' },
        'body',
      ],
      [{ spaceKey: SPACE_KEY, intentKey: SPACE_KEY, lang: 'ko', packHash: hash }, 'scope'],
      [{ spaceKey: SPACE_KEY, packHash: hash }, 'lang'],
      [{ spaceKey: SPACE_KEY, lang: 'ko', packHash: 'abc' }, 'packHash'],
      [{ spaceKey: SPACE_KEY, lang: 'ko', packHash: hash, regenerate: 'true' }, 'regenerate'],
      [{ lang: 'ko', packHash: hash }, 'scope'],
    ] as const;
    for (const [body, field] of bad) {
      const answer = await post(app!, body);
      expect(answer.status).toBe(400);
      expect(fieldOf(answer)).toBe(field);
      expect(answer.headers['cache-control']).toBe('no-store');
      expect(answer.text.includes('SAMPLE-RECORD-TEXT')).toBe(false);
    }
    expect((await post(app!, '[1]')).status).toBe(400);
  });

  it('answers 404, 409 pack-changed, 202, 200 and 409 regenerate-not-needed, all no-store', async () => {
    await open();
    const unknown = await post(app!, { intentKey: 'nope', lang: 'ko', packHash: 'a'.repeat(64) });
    expect(unknown.status).toBe(404);
    const changed = await post(app!, { spaceKey: SPACE_KEY, lang: 'ko', packHash: 'a'.repeat(64) });
    expect(changed.status).toBe(409);
    expect(changed.body.error?.details?.reason).toBe('pack-changed');
    const ready = await get(app!, `/api/v1/briefings?spaceKey=${SPACE}&lang=ko`);
    const { packHash } = ready.body.data!;
    const started = await post(app!, { spaceKey: SPACE_KEY, lang: 'ko', packHash });
    expect(started.status).toBe(202);
    expect(started.body.data?.state).toBe('generating');
    await settle();
    const cached = await post(app!, { spaceKey: SPACE_KEY, lang: 'ko', packHash });
    expect(cached.status).toBe(200);
    expect(cached.body.data?.state).toBe('done');
    const needless = await post(app!, {
      spaceKey: SPACE_KEY,
      lang: 'ko',
      packHash,
      regenerate: true,
    });
    expect(needless.status).toBe(409);
    expect(needless.body.error?.details?.reason).toBe('regenerate-not-needed');
    for (const answer of [unknown, changed, started, cached, needless]) {
      expect(answer.headers['cache-control']).toBe('no-store');
    }
  });

  it('answers 200 off while briefings are off, starting nothing', async () => {
    const setup = await open({ enabled: false });
    const answer = await post(app!, { spaceKey: SPACE_KEY, lang: 'en', packHash: 'a'.repeat(64) });
    expect(answer.status).toBe(200);
    expect(answer.body.data?.state).toBe('off');
    expect(setup.port.calls).toHaveLength(0);
  });
});
