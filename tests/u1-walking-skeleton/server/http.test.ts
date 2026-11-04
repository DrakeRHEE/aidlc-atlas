// HTTP boundary (NFR2.2, NFR2.3, NFR2.5, NFR6.4, NFR6.7; reliability-design.md handlers).
import type { FastifyPluginAsync } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, CONTENT_SECURITY_POLICY } from '../../../src/server/http/app.ts';
import { memoryLogger } from './helpers/log.ts';
import { makeTmpDir, removeDir, writeFiles } from './helpers/workspace.ts';

const PORT = 4780;
const HOST = { host: `127.0.0.1:${PORT}` };

let handlerCalls = 0;
const testRoutes: FastifyPluginAsync = async (app) => {
  app.get('/ping', async () => {
    handlerCalls += 1;
    return { data: 'pong' };
  });
  app.post('/echo', async () => ({ data: 'posted' }));
  app.get('/boom', async () => {
    throw new TypeError('kaboom detail');
  });
};

async function appWith(level = 'info', extra: { devMode?: boolean; webRoot?: string } = {}) {
  const log = memoryLogger(level);
  const app = await createApp({
    port: PORT,
    logger: log.logger,
    routes: [{ plugin: testRoutes, options: {} }],
    ...extra,
  });
  return { app, log };
}

let tmp: string;
beforeEach(() => {
  handlerCalls = 0;
  tmp = makeTmpDir();
});
afterEach(() => {
  removeDir(tmp);
});

describe('HTTP boundary', () => {
  it('rejects a foreign Host header with 403 FORBIDDEN_ORIGIN before any handler (NFR2.2)', async () => {
    const { app } = await appWith();
    const res = await app.inject({ url: '/api/v1/ping', headers: { host: 'evil.example' } });
    expect(res.statusCode).toBe(403);
    expect(res.json()).toMatchObject({ error: { code: 'FORBIDDEN_ORIGIN' } });
    expect(handlerCalls).toBe(0);
    for (const host of [`127.0.0.1:${PORT}`, `localhost:${PORT}`]) {
      expect((await app.inject({ url: '/api/v1/ping', headers: { host } })).statusCode).toBe(200);
    }
    expect(
      (await app.inject({ url: '/api/v1/ping', headers: { host: '127.0.0.1:5173' } })).statusCode,
    ).toBe(403);
    const dev = await appWith('info', { devMode: true });
    expect(
      (await dev.app.inject({ url: '/api/v1/ping', headers: { host: '127.0.0.1:5173' } }))
        .statusCode,
    ).toBe(200);
  });

  it('rejects state-changing requests from another origin or with no Origin (NFR2.3)', async () => {
    const { app } = await appWith();
    const post = (headers: Record<string, string>) =>
      app.inject({ method: 'POST', url: '/api/v1/echo', headers: { ...HOST, ...headers } });
    expect((await post({ origin: 'http://evil.example' })).statusCode).toBe(403);
    expect((await post({})).statusCode).toBe(403);
    expect((await post({ origin: `http://127.0.0.1:${PORT}` })).statusCode).toBe(200);
    expect((await post({ origin: `http://localhost:${PORT}` })).json()).toEqual({ data: 'posted' });
  });

  it('adds the three security headers to every response (NFR2.5)', async () => {
    const { app } = await appWith();
    for (const res of [
      await app.inject({ url: '/api/v1/ping', headers: HOST }),
      await app.inject({ url: '/api/v1/missing', headers: HOST }),
      await app.inject({ url: '/api/v1/ping', headers: { host: 'evil.example' } }),
    ]) {
      expect(res.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['referrer-policy']).toBe('no-referrer');
    }
    expect(CONTENT_SECURITY_POLICY).toContain("default-src 'self'");
    expect(CONTENT_SECURITY_POLICY).toContain("script-src 'self'");
  });

  it('answers unknown API paths with a C1 404 and serves index.html only for UI routes', async () => {
    writeFiles(tmp, {
      'index.html': '<!doctype html><title>Atlas</title>',
      'assets/app-1a2b3c.js': 'console.log(1)',
    });
    const { app } = await appWith('info', { webRoot: tmp });
    const missing = await app.inject({ url: '/api/v1/nothing-here', headers: HOST });
    expect(missing.statusCode).toBe(404);
    expect(missing.json()).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: expect.any(String),
        details: { requestId: expect.any(String) },
      },
    });
    const root = await app.inject({ url: '/', headers: HOST });
    expect(root.body).toContain('<title>Atlas</title>');
    expect(root.headers['cache-control']).toBe('no-cache');
    const uiRoute = await app.inject({ url: '/explore/some/where?orgKey=x', headers: HOST });
    expect(uiRoute.statusCode).toBe(200);
    expect(uiRoute.headers['cache-control']).toBe('no-cache');
    const asset = await app.inject({ url: '/assets/app-1a2b3c.js', headers: HOST });
    expect(asset.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    expect((await app.inject({ url: '/assets/gone.js', headers: HOST })).statusCode).toBe(404);
    expect((await app.inject({ url: '/favicon.ico', headers: HOST })).statusCode).toBe(404);
  });

  it('turns a handler error into 500 INTERNAL with one error log line and no stack (NFR6.7)', async () => {
    const { app, log } = await appWith();
    const res = await app.inject({ url: '/api/v1/boom', headers: HOST });
    expect(res.statusCode).toBe(500);
    const body = res.json() as { error: { code: string; details: { requestId: string } } };
    expect(body.error.code).toBe('INTERNAL');
    expect(res.body).not.toContain('kaboom');
    expect(res.body).not.toContain('at ');
    const errors = log.lines().filter((l) => l.level === 50);
    expect(errors).toHaveLength(1);
    // U3 (NFR2.17): the line names the route template, and an unknown error only by its name.
    expect(errors[0]).toMatchObject({
      msg: 'request failed',
      route: '/api/v1/boom',
      reqId: body.error.details.requestId,
      err: { name: 'TypeError' },
    });
    expect(errors[0]?.err).toEqual({ name: 'TypeError' });
  });

  it('logs one line per request only at debug level (NFR6.4)', async () => {
    const info = await appWith('info');
    await info.app.inject({ url: '/api/v1/ping?secret=1', headers: HOST });
    expect(info.log.messages()).not.toContain('request');

    const debug = await appWith('debug');
    await debug.app.inject({ url: '/api/v1/ping?secret=1', headers: HOST });
    const requestLines = debug.log.lines().filter((l) => l.msg === 'request');
    expect(requestLines).toHaveLength(1);
    expect(requestLines[0]).toMatchObject({
      method: 'GET',
      route: '/api/v1/ping',
      statusCode: 200,
    });
    expect(debug.log.text()).not.toContain('secret=1');
  });
});
