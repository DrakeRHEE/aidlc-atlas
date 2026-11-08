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
  MAX_AIDLC_AUTHOR_LENGTH,
  MAX_AIDLC_DESCRIPTION_LENGTH,
  MAX_AIDLC_NAME_LENGTH,
  MAX_AIDLC_STAGE_NAME_LENGTH,
  MAX_AIDLC_VERSION_LENGTH,
  MAX_KEY_LENGTH,
  MAX_PAGE,
  MAX_SMALL_BODY_BYTES,
  type AidlcCatalogMetaExtra,
  type AidlcPluginCatalog,
  type AidlcPluginView,
  type CatalogMetaExtra,
  type Meta,
  type PluginManifestRecord,
  type PluginStatusMeta,
  type SaveCatalogRequest,
} from '../../shared/contracts/index.ts';
import { HttpError } from '../http/errors.ts';
import type { Snapshot } from '../snapshot/index.ts';
import { typeOfKeys } from './adoption/judge.ts';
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

// U16 (C33): the only extra query value of both schemas; any other kind is a 400 INVALID_INPUT
// (the schemas stay additionalProperties: false).
const kind = { type: 'string', enum: ['aidlc'] } as const;

const statusQuery = {
  type: 'object',
  additionalProperties: false,
  properties: {
    kind,
    orgKey: key,
    projectKey: key,
    page: { type: 'integer', minimum: 1, maximum: MAX_PAGE, default: 1 },
  },
} as const;

const cellQuery = {
  type: 'object',
  additionalProperties: false,
  required: ['projectKey', 'catalogId'],
  properties: { kind, projectKey: key, catalogId: { type: 'string', maxLength: 64 } },
} as const;

const documentsQuery = {
  type: 'object',
  additionalProperties: false,
  properties: { spaceKey: key, intentKey: key },
} as const;

/** U16 (C32): a text cut to its answer limit; the judgement always compares untruncated. */
function cut(value: string, limit: number): { text: string; truncated: boolean } {
  return value.length > limit
    ? { text: value.slice(0, limit), truncated: true }
    : { text: value, truncated: false };
}

/** U16 (C32, BR125.1): one manifest as the catalog answer shows it (answer-layer limits). */
export function pluginViewOf(sourceLabel: string, plugin: PluginManifestRecord): AidlcPluginView {
  const name = cut(plugin.name, MAX_AIDLC_NAME_LENGTH);
  const version = cut(plugin.version, MAX_AIDLC_VERSION_LENGTH);
  const description = plugin.description
    ? cut(plugin.description, MAX_AIDLC_DESCRIPTION_LENGTH)
    : null;
  const author = plugin.authorName ? cut(plugin.authorName, MAX_AIDLC_AUTHOR_LENGTH) : null;
  const stages = (plugin.addedStages ?? []).map((s) => cut(s.slug, MAX_AIDLC_STAGE_NAME_LENGTH));
  return {
    name: name.text,
    folderName: plugin.folderName,
    pluginDir: plugin.pluginDir,
    sourceLabel,
    version: version.text,
    description: description?.text ?? null,
    authorName: author?.text ?? null,
    dependencies: plugin.dependencies ?? [],
    contributionKeys: plugin.contributionKeys,
    pluginType: typeOfKeys(plugin.contributionKeys),
    addedStages: (plugin.addedStages ?? []).map((s, i) => ({
      slug: stages[i]?.text ?? s.slug,
      phase: s.phase,
    })),
    overlayTargets: plugin.overlayTargets,
    truncated:
      name.truncated ||
      version.truncated ||
      (description?.truncated ?? false) ||
      (author?.truncated ?? false) ||
      stages.some((s) => s.truncated),
  };
}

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

  app.get<{
    Querystring: { kind?: 'aidlc'; orgKey?: string; projectKey?: string; page: number };
  }>('/plugin-status', { schema: { querystring: statusQuery } }, async (req) => {
    const { kind: wanted, ...query } = req.query;
    // U16 (C33, NFR1.163): without kind nothing of the adoption path runs, and the answer -
    // meta fields and their order included - is byte-for-byte today's.
    if (wanted === undefined) {
      const answer = await governance.statusPage(query);
      const meta: PluginStatusMeta = {
        ...metaOf(answer.snapshot),
        page: answer.page,
        unknownByReason: answer.unknownByReason,
      };
      return { data: answer.data, meta };
    }
    const answer = await governance.aidlcStatusPage(query);
    const meta: PluginStatusMeta = {
      ...metaOf(answer.snapshot),
      page: answer.page,
      unknownByReason: answer.unknownByReason,
      readIssues: answer.readIssues ?? [],
      readIssuesTruncated: answer.readIssuesTruncated ?? false,
    };
    return { data: answer.data, meta };
  });

  app.get<{ Querystring: { kind?: 'aidlc'; projectKey: string; catalogId: string } }>(
    '/plugin-status/cell',
    { schema: { querystring: cellQuery } },
    async (req) => {
      const { kind: wanted, projectKey, catalogId } = req.query;
      // A kind/id mismatch simply finds nothing: 404 NOT_FOUND (C33).
      const answer = found(
        wanted === 'aidlc'
          ? await governance.aidlcCell(projectKey, catalogId)
          : await governance.cell(projectKey, catalogId),
      );
      return { data: answer.data, meta: metaOf(answer.snapshot) };
    },
  );

  // U16 (C32): the AI-DLC plugin catalog of the active plugin folder sources. GET only - there
  // is no route that installs, composes or enables a plugin (FR5.6).
  app.get('/aidlc-plugins', async (_req, reply) => {
    reply.header('cache-control', 'no-store');
    const answer = await governance.aidlcCatalog();
    const data: AidlcPluginCatalog = {
      folders: answer.folders.map((f) => ({
        sourceId: f.sourceId,
        label: f.label,
        sample: f.sample,
        pluginCount: f.plugins.length,
      })),
      plugins: answer.folders.flatMap((f) => f.plugins.map((p) => pluginViewOf(f.label, p))),
    };
    const meta: Meta & AidlcCatalogMetaExtra = {
      ...metaOf(answer.snapshot),
      readIssues: answer.readIssues,
      readIssuesTruncated: answer.readIssuesTruncated,
    };
    return { data, meta };
  });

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
