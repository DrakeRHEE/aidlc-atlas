import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U44 org routes (BR441.1, BR441.2; SD-1; NFR2.446) over a real Fastify app: GET and the preview
// take `scope=org`, POST takes `scope: 'org'`; the answers' scope is { kind: 'org', label:
// 'organization' } with no key; another scope value, a scope with a key or an empty one is 400
// `scope`, a scope given twice 400 `query`; no key and no scope stays 400 `scope`; another Origin
// is 403 before the route; every answer is no-store and never repeats what was sent. Made up.
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { briefingApp, get, post } from '../../u33-briefing-thread/fixtures/briefing-app.ts';
import { SPACE_KEY, settle } from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { orgControlled, orgSetup } from '../fixtures/org-setup.ts';

let app: FastifyInstance | null = null;
afterEach(async () => {
  await app?.close();
  app = null;
});

const SPACE = encodeURIComponent(SPACE_KEY);
const fieldOf = (answer: { body: { error?: { details?: Record<string, unknown> } } }) =>
  (answer.body.error?.details?.fields as { field: string }[] | undefined)?.[0]?.field;

describe('U44 GET /briefings?scope=org (SD-1)', () => {
  it('answers the org state with no key in its scope, no-store', async () => {
    app = await briefingApp(orgSetup());
    const ok = await get(app, '/api/v1/briefings?scope=org&lang=ko');
    expect([ok.status, ok.body.data?.state]).toEqual([200, 'ready']);
    expect(ok.body.data?.scope).toEqual({ kind: 'org', label: 'organization' });
    expect(ok.headers['cache-control']).toBe('no-store');
  });

  it('answers 400 for another scope value, a scope with a key, twice, empty and none', async () => {
    app = await briefingApp(orgSetup());
    const bad = [
      ['/api/v1/briefings?scope=team&lang=ko', 'scope'],
      [`/api/v1/briefings?scope=org&spaceKey=${SPACE}&lang=ko`, 'scope'],
      ['/api/v1/briefings?scope=org&intentKey=x&lang=ko', 'scope'],
      ['/api/v1/briefings?scope=org&scope=org&lang=ko', 'query'],
      ['/api/v1/briefings?scope=&lang=ko', 'scope'],
      ['/api/v1/briefings?lang=ko', 'scope'],
      ['/api/v1/briefings/preview?scope=all&lang=ko', 'scope'],
    ] as const;
    for (const [url, field] of bad) {
      const answer = await get(app, url);
      expect([url, answer.status, fieldOf(answer)]).toEqual([url, 400, field]);
      expect(answer.headers['cache-control']).toBe('no-store');
      expect(answer.text.includes('team') || answer.text.includes('demo-u33')).toBe(false);
    }
  });

  it('answers the org preview with an org pack (simulation)', async () => {
    const s = await orgControlled();
    app = await briefingApp({ ...s });
    const answer = await get(app, '/api/v1/briefings/preview?scope=org&lang=ko');
    expect(answer.status).toBe(200);
    const pack = answer.body.data?.pack as { scope: unknown; facts: unknown[] };
    expect(pack.scope).toEqual({ kind: 'org', label: 'organization' });
    expect(pack.facts.length).toBeGreaterThan(0);
  });
});

describe('U44 POST /briefings { scope: "org" } (SD-1)', () => {
  it('starts an org job with 202, answers done from the cache, and keeps no key in its scope', async () => {
    const setup = orgSetup();
    app = await briefingApp(setup);
    const { packHash } = (await get(app, '/api/v1/briefings?scope=org&lang=en')).body.data!;
    const started = await post(app, { scope: 'org', lang: 'en', packHash });
    expect([started.status, started.body.data?.state]).toEqual([202, 'generating']);
    expect(started.body.data?.scope).toEqual({ kind: 'org', label: 'organization' });
    await settle();
    const cached = await post(app, { scope: 'org', lang: 'en', packHash });
    expect([cached.status, cached.body.data?.state]).toEqual([200, 'done']);
    expect(setup.port.calls).toHaveLength(1);
    expect(setup.port.calls[0]!.pack.scope.kind).toBe('org');
  });

  it('answers 400 for another scope value or a scope with a key, 403 for another Origin', async () => {
    const setup = orgSetup();
    app = await briefingApp(setup);
    const hash = 'a'.repeat(64);
    const bad = [
      [{ scope: 'all', lang: 'ko', packHash: hash }, 'scope'],
      [{ scope: 'org', spaceKey: SPACE_KEY, lang: 'ko', packHash: hash }, 'scope'],
      [{ scope: true, lang: 'ko', packHash: hash }, 'scope'],
    ] as const;
    for (const [body, field] of bad) {
      const answer = await post(app, body);
      expect([answer.status, fieldOf(answer)]).toEqual([400, field]);
      expect(answer.headers['cache-control']).toBe('no-store');
    }
    const evil = { origin: 'http://evil.example', 'content-type': 'application/json' };
    const other = await post(app, { scope: 'org', lang: 'ko', packHash: hash }, evil);
    expect([other.status, other.body.error?.code]).toEqual([403, 'FORBIDDEN_ORIGIN']);
    expect(setup.service.packBuilds).toBe(0);
  });

  it('answers 409 pack-changed for an old org hash, never 404', async () => {
    app = await briefingApp(orgSetup());
    const answer = await post(app, { scope: 'org', lang: 'ko', packHash: 'c'.repeat(64) });
    expect([answer.status, answer.body.error?.details?.reason]).toEqual([409, 'pack-changed']);
  });
});
