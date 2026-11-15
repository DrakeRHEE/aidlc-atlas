// U33 route harness: a real Fastify app (the shared HTTP boundary with its Host and Origin checks)
// with the real briefing route over a test setup, and small GET / POST helpers. Made-up values.
import type { FastifyInstance } from 'fastify';
import { createApp } from '../../../src/server/http/app.ts';
import { briefingRoutes } from '../../../src/server/u11-briefing/briefing/routes.ts';
import { HOST, ORIGIN, type BriefingSetup } from './briefing-doors.ts';

export async function briefingApp(setup: BriefingSetup): Promise<FastifyInstance> {
  return createApp({
    port: 4790,
    logger: setup.log.logger,
    routes: [{ plugin: briefingRoutes, options: { briefings: setup.service } }],
  });
}

export interface Answer {
  readonly status: number;
  readonly body: {
    data?: Record<string, unknown> & { state?: string; packHash?: string };
    meta?: Record<string, unknown>;
    error?: { code?: string; details?: Record<string, unknown> };
  };
  readonly text: string;
  readonly headers: Record<string, unknown>;
}

const parse = (res: { statusCode: number; body: string; headers: unknown }): Answer => {
  let body: Answer['body'] = {};
  try {
    body = res.body ? (JSON.parse(res.body) as Answer['body']) : {};
  } catch {
    body = {};
  }
  return {
    status: res.statusCode,
    body,
    text: res.body,
    headers: res.headers as Record<string, unknown>,
  };
};

export async function get(app: FastifyInstance, url: string): Promise<Answer> {
  return parse(await app.inject({ method: 'GET', url, headers: { host: HOST } }));
}

export async function post(
  app: FastifyInstance,
  payload: unknown,
  headers: Record<string, string> = { origin: ORIGIN, 'content-type': 'application/json' },
): Promise<Answer> {
  return parse(
    await app.inject({
      method: 'POST',
      url: '/api/v1/briefings',
      headers: { host: HOST, ...headers },
      payload: typeof payload === 'string' ? payload : JSON.stringify(payload),
    }),
  );
}
