// U23 API routes (C40 GET /value/insights, C41 GET and PUT /value/baseline; BR213.4, BR217.5;
// nfr-design/security-design.md "경계 방어"). The shared HTTP boundary gives the Host and
// Origin allow lists (a write without an allowed Origin is already 403 there), the security
// headers and the C1 error shape. What a route must do itself:
//   - `cache-control: no-store` on EVERY answer of both paths (NFR5.232): the shared onSend
//     hook does not add it;
//   - the write route carries the existing small-body limit and a closed schema, so an unknown
//     field, a wrong type or a large body is refused at the boundary (NFR2.231, NFR2.232);
//   - the value checks (positive numbers, the currency list) answer 400 with one reason per
//     field, and only the reason codes reach the log - never an input value (NFR2.236).
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import {
  MAX_KEY_LENGTH,
  MAX_SMALL_BODY_BYTES,
  type BaselineFieldReason,
  type Meta,
} from '../../shared/contracts/index.ts';
import { HttpError } from '../http/errors.ts';
import type { Snapshot } from '../snapshot/index.ts';
import { checkBaseline } from './baseline-store.ts';
import { InsightsRetryError, type InsightsLogger, type ValueInsights } from './index.ts';

export interface U10RouteOptions {
  readonly insights: ValueInsights;
  readonly logger?: InsightsLogger;
}

/**
 * A 400 of a shape violation (C41: code INVALID_INPUT, reason `invalid`). The field is always
 * one of the fixed names below - never a string taken from the request - so nothing the
 * caller sent travels back or reaches the log (NFR2.233, review R-05).
 */
type ShapeField = 'query' | 'intentKey' | 'body';
const invalid = (field: ShapeField): HttpError => {
  const reason: BaselineFieldReason = 'invalid';
  return new HttpError(400, 'INVALID_INPUT', { fields: [{ field, reason }] });
};

/**
 * The closed shapes of both paths are checked here rather than with a Fastify schema
 * (security-design.md "입력 검증" layer 1): Fastify's default validator REMOVES a property an
 * `additionalProperties: false` schema rejects and COERCES a wrong type, so a declarative
 * schema could not refuse either. These checks run on the raw query and the raw parsed body,
 * and the value checks (layer 2) stay in the pure function of baseline-store.ts.
 */
const INSIGHTS_QUERY_NAMES: ReadonlySet<string> = new Set(['intentKey']);
const BASELINE_BODY_NAMES: ReadonlySet<string> = new Set([
  'hourlyRate',
  'currency',
  'hoursPerTopFr',
]);

/** The query of a request with only the allowed names, else 400 (naming the name only). */
function closedQuery(req: FastifyRequest, allowed: ReadonlySet<string>): URLSearchParams {
  const raw = req.url.includes('?') ? req.url.slice(req.url.indexOf('?') + 1) : '';
  const query = new URLSearchParams(raw);
  for (const name of query.keys()) if (!allowed.has(name)) throw invalid('query');
  return query;
}

/** The C40 scope: the intent key of the query, or null for the whole organization. */
function scopeOf(req: FastifyRequest): string | null {
  const query = closedQuery(req, INSIGHTS_QUERY_NAMES);
  if (!query.has('intentKey')) return null;
  const key = query.get('intentKey') ?? '';
  if (key === '' || key.length > MAX_KEY_LENGTH) throw invalid('intentKey');
  return key;
}

/**
 * C41 PUT body: an object with the three fields and nothing else (NFR2.232). An unknown field
 * is reported as `body`, not by its name (review R-05).
 */
function closedBody(raw: unknown): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw invalid('body');
  const body = raw as Record<string, unknown>;
  if (Object.keys(body).some((name) => !BASELINE_BODY_NAMES.has(name))) throw invalid('body');
  return body;
}

function metaOf(snapshot: Snapshot): Meta {
  return {
    dataMode: snapshot.dataMode,
    snapshotId: snapshot.snapshotId,
    readAt: snapshot.readAt,
    partial: snapshot.failedSources.length > 0,
    failedSources: snapshot.failedSources,
  };
}

/** NFR5.232: every answer of both paths says no-store. */
const noStore = (reply: FastifyReply): void => {
  reply.header('cache-control', 'no-store');
};

export const u10Routes: FastifyPluginAsync<U10RouteOptions> = async (app, options) => {
  const { insights, logger } = options;

  app.get('/value/insights', async (req, reply) => {
    noStore(reply);
    try {
      const answer = await insights.insights(scopeOf(req));
      return { data: answer.data, meta: metaOf(answer.snapshot) };
    } catch (err) {
      if (err instanceof InsightsRetryError) {
        logger?.debug({ event: 'insights-retry-exhausted' }, 'insights-retry-exhausted');
      }
      throw err;
    }
  });

  const baselineAnswer = async () => {
    const data = await insights.baseline.get(insights.dataMode);
    return { data, meta: metaOf(insights.snapshot) };
  };

  app.get('/value/baseline', async (req, reply) => {
    noStore(reply);
    closedQuery(req, new Set());
    return baselineAnswer();
  });

  app.put('/value/baseline', { bodyLimit: MAX_SMALL_BODY_BYTES }, async (req, reply) => {
    noStore(reply);
    closedQuery(req, new Set());
    const checked = checkBaseline(closedBody(req.body));
    if (!checked.ok) {
      // NFR2.236: the reason codes, never the values that were sent.
      logger?.warn(
        { event: 'baseline-rejected', fields: checked.fields.map((f) => f.field) },
        'baseline-rejected',
      );
      throw new HttpError(400, 'INVALID_INPUT', { fields: checked.fields });
    }
    const data = await insights.baseline.save(insights.dataMode, checked.value);
    return { data, meta: metaOf(insights.snapshot) };
  });
};
