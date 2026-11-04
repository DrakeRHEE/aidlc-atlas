// U8 API routes (C8 with the U8 additions): GET /reports/summary and GET /analytics/:kind, GET
// only (NFR2.44; other methods get Fastify's 404). Security (security-design.md NFR2.41): JSON
// schemas bound the query values (from / to YYYY-MM-DD, timeZone at most 64 IANA name
// characters); query names other than from, to and timeZone are refused; real dates, the
// 2000-2100 range, from <= to, both-or-neither and the server's time zone are checked in
// calc/period.ts. A 400 answer carries details.fields [{ field }] only, and the log line the
// field name only - no value a person sent comes back or reaches the log (NFR6.70). A kind
// that is not one of the four (tool-links included, BR69.1) is 404.
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import {
  ANALYTICS_KINDS,
  DATE_PATTERN,
  MAX_TIME_ZONE_LENGTH,
  TIME_ZONE_PATTERN,
  type AnalyticsKind,
  type DefaultPeriod,
  type ReportMeta,
} from '../../shared/contracts/index.ts';
import { HttpError } from '../http/errors.ts';
import type { Snapshot } from '../snapshot/index.ts';
import {
  ReportInputError,
  ReportRetryError,
  type ReportLogger,
  type ReportsAnalytics,
} from './index.ts';

export interface U8RouteOptions {
  readonly reports: ReportsAnalytics;
  readonly logger?: ReportLogger;
}

/** NFR6.69: a computation slower than this logs report-slow at info. */
export const SLOW_REPORT_MS = 500;
/** The longest kind path segment looked at (anything longer is simply not a kind). */
const MAX_KIND_LENGTH = 64;
const QUERY_NAMES = new Set(['from', 'to', 'timeZone']);

const periodQuery = {
  type: 'object',
  additionalProperties: false,
  properties: {
    from: { type: 'string', pattern: DATE_PATTERN },
    to: { type: 'string', pattern: DATE_PATTERN },
    timeZone: { type: 'string', maxLength: MAX_TIME_ZONE_LENGTH, pattern: TIME_ZONE_PATTERN },
  },
} as const;

const kindParams = {
  type: 'object',
  properties: { kind: { type: 'string', maxLength: MAX_KIND_LENGTH } },
} as const;

interface PeriodQueryString {
  from?: string;
  to?: string;
  timeZone?: string;
}

function metaOf(snapshot: Snapshot, timeZone: string, defaultPeriod?: DefaultPeriod): ReportMeta {
  return {
    dataMode: snapshot.dataMode,
    snapshotId: snapshot.snapshotId,
    readAt: snapshot.readAt,
    partial: snapshot.failedSources.length > 0,
    failedSources: snapshot.failedSources,
    timeZone,
    ...(defaultPeriod ? { defaultPeriod } : {}),
  };
}

/** The name of the first query field the schema refused ('query' when none can be named). */
function invalidField(req: FastifyRequest): string | null {
  const raw = req.url.includes('?') ? req.url.slice(req.url.indexOf('?') + 1) : '';
  for (const name of new URLSearchParams(raw).keys()) {
    if (!QUERY_NAMES.has(name)) return 'query';
  }
  const error = req.validationError as
    { validation?: Array<{ instancePath?: string }> } | undefined;
  if (!error) return null;
  const path = error.validation?.[0]?.instancePath ?? '';
  const name = path.replace(/^\//, '');
  return QUERY_NAMES.has(name) ? name : 'query';
}

export const u8Routes: FastifyPluginAsync<U8RouteOptions> = async (app, options) => {
  const { reports, logger } = options;

  /** NFR6.69, NFR6.70: one log line per outcome, keys and counts only. */
  async function run<T>(
    kind: AnalyticsKind | 'summary',
    req: FastifyRequest,
    work: () => Promise<{ value: T; intents: number; cached: boolean }>,
  ): Promise<T> {
    const field = invalidField(req);
    try {
      if (field !== null) throw new ReportInputError(field);
      const started = performance.now();
      const { value, intents, cached } = await work();
      const ms = Math.round(performance.now() - started);
      const line = { kind, ms, intents, cached };
      logger?.debug({ event: 'report-built', ...line }, 'report-built');
      if (ms > SLOW_REPORT_MS) logger?.info({ event: 'report-slow', ...line }, 'report-slow');
      return value;
    } catch (err) {
      if (err instanceof ReportInputError) {
        logger?.warn({ event: 'report-invalid-input', field: err.field }, 'report-invalid-input');
      } else if (err instanceof ReportRetryError) {
        logger?.info({ event: 'report-retry-exhausted', kind }, 'report-retry-exhausted');
      }
      throw err;
    }
  }

  app.get<{ Querystring: PeriodQueryString }>(
    '/reports/summary',
    { schema: { querystring: periodQuery }, attachValidation: true },
    async (req) =>
      run('summary', req, async () => {
        const answer = await reports.summary(req.query);
        return {
          value: {
            data: answer.data,
            meta: metaOf(answer.snapshot, reports.timeZone, answer.defaultPeriod),
          },
          intents: answer.intents,
          cached: false,
        };
      }),
  );

  app.get<{ Params: { kind: string }; Querystring: PeriodQueryString }>(
    '/analytics/:kind',
    { schema: { params: kindParams, querystring: periodQuery }, attachValidation: true },
    async (req) => {
      const kind = req.params.kind as AnalyticsKind;
      if (typeof kind !== 'string' || !ANALYTICS_KINDS.includes(kind)) {
        throw new HttpError(404, 'NOT_FOUND');
      }
      return run(kind, req, async () => {
        const answer = await reports.analytics(kind, req.query);
        return {
          value: { data: answer.data, meta: metaOf(answer.snapshot, reports.timeZone) },
          intents: answer.intents,
          cached: answer.cached,
        };
      });
    },
  );
};
