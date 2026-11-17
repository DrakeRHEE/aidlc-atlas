// U32 API route (C48 GET /anomalies; BR327.1; security-design.md SC-3, SC-6). The shared HTTP
// boundary gives the Host and Origin allow lists, the security headers and the C1 error shape.
// What this route does itself:
//   - `cache-control: no-store` on EVERY answer, success or error (SC-6);
//   - a closed query (the U23 closedQuery way): only spaceKey and intentKey; any other name, both
//     names, an empty value or a value over MAX_KEY_LENGTH is 400 with a fixed field name, so
//     nothing the caller sent travels back or reaches a log (SC-3). An unknown key is 404 from
//     the service, before any door is read.
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import { MAX_KEY_LENGTH, type Meta } from '../../../shared/contracts/index.ts';
import { HttpError } from '../../http/errors.ts';
import { metaOf as snapshotMeta, type Snapshot } from '../../snapshot/index.ts';
import type { AnomalyScopeQuery, AnomalyService } from './service.ts';

export interface AnomalyRouteOptions {
  readonly anomalies: AnomalyService;
}

type QueryField = 'query' | 'spaceKey' | 'intentKey';
const invalid = (field: QueryField): HttpError =>
  new HttpError(400, 'INVALID_INPUT', { fields: [{ field, reason: 'invalid' }] });

const QUERY_NAMES: ReadonlySet<string> = new Set(['spaceKey', 'intentKey']);

/** The query of a request with only the allowed names, else 400 (naming no value). */
function closedQuery(req: FastifyRequest): URLSearchParams {
  const raw = req.url.includes('?') ? req.url.slice(req.url.indexOf('?') + 1) : '';
  const query = new URLSearchParams(raw);
  for (const name of query.keys()) if (!QUERY_NAMES.has(name)) throw invalid('query');
  // A name given twice is not one scope either.
  for (const name of QUERY_NAMES) if (query.getAll(name).length > 1) throw invalid('query');
  return query;
}

/** BR327.1: none = organization, one = that scope, both = 400. */
export function scopeOf(req: FastifyRequest): AnomalyScopeQuery {
  const query = closedQuery(req);
  const hasSpace = query.has('spaceKey');
  const hasIntent = query.has('intentKey');
  if (hasSpace && hasIntent) throw invalid('query');
  if (!hasSpace && !hasIntent) return { kind: 'org' };
  const field: 'spaceKey' | 'intentKey' = hasSpace ? 'spaceKey' : 'intentKey';
  const key = query.get(field) ?? '';
  if (key === '' || key.length > MAX_KEY_LENGTH) throw invalid(field);
  return hasSpace ? { kind: 'space', key } : { kind: 'intent', key };
}

/** U31 (BR317.1): the shared meta of the snapshot module. */
function metaOf(snapshot: Snapshot): Meta {
  return snapshotMeta(snapshot);
}

/** SC-6: every answer says no-store. */
const noStore = (reply: FastifyReply): void => {
  reply.header('cache-control', 'no-store');
};

export const anomalyRoutes: FastifyPluginAsync<AnomalyRouteOptions> = async (app, options) => {
  const { anomalies } = options;
  app.get('/anomalies', async (req, reply) => {
    noStore(reply);
    const answer = await anomalies.anomalies(scopeOf(req));
    return { data: answer.data, meta: metaOf(answer.snapshot) };
  });
  // U43 (C49, BR439.1; security-design.md SD-1): the team status of every space. It takes no
  // query at all - any name is 400 with the fixed field `query` - and answers in the same
  // { data, meta } envelope with no-store; 409 / 500 go through the shared error handler.
  app.get('/anomalies/spaces', async (req, reply) => {
    noStore(reply);
    const raw = req.url.includes('?') ? req.url.slice(req.url.indexOf('?') + 1) : '';
    if ([...new URLSearchParams(raw).keys()].length > 0) throw invalid('query');
    const answer = await anomalies.spaceStatuses();
    return { data: answer.data, meta: metaOf(answer.snapshot) };
  });
};
