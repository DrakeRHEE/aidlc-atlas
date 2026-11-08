// U4 API routes (C5 with the U4 additions: outputs, outputs/content, totals). All GET, all in
// the C1 envelope. Security (security-design.md): JSON schemas bound every query value (keys
// 4096, q 200, dates YYYY-MM-DD, page 1-10000, kind A|R|a|D|RV); semantic checks answer 400
// with details.fields [{ field, reason }] and never echo a value; 404 answers are the fixed C1
// sentence (no key or path in them); answers carrying record text or people are not cached
// (no-store); the shared request log keeps the route template only (U3 NFR2.17).
// Each handler awaits the C11 lookups it needs first, then the index view, and then works
// synchronously on that view (NFR6.35).
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import {
  DATE_PATTERN,
  DECISION_LETTERS,
  DECISION_PAGE_SIZE,
  MAX_KEY_LENGTH,
  MAX_PAGE,
  MAX_SEARCH_LENGTH,
  RECENT_DEFAULT,
  RECENT_MAX,
  type DecisionEvent,
  type DecisionHit,
  type DecisionLetter,
  type IntentSummary,
  type IntentTotals,
  type Meta,
} from '../../shared/contracts/index.ts';
import { HttpError } from '../http/errors.ts';
import type { Snapshot, SnapshotStore } from '../snapshot/index.ts';
import type { DirectoryQuery } from '../u3-hierarchy-people/directory.ts';
import { OutputNotFoundError, readOutputContent } from './content.ts';
import {
  normalizeText,
  pageItems,
  recentDecisions,
  searchPoints,
  sumAggregates,
  type DecisionIndex,
  type IndexSlot,
} from './index.ts';

export interface U4Runtime {
  readonly store: SnapshotStore;
  readonly directory: DirectoryQuery;
  readonly index: DecisionIndex;
}

export interface U4RouteOptions {
  readonly u4: U4Runtime;
}

function metaOf(snapshot: Snapshot, page?: Meta['page']): Meta {
  return {
    dataMode: snapshot.dataMode,
    snapshotId: snapshot.snapshotId,
    readAt: snapshot.readAt,
    partial: snapshot.failedSources.length > 0,
    failedSources: snapshot.failedSources,
    ...(page ? { page } : {}),
  };
}

const key = { type: 'string', maxLength: MAX_KEY_LENGTH } as const;
const date = { type: 'string', pattern: DATE_PATTERN } as const;

const eventsQuery = {
  type: 'object',
  additionalProperties: false,
  properties: { stage: key, unit: key, personId: key },
} as const;

const contentQuery = {
  type: 'object',
  additionalProperties: false,
  required: ['path'],
  properties: { path: { type: 'string', minLength: 1, maxLength: MAX_KEY_LENGTH } },
} as const;

const searchQuery = {
  type: 'object',
  additionalProperties: false,
  properties: {
    q: { type: 'string', maxLength: MAX_SEARCH_LENGTH },
    personId: key,
    orgKey: key,
    projectKey: key,
    spaceKey: key,
    stage: key,
    kind: { type: 'string', enum: DECISION_LETTERS },
    from: date,
    to: date,
    page: { type: 'integer', minimum: 1, maximum: MAX_PAGE, default: 1 },
  },
} as const;

const recentQuery = {
  type: 'object',
  additionalProperties: false,
  properties: {
    limit: { type: 'integer', minimum: 1, maximum: RECENT_MAX, default: RECENT_DEFAULT },
  },
} as const;

const totalsQuery = {
  type: 'object',
  additionalProperties: false,
  properties: {
    orgKey: key,
    projectKey: key,
    spaceKey: key,
    intentKey: key,
    perIntent: { type: 'boolean', default: false },
  },
} as const;

const invalid = (field: string, reason: string): HttpError =>
  new HttpError(400, 'INVALID_INPUT', { fields: [{ field, reason }] });

function checkKey(value: string, field: string): string {
  if (value.length > MAX_KEY_LENGTH) throw invalid(field, 'length');
  return value;
}

/** A YYYY-MM-DD that names a real calendar day. */
function checkDate(value: string | undefined, field: string): string | undefined {
  if (value === undefined) return undefined;
  const time = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) {
    throw invalid(field, 'format');
  }
  return value;
}

const noStore = (reply: FastifyReply): void => {
  reply.header('cache-control', 'no-store');
};

const notFound = (): HttpError => new HttpError(404, 'NOT_FOUND');

function timelineOrNotFound(slot: IndexSlot, intentKey: string) {
  const timeline = slot.timeline(intentKey);
  if (!timeline) throw notFound();
  return timeline;
}

interface ScopeQuery {
  orgKey?: string;
  projectKey?: string;
  spaceKey?: string;
}

/** Intents of an organization / project / team filter (C11), or undefined without one. */
async function scopeKeys(
  directory: DirectoryQuery,
  scope: ScopeQuery,
): Promise<{ keys: Set<string>; list: IntentSummary[] } | undefined> {
  if (
    scope.orgKey === undefined &&
    scope.projectKey === undefined &&
    scope.spaceKey === undefined
  ) {
    return undefined;
  }
  const list = await directory.listIntents({
    ...(scope.orgKey !== undefined ? { orgKey: scope.orgKey } : {}),
    ...(scope.projectKey !== undefined ? { projectKey: scope.projectKey } : {}),
    ...(scope.spaceKey !== undefined ? { spaceKey: scope.spaceKey } : {}),
  });
  return { keys: new Set(list.map((i) => i.intentKey)), list };
}

function hitsOf(
  events: readonly DecisionEvent[],
  contexts: Map<string, IntentSummary>,
): DecisionHit[] {
  return events.map((e) => {
    const c = contexts.get(e.intentKey);
    return {
      ...e,
      context: {
        intentKey: e.intentKey,
        intentLabel: c?.label ?? e.intentKey.split('/').pop() ?? e.intentKey,
        spaceKey: c?.spaceKey ?? '',
        spaceName: c?.spaceName ?? '',
        projectKey: c?.projectKey ?? '',
        projectName: c?.projectName ?? '',
        orgKey: c?.orgKey ?? '',
        orgName: c?.orgName ?? '',
      },
    };
  });
}

function registerIntentRoutes(app: Parameters<FastifyPluginAsync>[0], u4: U4Runtime): void {
  const { index } = u4;

  app.get<{ Params: { intentKey: string } }>('/intents/:intentKey/stages', async (req) => {
    const intentKey = checkKey(req.params.intentKey, 'intentKey');
    const slot = await index.view();
    const timeline = timelineOrNotFound(slot, intentKey);
    return {
      data: timeline.runs,
      meta: {
        ...metaOf(slot.snapshot),
        checklist: timeline.checklist,
        hasAudit: timeline.hasAudit,
        // U17 (C35): only this route carries the attribution list; /events and /outputs are
        // unchanged, which is why it is a field of the timeline and not of timeline.meta.
        pluginStages: timeline.pluginStages,
      },
    };
  });

  app.get<{
    Params: { intentKey: string };
    Querystring: { stage?: string; unit?: string; personId?: string };
  }>('/intents/:intentKey/events', { schema: { querystring: eventsQuery } }, async (req, reply) => {
    noStore(reply);
    const intentKey = checkKey(req.params.intentKey, 'intentKey');
    const { stage, unit, personId } = req.query;
    const slot = await index.view();
    const timeline = timelineOrNotFound(slot, intentKey);
    const events = timeline.events.filter(
      (e) =>
        (stage === undefined || e.stage === stage) &&
        (unit === undefined || e.unit === unit) &&
        (personId === undefined || e.personId === personId || e.personKey === personId),
    );
    return { data: events, meta: { ...metaOf(slot.snapshot), ...timeline.meta } };
  });

  app.get<{ Params: { intentKey: string } }>('/intents/:intentKey/outputs', async (req) => {
    const intentKey = checkKey(req.params.intentKey, 'intentKey');
    const slot = await index.view();
    const timeline = timelineOrNotFound(slot, intentKey);
    return { data: timeline.outputs, meta: metaOf(slot.snapshot) };
  });

  app.get<{ Params: { intentKey: string }; Querystring: { path: string } }>(
    '/intents/:intentKey/outputs/content',
    { schema: { querystring: contentQuery } },
    async (req, reply) => {
      noStore(reply);
      const intentKey = checkKey(req.params.intentKey, 'intentKey');
      const slot = await index.view();
      const timeline = timelineOrNotFound(slot, intentKey);
      const { path } = req.query;
      // NFR2.24: exactly one of the listed paths; nothing else is ever opened.
      if (!timeline.openable.has(path) || timeline.rootPath === null) throw notFound();
      try {
        const content = await readOutputContent(timeline.rootPath, path);
        return { data: content, meta: metaOf(slot.snapshot) };
      } catch (err) {
        if (err instanceof OutputNotFoundError) throw notFound();
        throw err;
      }
    },
  );
}

interface SearchQuery extends ScopeQuery {
  q?: string;
  personId?: string;
  stage?: string;
  kind?: DecisionLetter;
  from?: string;
  to?: string;
  page: number;
}

function registerDecisionRoutes(app: Parameters<FastifyPluginAsync>[0], u4: U4Runtime): void {
  const { index, directory } = u4;

  app.get<{ Querystring: SearchQuery }>(
    '/decisions/search',
    { schema: { querystring: searchQuery } },
    async (req, reply) => {
      noStore(reply);
      const { page, q, from, to, orgKey, projectKey, spaceKey, ...filter } = req.query;
      checkDate(from, 'from');
      checkDate(to, 'to');
      if (from !== undefined && to !== undefined && from > to) throw invalid('from', 'after-to');
      const scope = await scopeKeys(directory, {
        ...(orgKey !== undefined ? { orgKey } : {}),
        ...(projectKey !== undefined ? { projectKey } : {}),
        ...(spaceKey !== undefined ? { spaceKey } : {}),
      });
      const contexts = new Map((await directory.listIntents()).map((i) => [i.intentKey, i]));
      const slot = await index.view();
      const found = searchPoints(slot.full(), {
        ...filter,
        ...(q !== undefined && q.trim() !== '' ? { q: normalizeText(q.trim()) } : {}),
        ...(scope ? { intentKeys: scope.keys } : {}),
        ...(from !== undefined ? { from } : {}),
        ...(to !== undefined ? { to } : {}),
      });
      const { items, ...pageInfo } = pageItems(found, page, DECISION_PAGE_SIZE);
      return { data: hitsOf(items, contexts), meta: metaOf(slot.snapshot, pageInfo) };
    },
  );

  app.get<{ Querystring: { limit: number } }>(
    '/decisions/recent',
    { schema: { querystring: recentQuery } },
    async (req, reply) => {
      noStore(reply);
      const contexts = new Map((await directory.listIntents()).map((i) => [i.intentKey, i]));
      const slot = await index.view();
      return {
        data: hitsOf(recentDecisions(slot.full(), req.query.limit), contexts),
        meta: metaOf(slot.snapshot),
      };
    },
  );

  app.get<{ Querystring: ScopeQuery & { intentKey?: string; perIntent: boolean } }>(
    '/decisions/totals',
    { schema: { querystring: totalsQuery } },
    async (req) => {
      const { intentKey, perIntent, ...scope } = req.query;
      const given = [scope.orgKey, scope.projectKey, scope.spaceKey, intentKey].filter(
        (v) => v !== undefined,
      );
      if (given.length > 1) throw invalid('scope', 'one-scope');
      const ranged = intentKey === undefined ? await scopeKeys(directory, scope) : undefined;
      const order =
        ranged?.list.map((i) => i.intentKey) ??
        (await directory.listIntents()).map((i) => i.intentKey);
      const slot = await index.view();
      if (intentKey !== undefined) {
        // One intent: its own sums, without building the whole index.
        const one = slot.aggregate(intentKey);
        if (!one) throw notFound();
        const totals = sumAggregates(new Map([[intentKey, one]]), [intentKey]);
        const data = perIntent ? [{ intentKey, ...totals } satisfies IntentTotals] : totals;
        return { data, meta: metaOf(slot.snapshot) };
      }
      const { aggregates } = slot.full();
      const keys = ranged ? [...ranged.keys] : order;
      if (perIntent) {
        const data: IntentTotals[] = keys
          .filter((k) => aggregates.has(k))
          .map((k) => ({ intentKey: k, ...sumAggregates(aggregates, [k]) }));
        return { data, meta: metaOf(slot.snapshot) };
      }
      return { data: sumAggregates(aggregates, keys), meta: metaOf(slot.snapshot) };
    },
  );
}

export const u4Routes: FastifyPluginAsync<U4RouteOptions> = async (app, options) => {
  registerIntentRoutes(app, options.u4);
  registerDecisionRoutes(app, options.u4);
};
