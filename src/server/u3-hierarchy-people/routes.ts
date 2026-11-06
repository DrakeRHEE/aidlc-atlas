// U3 API routes: all of C2 (the base paths handed over from U1, BR24.1, plus /dashboard,
// /projects/{key}, /spaces/{key}, /intents filters, /intents/facets and /search) and C4
// (/people, /people/mapping, /org-assignments). All answers use the C1 envelope.
// Security (security-design.md): JSON schemas bound every query value (keys 4096, q 200,
// dates YYYY-MM-DD, page 1-10000); path keys are checked after decoding; bodies are limited
// per route (mapping 2 MB, others 64 KB, Fastify answers 413 before any save); semantic
// checks answer 400 with details.fields [{ field, reason }] and never echo a value; answers
// that carry people are not cached (no-store); the U1 Origin hook guards PUT and DELETE.
// While the saved data mode differs from the snapshot's (a switch is being read), every
// state-changing route answers 409 (BR16.8).
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import {
  DATE_PATTERN,
  INTENT_STATUS_FILTERS,
  MAX_KEY_LENGTH,
  MAX_MAPPING_BYTES,
  MAX_PAGE,
  MAX_PROGRESS_KEYS_LENGTH,
  MAX_SEARCH_LENGTH,
  MAX_SMALL_BODY_BYTES,
  PEOPLE_PAGE_SIZE,
  type CloneAttribution,
  type Envelope,
  type IntentProgress,
  type IntentStatusFilter,
  type Meta,
  type OrgAssignment,
  type PeopleMetaExtra,
  type PeopleView,
} from '../../shared/contracts/index.ts';
import { HttpError } from '../http/errors.ts';
import type { Snapshot, SnapshotStore } from '../snapshot/index.ts';
import type { U3Cache } from './cache.ts';
import type { AssignmentStore } from './directory/assignments.ts';
import {
  dashboard,
  facets,
  filterIntents,
  pageOf,
  projectDetail,
  search,
  spaceDetail,
} from './directory/query.ts';
import { intentProgressRows, splitProgressKeys } from './directory/progress.ts';
import { validateMapping, type MappingStore } from './people/mapping-store.ts';
import type { U3Settings } from './settings-port.ts';

export interface U3Runtime {
  readonly store: SnapshotStore;
  readonly settings: U3Settings;
  readonly cache: U3Cache;
  readonly assignments: AssignmentStore;
  readonly mapping: MappingStore;
}

export interface U3RouteOptions {
  readonly u3: U3Runtime;
}

export function metaOf(snapshot: Snapshot, page?: Meta['page']): Meta {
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
const page = { type: 'integer', minimum: 1, maximum: MAX_PAGE, default: 1 } as const;

const pageQuery = {
  type: 'object',
  additionalProperties: false,
  properties: { page },
} as const;

const intentsQuery = {
  type: 'object',
  additionalProperties: false,
  properties: {
    orgKey: key,
    projectKey: key,
    spaceKey: key,
    status: { type: 'string', enum: INTENT_STATUS_FILTERS },
    scope: key,
    harness: key,
    from: date,
    to: date,
    page,
  },
} as const;

// U14 C29 (NFR2.51): one comma-separated keys value; splitProgressKeys checks the pieces.
const progressQuery = {
  type: 'object',
  additionalProperties: false,
  required: ['keys'],
  properties: { keys: { type: 'string', minLength: 1, maxLength: MAX_PROGRESS_KEYS_LENGTH } },
} as const;

const searchQuery = {
  type: 'object',
  additionalProperties: false,
  required: ['q'],
  properties: { q: { type: 'string', minLength: 1, maxLength: MAX_SEARCH_LENGTH } },
} as const;

const peopleQuery = {
  type: 'object',
  additionalProperties: false,
  properties: { page, unresolvedPage: page },
} as const;

const mappingBody = {
  type: 'object',
  required: ['mapping', 'baseUpdatedAt'],
  properties: {
    mapping: { type: 'object' },
    baseUpdatedAt: { type: ['string', 'null'], maxLength: 64 },
  },
} as const;

const assignmentBody = {
  type: 'object',
  required: ['projectKey'],
  properties: {
    projectKey: { type: 'string', minLength: 1, maxLength: MAX_KEY_LENGTH },
    orgKey: key,
    orgName: { type: 'string', maxLength: 1000 },
  },
} as const;

const invalid = (field: string, reason: string): HttpError =>
  new HttpError(400, 'INVALID_INPUT', { fields: [{ field, reason }] });

/** Path parameters arrive decoded; over-long keys are refused (NFR2.16). */
function checkKey(value: string, field: string): string {
  if (value.length > MAX_KEY_LENGTH) throw invalid(field, 'length');
  return value;
}

function found<T>(value: T | undefined | null): T {
  if (value === undefined || value === null) throw new HttpError(404, 'NOT_FOUND');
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

interface IntentsQuery {
  orgKey?: string;
  projectKey?: string;
  spaceKey?: string;
  status?: IntentStatusFilter;
  scope?: string;
  harness?: string;
  from?: string;
  to?: string;
  page: number;
}

function registerHierarchy(app: Parameters<FastifyPluginAsync>[0], u3: U3Runtime): void {
  const { cache } = u3;

  app.get('/dashboard', async () => {
    const { snapshot, dir } = await cache.directory();
    return { data: dashboard(dir), meta: metaOf(snapshot) };
  });

  app.get('/orgs', async () => {
    const { snapshot, dir } = await cache.directory();
    return { data: dir.orgs, meta: metaOf(snapshot) };
  });

  app.get<{ Params: { orgKey: string } }>('/orgs/:orgKey/projects', async (req) => {
    const orgKey = checkKey(req.params.orgKey, 'orgKey');
    const { snapshot, dir } = await cache.directory();
    found(dir.orgByKey.get(orgKey));
    return { data: dir.projectsByOrg.get(orgKey) ?? [], meta: metaOf(snapshot) };
  });

  app.get<{ Params: { projectKey: string } }>('/projects/:projectKey', async (req) => {
    const projectKey = checkKey(req.params.projectKey, 'projectKey');
    const { snapshot, dir } = await cache.directory();
    return { data: found(projectDetail(dir, projectKey)), meta: metaOf(snapshot) };
  });

  app.get<{ Params: { projectKey: string } }>('/projects/:projectKey/spaces', async (req) => {
    const projectKey = checkKey(req.params.projectKey, 'projectKey');
    const { snapshot, dir } = await cache.directory();
    found(dir.projectByKey.get(projectKey));
    return { data: dir.spacesByProject.get(projectKey) ?? [], meta: metaOf(snapshot) };
  });

  app.get<{ Params: { spaceKey: string }; Querystring: { page: number } }>(
    '/spaces/:spaceKey',
    { schema: { querystring: pageQuery } },
    async (req) => {
      const spaceKey = checkKey(req.params.spaceKey, 'spaceKey');
      const { snapshot, dir } = await cache.directory();
      const result = found(spaceDetail(dir, spaceKey, req.query.page));
      const { items: _items, ...pageInfo } = result.page;
      return { data: result.detail, meta: metaOf(snapshot, pageInfo) };
    },
  );

  app.get<{ Params: { spaceKey: string }; Querystring: { page: number } }>(
    '/spaces/:spaceKey/intents',
    { schema: { querystring: pageQuery } },
    async (req) => {
      const spaceKey = checkKey(req.params.spaceKey, 'spaceKey');
      const { snapshot, dir } = await cache.directory();
      found(dir.spaceByKey.get(spaceKey));
      const { items, ...pageInfo } = pageOf(
        (dir.intentsBySpace.get(spaceKey) ?? []).map((i) => i.summary),
        req.query.page,
      );
      return { data: items, meta: metaOf(snapshot, pageInfo) };
    },
  );

  app.get<{ Querystring: IntentsQuery }>(
    '/intents',
    { schema: { querystring: intentsQuery } },
    async (req) => {
      const { page: pageNumber, ...filter } = req.query;
      const from = checkDate(filter.from, 'from');
      const to = checkDate(filter.to, 'to');
      if (from !== undefined && to !== undefined && from > to) throw invalid('from', 'after-to');
      const { snapshot, dir } = await cache.directory();
      const { items, ...pageInfo } = pageOf(
        filterIntents(dir, filter).map((i) => i.summary),
        pageNumber,
      );
      return { data: items, meta: metaOf(snapshot, pageInfo) };
    },
  );

  app.get('/intents/facets', async () => {
    const { snapshot, dir } = await cache.directory();
    return { data: facets(dir), meta: metaOf(snapshot) };
  });

  // U14 C29 (security-design.md section 1): a static path, so it never reaches the
  // /intents/:intentKey handler. Only `keys`; unknown keys are left out; no-store; the handler
  // writes no log line of its own (the http boundary line has the route pattern, not keys).
  app.get<{ Querystring: { keys: string } }>(
    '/intents/progress',
    { schema: { querystring: progressQuery } },
    async (req, reply): Promise<Envelope<IntentProgress[]>> => {
      noStore(reply);
      // Fastify drops unknown query names before the handler (removeAdditional); NFR2.51
      // refuses them instead, naming no value.
      const at = req.url.indexOf('?');
      const names = new URLSearchParams(at < 0 ? '' : req.url.slice(at + 1)).keys();
      if ([...names].some((name) => name !== 'keys')) throw invalid('query', 'unknown');
      const split = splitProgressKeys(req.query.keys);
      if (!split.ok) throw invalid('keys', split.reason);
      const { snapshot } = await cache.directory();
      return { data: intentProgressRows(snapshot, split.keys), meta: metaOf(snapshot) };
    },
  );

  app.get<{ Params: { intentKey: string } }>('/intents/:intentKey', async (req) => {
    const intentKey = checkKey(req.params.intentKey, 'intentKey');
    const { snapshot, dir } = await cache.directory();
    return { data: found(dir.intentByKey.get(intentKey)?.detail), meta: metaOf(snapshot) };
  });

  app.get<{ Querystring: { q: string } }>(
    '/search',
    { schema: { querystring: searchQuery } },
    async (req, reply) => {
      noStore(reply);
      if (req.query.q.trim() === '') throw invalid('q', 'empty');
      const { snapshot, dir, people } = await cache.full();
      return { data: search(dir, people.search, req.query.q), meta: metaOf(snapshot) };
    },
  );
}

function ensureNotSwitching(u3: U3Runtime): void {
  if (u3.settings.getSettings().dataMode !== u3.store.get().dataMode) {
    throw new HttpError(409, 'CONFLICT', { reason: 'mode-switching' });
  }
}

function registerPeople(app: Parameters<FastifyPluginAsync>[0], u3: U3Runtime): void {
  const { cache } = u3;

  app.get<{ Querystring: { page: number; unresolvedPage: number } }>(
    '/people',
    { schema: { querystring: peopleQuery } },
    async (req, reply): Promise<{ data: PeopleView; meta: Meta & PeopleMetaExtra }> => {
      noStore(reply);
      const { snapshot, people, mapping } = await cache.people();
      const persons = pageOf(people.people, req.query.page, PEOPLE_PAGE_SIZE);
      const unresolved = pageOf<CloneAttribution>(
        people.unresolved,
        req.query.unresolvedPage,
        PEOPLE_PAGE_SIZE,
      );
      const { items: personItems, ...peoplePage } = persons;
      const { items: unresolvedItems, ...unresolvedPage } = unresolved;
      return {
        data: {
          people: personItems,
          unresolvedClones: unresolvedItems,
          attributions: people.attributions,
          mergeSuggestions: people.mergeSuggestions,
        },
        meta: {
          ...metaOf(snapshot),
          unresolvedClones: people.counts.unresolvedClones,
          unresolvedBots: people.counts.unresolvedBots,
          demoMappingBroken: mapping.demoBroken,
          peoplePage,
          unresolvedPage,
        },
      };
    },
  );

  const mappingAnswer = async () => {
    const { snapshot, mapping } = await cache.people();
    return {
      data: mapping.mapping,
      meta: {
        ...metaOf(snapshot),
        isDemoBase: mapping.isDemoBase,
        demoMappingBroken: mapping.demoBroken,
      },
    };
  };

  app.get('/people/mapping', async (_req, reply) => {
    noStore(reply);
    return mappingAnswer();
  });

  app.put<{ Body: { mapping: unknown; baseUpdatedAt: string | null } }>(
    '/people/mapping',
    { bodyLimit: MAX_MAPPING_BYTES, schema: { body: mappingBody } },
    async (req, reply) => {
      noStore(reply);
      ensureNotSwitching(u3);
      const checked = validateMapping(req.body.mapping);
      if (!checked.ok) throw invalid(checked.field, checked.reason);
      try {
        await u3.mapping.save(u3.store.get().dataMode, checked.mapping, req.body.baseUpdatedAt);
      } catch (err) {
        if ((err as { name?: unknown }).name === 'SecretInSettingsError') {
          throw invalid('mapping', 'contains-token');
        }
        throw err;
      }
      return mappingAnswer();
    },
  );

  app.delete('/people/mapping', async (_req, reply) => {
    noStore(reply);
    ensureNotSwitching(u3);
    if (u3.store.get().dataMode !== 'demo') throw new HttpError(404, 'NOT_FOUND');
    await u3.mapping.resetDemo();
    return mappingAnswer();
  });
}

function registerAssignments(app: Parameters<FastifyPluginAsync>[0], u3: U3Runtime): void {
  const { cache } = u3;

  app.get('/org-assignments', async (): Promise<Envelope<OrgAssignment[]>> => {
    const { snapshot, dir, assignments } = await cache.directory();
    const list = [...assignments.assignments]
      .sort((a, b) => (a.assignedAt < b.assignedAt ? -1 : a.assignedAt > b.assignedAt ? 1 : 0))
      .map((a) => ({ ...a, inSnapshot: dir.projectByKey.has(a.projectKey) }));
    return { data: list, meta: metaOf(snapshot) };
  });

  app.put<{ Body: { projectKey: string; orgKey?: string; orgName?: string } }>(
    '/org-assignments',
    { bodyLimit: MAX_SMALL_BODY_BYTES, schema: { body: assignmentBody } },
    async (req): Promise<Envelope<OrgAssignment>> => {
      ensureNotSwitching(u3);
      const { snapshot, dir } = await cache.directory();
      found(dir.projectByKey.get(req.body.projectKey));
      let saved: Awaited<ReturnType<typeof u3.assignments.assign>>;
      try {
        saved = await u3.assignments.assign(snapshot.dataMode, req.body, dir.orgs);
      } catch (err) {
        // U2 refuses to save token values (BR6.6); that is an input error, not a 500.
        if ((err as { name?: unknown }).name === 'SecretInSettingsError') {
          throw invalid('orgName', 'contains-token');
        }
        throw err;
      }
      return { data: { ...saved, inSnapshot: true }, meta: metaOf(snapshot) };
    },
  );

  app.delete<{ Params: { projectKey: string } }>(
    '/org-assignments/:projectKey',
    async (req, reply) => {
      ensureNotSwitching(u3);
      const projectKey = checkKey(req.params.projectKey, 'projectKey');
      await u3.assignments.remove(u3.store.get().dataMode, projectKey);
      return reply.code(204).send();
    },
  );
}

export const u3Routes: FastifyPluginAsync<U3RouteOptions> = async (app, options) => {
  registerHierarchy(app, options.u3);
  registerPeople(app, options.u3);
  registerAssignments(app, options.u3);
};
