// U33 API routes (C50 GET /briefings, C52 POST /briefings; rules.md BR338.1-BR338.3;
// security-design.md SC-1). The shared HTTP boundary gives the Host and Origin allow lists (a POST
// without this app's Origin is 403 before any route), the security headers and the C1 error shape.
// What these routes do themselves:
//   - `cache-control: no-store` on every answer through the plugin's onSend hook, so the 400, 413
//     and 415 answers that end before a handler carry it too;
//   - GET: a closed query (spaceKey or intentKey, and lang); any other name, a name given twice,
//     both keys or none, an empty value, a value over MAX_KEY_LENGTH or a lang other than ko / en
//     is 400 with a fixed field name, so nothing the caller sent travels back or reaches a log;
//   - POST: a body of at most 1 KiB, application/json only (415), and a closed body checked here
//     rather than with a Fastify schema - Fastify's default validator removes unknown properties
//     and coerces wrong types instead of refusing them (the U23 reason) - then exactly one of
//     spaceKey and intentKey (400 `scope`);
//   - the service's answer status: 202 for a started or joined job, 200 otherwise.
// U44 (rules.md BR441.1; security-design.md SD-1): `scope=org` (query) and `scope: 'org'` (body)
// ask for the whole organization; another value, or with a key, is 400 `scope`; given twice is
// 400 `query`. No key and no scope stays 400 `scope` (a missing key never becomes the org scope).
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { MAX_KEY_LENGTH, type BriefingLang } from '../../../shared/contracts/index.ts';
import { HttpError } from '../../http/errors.ts';
import { metaOf } from '../../snapshot/index.ts';
import { LANGS, type BriefingScopeQuery, type BriefingService } from './service.ts';

export interface BriefingRouteOptions {
  readonly briefings: BriefingService;
}

/** SC-1: the POST body limit. */
export const BRIEFING_BODY_LIMIT = 1_024;

type Field =
  'query' | 'spaceKey' | 'intentKey' | 'lang' | 'scope' | 'body' | 'packHash' | 'regenerate';
const invalid = (field: Field): HttpError =>
  new HttpError(400, 'INVALID_INPUT', { fields: [{ field, reason: 'invalid' }] });

const QUERY_NAMES: ReadonlySet<string> = new Set(['spaceKey', 'intentKey', 'scope', 'lang']);
const BODY_NAMES: ReadonlySet<string> = new Set([
  'spaceKey',
  'intentKey',
  'scope',
  'lang',
  'packHash',
  'regenerate',
]);
const PACK_HASH = /^[0-9a-f]{64}$/;

const isKey = (value: unknown): value is string =>
  typeof value === 'string' && value !== '' && value.length <= MAX_KEY_LENGTH;

/**
 * `scope: 'org'` alone, or one of the two scope keys; else 400 `scope` (both, none, another scope
 * value, a scope with a key) or the key's own field.
 */
function scopeFrom(space: unknown, intent: unknown, org: unknown): BriefingScopeQuery {
  if (org !== undefined) {
    if (org !== 'org' || space !== undefined || intent !== undefined) throw invalid('scope');
    return { kind: 'org' };
  }
  const hasSpace = space !== undefined;
  const hasIntent = intent !== undefined;
  if (hasSpace === hasIntent) throw invalid('scope');
  if (hasSpace) {
    if (!isKey(space)) throw invalid('spaceKey');
    return { kind: 'space', key: space };
  }
  if (!isKey(intent)) throw invalid('intentKey');
  return { kind: 'intent', key: intent };
}

function langOf(value: unknown): BriefingLang {
  if (typeof value !== 'string' || !LANGS.has(value)) throw invalid('lang');
  return value as BriefingLang;
}

/** C50 query: the scope and the language. */
export function stateQueryOf(req: FastifyRequest): {
  scope: BriefingScopeQuery;
  lang: BriefingLang;
} {
  const raw = req.url.includes('?') ? req.url.slice(req.url.indexOf('?') + 1) : '';
  const query = new URLSearchParams(raw);
  for (const name of query.keys()) if (!QUERY_NAMES.has(name)) throw invalid('query');
  for (const name of QUERY_NAMES) if (query.getAll(name).length > 1) throw invalid('query');
  const scope = scopeFrom(
    query.get('spaceKey') ?? undefined,
    query.get('intentKey') ?? undefined,
    query.get('scope') ?? undefined,
  );
  return { scope, lang: langOf(query.get('lang') ?? undefined) };
}

/** C52 body: closed, typed, one scope key. */
export function requestOf(raw: unknown) {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw invalid('body');
  const body = raw as Record<string, unknown>;
  if (Object.keys(body).some((name) => !BODY_NAMES.has(name))) throw invalid('body');
  const lang = langOf(body.lang);
  if (typeof body.packHash !== 'string' || !PACK_HASH.test(body.packHash)) {
    throw invalid('packHash');
  }
  if (body.regenerate !== undefined && typeof body.regenerate !== 'boolean') {
    throw invalid('regenerate');
  }
  return {
    scope: scopeFrom(body.spaceKey, body.intentKey, body.scope),
    lang,
    packHash: body.packHash,
    regenerate: body.regenerate === true,
  };
}

/** SC-1: a body other than application/json is refused with 415 before anything else. */
async function jsonOnly(req: FastifyRequest): Promise<void> {
  const type = (req.headers['content-type'] ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (type !== 'application/json') throw new HttpError(415, 'INVALID_INPUT');
}

export const briefingRoutes: FastifyPluginAsync<BriefingRouteOptions> = async (app, options) => {
  const { briefings } = options;
  app.addHook('onSend', async (_req, reply, payload) => {
    reply.header('cache-control', 'no-store');
    return payload;
  });

  app.get('/briefings', async (req) => {
    const { scope, lang } = stateQueryOf(req);
    const answer = await briefings.state(scope, lang);
    return { data: answer.data, meta: metaOf(answer.snapshot) };
  });

  // U36 (C51; rules.md BR364.1; security-design.md NFR2.367): the preview takes the same closed
  // query as GET /briefings; sample mode is 400 `mode` (the service decides); no-store as above.
  app.get('/briefings/preview', async (req) => {
    const { scope, lang } = stateQueryOf(req);
    const answer = await briefings.preview(scope, lang);
    return { data: answer.data, meta: metaOf(answer.snapshot) };
  });

  app.post(
    '/briefings',
    { bodyLimit: BRIEFING_BODY_LIMIT, preValidation: jsonOnly },
    async (req, reply) => {
      const request = requestOf(req.body);
      const answer = await briefings.generate(request);
      reply.code(answer.status);
      return { data: answer.data, meta: metaOf(answer.snapshot) };
    },
  );
};
