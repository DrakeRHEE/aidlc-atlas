// U6 API routes (C7 with the U6 additions, functional-spec.md section 4). Security
// (security-design.md NFR2.32-NFR2.36):
//   - every non-GET route gets U1's global Origin hook (403 FORBIDDEN_ORIGIN) and Fastify's
//     JSON-only body parsing (415 for anything else) unchanged; POST and PUT carry
//     bodyLimit MAX_SMALL_BODY_BYTES (64 KB, 413);
//   - body schemas check the shape only (entry is an object, baseUpdatedAt a string or null);
//     every field is checked by catalog/validate.ts, because Fastify's Ajv would silently drop
//     or convert values (removeAdditional, coerceTypes);
//   - 400 answers carry details.fields [{ field, reason }] (or details.reason), 404 the fixed C1
//     sentence, 409 details.reason - never a value that was sent;
//   - the plugin status is GET only: there is no route that installs, enables or applies a
//     plugin (BR46.4, FR9.4), and nothing here writes a workspace file;
//   - one info line `catalog-saved` per write (mode, action, entries, status, ms - no names or
//     contents, NFR6.54), refusals included; the shared request log keeps the route template.
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import {
  MAX_KEY_LENGTH,
  MAX_PAGE,
  MAX_SMALL_BODY_BYTES,
  type CatalogMetaExtra,
  type Meta,
  type PluginStatusMeta,
  type SaveCatalogRequest,
} from '../../shared/contracts/index.ts';
import { HttpError } from '../http/errors.ts';
import type { Snapshot } from '../snapshot/index.ts';
import type { Governance, GovernanceLogger } from './index.ts';

export interface U6RouteOptions {
  readonly governance: Governance;
  readonly logger?: GovernanceLogger;
}

const key = { type: 'string', maxLength: MAX_KEY_LENGTH } as const;
const baseUpdatedAt = { type: ['string', 'null'], maxLength: 64 } as const;

const saveBody = {
  type: 'object',
  required: ['entry', 'baseUpdatedAt'],
  properties: { entry: { type: 'object' }, baseUpdatedAt },
} as const;

const deleteQuery = {
  type: 'object',
  additionalProperties: false,
  properties: { baseUpdatedAt: { type: 'string', maxLength: 64 } },
} as const;

const resetQuery = {
  type: 'object',
  additionalProperties: false,
  required: ['scope'],
  properties: { scope: { type: 'string', enum: ['demo-section'] } },
} as const;

const statusQuery = {
  type: 'object',
  additionalProperties: false,
  properties: {
    orgKey: key,
    projectKey: key,
    page: { type: 'integer', minimum: 1, maximum: MAX_PAGE, default: 1 },
  },
} as const;

const cellQuery = {
  type: 'object',
  additionalProperties: false,
  required: ['projectKey', 'catalogId'],
  properties: { projectKey: key, catalogId: { type: 'string', maxLength: 64 } },
} as const;

const documentsQuery = {
  type: 'object',
  additionalProperties: false,
  properties: { spaceKey: key, intentKey: key },
} as const;

const invalid = (field: string, reason: string): HttpError =>
  new HttpError(400, 'INVALID_INPUT', { fields: [{ field, reason }] });

/** Path parameters arrive decoded; over-long keys are refused. */
function checkKey(value: string, field: string): string {
  if (value.length > MAX_KEY_LENGTH) throw invalid(field, 'too-long');
  return value;
}

function found<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new HttpError(404, 'NOT_FOUND');
  return value;
}

export function metaOf(snapshot: Snapshot): Meta {
  return {
    dataMode: snapshot.dataMode,
    snapshotId: snapshot.snapshotId,
    readAt: snapshot.readAt,
    partial: snapshot.failedSources.length > 0,
    failedSources: snapshot.failedSources,
  };
}

type WriteAction = 'create' | 'update' | 'delete' | 'reset';

export const u6Routes: FastifyPluginAsync<U6RouteOptions> = async (app, options) => {
  const { governance } = options;
  const logger = options.logger;

  /** NFR6.54: one line per write, after the answer (refusals included, 403/413/415 too). */
  const savedLine =
    (action: WriteAction) =>
    async (_req: FastifyRequest, reply: FastifyReply): Promise<void> => {
      logger?.info(
        {
          event: 'catalog-saved',
          mode: governance.writeTarget(),
          action,
          entries: governance.entryCount(),
          status: reply.statusCode,
          ms: Math.round(reply.elapsedTime),
        },
        'catalog-saved',
      );
    };

  const catalogAnswer = async () => {
    const { snapshot, view, extra } = await governance.catalogView();
    const meta: Meta & CatalogMetaExtra = { ...metaOf(snapshot), ...extra };
    return { data: view, meta };
  };

  app.get('/catalog', async (_req, reply) => {
    reply.header('cache-control', 'no-store');
    return catalogAnswer();
  });

  app.post<{ Body: SaveCatalogRequest }>(
    '/catalog',
    {
      bodyLimit: MAX_SMALL_BODY_BYTES,
      schema: { body: saveBody },
      onResponse: savedLine('create'),
    },
    async (req, reply) => {
      const entry = await governance.createEntry(req.body.entry, req.body.baseUpdatedAt);
      const { snapshot } = await governance.catalogView();
      return reply.code(201).send({ data: entry, meta: metaOf(snapshot) });
    },
  );

  app.put<{ Params: { catalogId: string }; Body: SaveCatalogRequest }>(
    '/catalog/:catalogId',
    {
      bodyLimit: MAX_SMALL_BODY_BYTES,
      schema: { body: saveBody },
      onResponse: savedLine('update'),
    },
    async (req) => {
      const catalogId = checkKey(req.params.catalogId, 'catalogId');
      const entry = await governance.updateEntry(catalogId, req.body.entry, req.body.baseUpdatedAt);
      const { snapshot } = await governance.catalogView();
      return { data: entry, meta: metaOf(snapshot) };
    },
  );

  app.delete<{ Params: { catalogId: string }; Querystring: { baseUpdatedAt?: string } }>(
    '/catalog/:catalogId',
    { schema: { querystring: deleteQuery }, onResponse: savedLine('delete') },
    async (req, reply) => {
      const catalogId = checkKey(req.params.catalogId, 'catalogId');
      await governance.removeEntry(catalogId, req.query.baseUpdatedAt ?? null);
      return reply.code(204).send();
    },
  );

  app.delete<{ Querystring: { scope: 'demo-section' } }>(
    '/catalog',
    { schema: { querystring: resetQuery }, onResponse: savedLine('reset') },
    async () => {
      await governance.resetDemoCatalog();
      return catalogAnswer();
    },
  );

  app.get<{ Querystring: { orgKey?: string; projectKey?: string; page: number } }>(
    '/plugin-status',
    { schema: { querystring: statusQuery } },
    async (req) => {
      const answer = await governance.statusPage(req.query);
      const meta: PluginStatusMeta = {
        ...metaOf(answer.snapshot),
        page: answer.page,
        unknownByReason: answer.unknownByReason,
      };
      return { data: answer.data, meta };
    },
  );

  app.get<{ Querystring: { projectKey: string; catalogId: string } }>(
    '/plugin-status/cell',
    { schema: { querystring: cellQuery } },
    async (req) => {
      const answer = found(await governance.cell(req.query.projectKey, req.query.catalogId));
      return { data: answer.data, meta: metaOf(answer.snapshot) };
    },
  );

  app.get('/versions/summary', async () => {
    const answer = await governance.versionSummary();
    return { data: answer.data, meta: metaOf(answer.snapshot) };
  });

  app.get<{ Params: { projectKey: string } }>('/projects/:projectKey/versions', async (req) => {
    const projectKey = checkKey(req.params.projectKey, 'projectKey');
    const answer = found(await governance.projectVersions(projectKey));
    return { data: answer.data, meta: metaOf(answer.snapshot) };
  });

  app.get<{ Params: { intentKey: string } }>('/intents/:intentKey/version', async (req) => {
    const intentKey = checkKey(req.params.intentKey, 'intentKey');
    const answer = found(await governance.intentVersion(intentKey));
    return { data: answer.data, meta: metaOf(answer.snapshot) };
  });

  app.get<{ Querystring: { spaceKey?: string; intentKey?: string } }>(
    '/documents',
    { schema: { querystring: documentsQuery } },
    async (req) => {
      const answer = found(await governance.documents(req.query));
      return { data: answer.data, meta: metaOf(answer.snapshot) };
    },
  );
};
