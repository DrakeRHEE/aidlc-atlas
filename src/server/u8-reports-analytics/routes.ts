// U8 API routes (C8 with the U8 additions): GET /reports/summary and GET /analytics/:kind, GET
// only (NFR2.44; other methods get Fastify's 404). Security (security-design.md NFR2.41): JSON
// schemas bound the query values (from / to YYYY-MM-DD, timeZone at most 64 IANA name
// characters); query names other than from, to and timeZone are refused; real dates, the
// 2000-2100 range, from <= to, both-or-neither and the server's time zone are checked in
// calc/period.ts. A 400 answer carries details.fields [{ field }] only, and the log line the
// field name only - no value a person sent comes back or reaches the log (NFR6.70). A kind
// that is not one of the four (tool-links included, BR69.1) is 404. U12 adds GET /metrics/hero
// (C19): the first U8 route answered with cache-control no-store. U13 adds GET /reports/trend
// (C22) and GET /reports/activity (C23) beside it, both no-store, through the same run().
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
import { HeroRetryError, type ValueMetrics } from './value-metrics/index.ts';

export interface U8RouteOptions {
  readonly reports: ReportsAnalytics;
  /** U12: the hero numbers (GET /metrics/hero is registered only when given). */
  readonly hero?: ValueMetrics;
  readonly logger?: ReportLogger;
}

/** U12 (BR88.7, NFR2.21): the one query name of /metrics/hero. */
const HERO_QUERY_NAMES: ReadonlySet<string> = new Set(['timeZone']);

const heroQuery = {
  type: 'object',
  additionalProperties: false,
  properties: {
    timeZone: { type: 'string', maxLength: MAX_TIME_ZONE_LENGTH, pattern: TIME_ZONE_PATTERN },
  },
} as const;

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
function invalidField(
  req: FastifyRequest,
  names: ReadonlySet<string> = QUERY_NAMES,
): string | null {
  const raw = req.url.includes('?') ? req.url.slice(req.url.indexOf('?') + 1) : '';
  for (const name of new URLSearchParams(raw).keys()) {
    if (!names.has(name)) return 'query';
  }
  const error = req.validationError as
    { validation?: Array<{ instancePath?: string }> } | undefined;
  if (!error) return null;
  const path = error.validation?.[0]?.instancePath ?? '';
  const name = path.replace(/^\//, '');
  return names.has(name) ? name : 'query';
}

export const u8Routes: FastifyPluginAsync<U8RouteOptions> = async (app, options) => {
  const { reports, logger } = options;

  /**
   * NFR6.69, NFR6.70: one log line per outcome, keys and counts only. U13: the kinds trend and
   * activity, and the allowed query names of the route (`names`, default from / to / timeZone).
   */
  async function run<T>(
    kind: AnalyticsKind | 'summary' | 'trend' | 'activity',
    req: FastifyRequest,
    work: () => Promise<{ value: T; intents: number; cached: boolean }>,
    names: ReadonlySet<string> = QUERY_NAMES,
  ): Promise<T> {
    const field = invalidField(req, names);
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

  const hero = options.hero;
  if (hero) {
    registerHero(app, hero, logger);
    registerCharts(app, hero, run);
  }
};

/** U13 (C23): the query names of /reports/activity. */
const ACTIVITY_QUERY_NAMES: ReadonlySet<string> = new Set([...QUERY_NAMES, 'humanOnly']);

const activityQuery = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ...periodQuery.properties,
    humanOnly: { type: 'string', enum: ['true', 'false'] },
  },
} as const;

type RunRoute = <T>(
  kind: 'trend' | 'activity',
  req: FastifyRequest,
  work: () => Promise<{ value: T; intents: number; cached: boolean }>,
  names?: ReadonlySet<string>,
) => Promise<T>;

/**
 * U13 GET /reports/trend (C22) and GET /reports/activity (C23) (security-design.md 1-2,
 * observability-design.md): the /reports/summary period query (activity adds humanOnly
 * 'true' | 'false'), no-store, the same run() log lines with kind trend / activity, a 400 with
 * the field name only and 409 report-retry-exhausted.
 */
function registerCharts(
  app: Parameters<FastifyPluginAsync>[0],
  metrics: ValueMetrics,
  run: RunRoute,
): void {
  app.get<{ Querystring: PeriodQueryString }>(
    '/reports/trend',
    { schema: { querystring: periodQuery }, attachValidation: true },
    async (req, reply) => {
      reply.header('cache-control', 'no-store');
      return run('trend', req, async () => {
        const answer = await metrics.trend(req.query);
        return {
          value: { data: answer.data, meta: metaOf(answer.snapshot, metrics.timeZone) },
          intents: answer.intents,
          cached: answer.cached,
        };
      });
    },
  );

  app.get<{ Querystring: PeriodQueryString & { humanOnly?: 'true' | 'false' } }>(
    '/reports/activity',
    { schema: { querystring: activityQuery }, attachValidation: true },
    async (req, reply) => {
      reply.header('cache-control', 'no-store');
      return run(
        'activity',
        req,
        async () => {
          const { humanOnly, ...period } = req.query;
          const answer = await metrics.activity(period, humanOnly === 'true');
          return {
            value: { data: answer.data, meta: metaOf(answer.snapshot, metrics.timeZone) },
            intents: answer.intents,
            cached: answer.cached,
          };
        },
        ACTIVITY_QUERY_NAMES,
      );
    },
  );
}

/**
 * U12 GET /metrics/hero (C19; BR88.7; security-design.md 1-2; observability-design.md): the
 * timeZone query only and equal to the server's, no-store, meta.timeZone. Log lines carry
 * field names, counts and times only.
 */
function registerHero(
  app: Parameters<FastifyPluginAsync>[0],
  hero: ValueMetrics,
  logger: ReportLogger | undefined,
): void {
  app.get<{ Querystring: { timeZone?: string } }>(
    '/metrics/hero',
    { schema: { querystring: heroQuery }, attachValidation: true },
    async (req, reply) => {
      reply.header('cache-control', 'no-store');
      const started = performance.now();
      try {
        const field =
          invalidField(req, HERO_QUERY_NAMES) ??
          (req.query.timeZone !== undefined && req.query.timeZone !== hero.timeZone
            ? 'timeZone'
            : null);
        if (field !== null) throw new ReportInputError(field);
        const answer = await hero.hero();
        hero.logAnswer(answer, Math.round(performance.now() - started));
        return { data: answer.data, meta: metaOf(answer.snapshot, hero.timeZone) };
      } catch (err) {
        if (err instanceof ReportInputError) {
          logger?.warn({ event: 'hero-invalid-input', field: err.field }, 'hero-invalid-input');
        } else if (err instanceof HeroRetryError) {
          logger?.info({ event: 'hero-retry-exhausted' }, 'hero-retry-exhausted');
        }
        throw err;
      }
    },
  );
}
