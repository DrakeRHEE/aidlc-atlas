// U5 API routes (C6 with the U5 additions): GET /cost/summary and GET /cost/intents, GET only
// (NFR5.7; other methods get Fastify's 404). Security (security-design.md NFR2.29): JSON
// schemas bound every query value (level enum, key 4096, dates YYYY-MM-DD, page 1-10000, keys
// 8000) and drop unknown names (additionalProperties false + Fastify's removeAdditional);
// real dates, from <= to and the key count are checked here; 400 answers carry
// details.fields [{ field, reason }] only and 404 answers the fixed C1 sentence, so no value
// a person sent comes back. The shared request log keeps the route template only (NFR2.31).
// U13 adds GET /cost/daily (C21): the /cost/summary query without page, a 400 (field to) for
// two dates more than 366 days apart, and the first U5 answer with cache-control no-store.
import type { FastifyPluginAsync } from 'fastify';
import {
  COST_LEVELS,
  DATE_PATTERN,
  MAX_COST_KEYS,
  MAX_COST_QUERY_LENGTH,
  MAX_KEY_LENGTH,
  MAX_PAGE,
  type CostLevel,
  type CostMeta,
  type CostMetaExtra,
  type CostDaily,
  type CostSummary,
  type IntentCostItem,
  type Page,
} from '../../shared/contracts/index.ts';
import { HttpError } from '../http/errors.ts';
import type { Snapshot } from '../snapshot/index.ts';
import type { CostLedger, DailyCents } from './index.ts';
import { formatUsd } from './ledger/money.ts';
import type { CostSummaryCents, IntentCostCents } from './ledger/summary.ts';

export interface U5RouteOptions {
  readonly ledger: CostLedger;
}

const summaryQuery = {
  type: 'object',
  additionalProperties: false,
  required: ['level'],
  properties: {
    level: { type: 'string', enum: COST_LEVELS },
    key: { type: 'string', maxLength: MAX_KEY_LENGTH },
    from: { type: 'string', pattern: DATE_PATTERN },
    to: { type: 'string', pattern: DATE_PATTERN },
    page: { type: 'integer', minimum: 1, maximum: MAX_PAGE, default: 1 },
  },
} as const;

/**
 * U13 (C21, security-design.md section 1): the /cost/summary query without page. Unknown
 * names are dropped (removeAdditional, as /cost/summary), unlike the U8 routes.
 */
const dailyQuery = {
  type: 'object',
  additionalProperties: false,
  required: ['level'],
  properties: {
    level: { type: 'string', enum: COST_LEVELS },
    key: { type: 'string', maxLength: MAX_KEY_LENGTH },
    from: { type: 'string', pattern: DATE_PATTERN },
    to: { type: 'string', pattern: DATE_PATTERN },
  },
} as const;

const intentsQuery = {
  type: 'object',
  additionalProperties: false,
  required: ['keys'],
  properties: { keys: { type: 'string', minLength: 1, maxLength: MAX_COST_QUERY_LENGTH } },
} as const;

const invalid = (field: string, reason: string): HttpError =>
  new HttpError(400, 'INVALID_INPUT', { fields: [{ field, reason }] });

function metaOf(snapshot: Snapshot, counts: CostMetaExtra, page?: Page): CostMeta {
  return {
    dataMode: snapshot.dataMode,
    snapshotId: snapshot.snapshotId,
    readAt: snapshot.readAt,
    partial: snapshot.failedSources.length > 0,
    failedSources: snapshot.failedSources,
    ...(page ? { page } : {}),
    ...counts,
  };
}

const usdOrNull = (cents: number | null): string | null =>
  cents === null ? null : formatUsd(cents);

/** BR39.1: the cents summary as the C6 answer (two-decimal USD strings). */
export function toCostSummary(s: CostSummaryCents): CostSummary {
  const share = (r: CostSummaryCents['byModel'][number]) => ({
    name: r.name,
    usd: usdOrNull(r.cents),
    percent: r.percent,
    partlyUnpriced: r.partlyUnpriced,
  });
  return {
    level: s.level,
    key: s.key,
    period: s.period,
    totalUsd: formatUsd(s.totalCents),
    isEstimate: true,
    includedIntentCount: s.includedIntentCount,
    excludedIntentCount: s.excludedIntentCount,
    excludedByReason: s.excludedByReason,
    inProgressIntentCount: s.inProgressIntentCount,
    hasUnpriced: s.hasUnpriced,
    hasCostEver: s.hasCostEver,
    byModel: s.byModel.map(share),
    byAgent: s.byAgent.map(share),
    roundingDiffUsd: formatUsd(s.modelRoundingDiffCents),
    agentRoundingDiffUsd: formatUsd(s.agentRoundingDiffCents),
    rows: s.rows.map(({ cents, ...row }) => ({ ...row, usd: usdOrNull(cents) })),
    ranking: s.ranking.map(({ cents, ...row }) => ({ ...row, usd: formatUsd(cents) })),
  };
}

/** U13 (C21): the daily cents as the answer (two-decimal USD strings). */
export function toCostDaily(
  scope: { level: CostLevel; key?: string | undefined },
  daily: DailyCents,
): CostDaily {
  return {
    level: scope.level,
    key: scope.key ?? null,
    from: daily.from,
    to: daily.to,
    clipped: daily.clipped,
    hasCostEver: daily.hasCostEver,
    points: daily.points.map((p) => ({
      date: p.date,
      usd: formatUsd(p.cents),
      knownCount: p.knownCount,
      unknownCount: p.unknownCount,
    })),
  };
}

export const toIntentCostItem = ({ cents, ...item }: IntentCostCents): IntentCostItem => ({
  ...item,
  usd: usdOrNull(cents),
});

/** BR40.3: comma-separated keys, none empty, at most 50, each within the key limit. */
function splitKeys(raw: string): string[] {
  const keys = raw.split(',');
  if (keys.length > MAX_COST_KEYS) throw invalid('keys', 'count');
  for (const key of keys) {
    if (key === '') throw invalid('keys', 'empty');
    if (key.length > MAX_KEY_LENGTH) throw invalid('keys', 'length');
  }
  return keys;
}

interface SummaryQuery {
  level: CostLevel;
  key?: string;
  from?: string;
  to?: string;
  page: number;
}

export const u5Routes: FastifyPluginAsync<U5RouteOptions> = async (app, options) => {
  const { ledger } = options;

  app.get<{ Querystring: SummaryQuery }>(
    '/cost/summary',
    { schema: { querystring: summaryQuery } },
    async (req) => {
      const answer = await ledger.summary(req.query);
      if (!answer) throw new HttpError(404, 'NOT_FOUND');
      return {
        data: toCostSummary(answer.summary),
        meta: metaOf(
          answer.view.snapshot,
          {
            timeZone: answer.timeZone,
            brokenCostFields: answer.brokenCostFields,
            nonMonotonicCostStages: answer.nonMonotonicCostStages,
          },
          answer.page,
        ),
      };
    },
  );

  // U13 (C21, BR95.1): the daily line of a scope; no-store (security-design.md section 1).
  app.get<{ Querystring: Omit<SummaryQuery, 'page'> }>(
    '/cost/daily',
    { schema: { querystring: dailyQuery } },
    async (req, reply) => {
      reply.header('cache-control', 'no-store');
      const answer = await ledger.daily(req.query);
      if (!answer) throw new HttpError(404, 'NOT_FOUND');
      return {
        data: toCostDaily(req.query, answer.daily),
        meta: metaOf(answer.view.snapshot, {
          timeZone: answer.timeZone,
          brokenCostFields: answer.brokenCostFields,
          nonMonotonicCostStages: answer.nonMonotonicCostStages,
        }),
      };
    },
  );

  app.get<{ Querystring: { keys: string } }>(
    '/cost/intents',
    { schema: { querystring: intentsQuery } },
    async (req) => {
      const query = req.url.slice(req.url.indexOf('?') + 1);
      if (query.length > MAX_COST_QUERY_LENGTH) throw invalid('keys', 'length');
      const answer = await ledger.intentCosts(splitKeys(req.query.keys));
      return {
        data: answer.items.map(toIntentCostItem),
        meta: metaOf(answer.view.snapshot, {
          timeZone: answer.timeZone,
          brokenCostFields: answer.brokenCostFields,
          nonMonotonicCostStages: answer.nonMonotonicCostStages,
        }),
      };
    },
  );
};
