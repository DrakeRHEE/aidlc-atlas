// U9 API routes (C15 GET /intents/:intentKey/trace, C16 GET /intents/:intentKey/trace/nodes,
// C17 GET /trace/intents; BR92.2; security-design.md sections 2-3; observability-design.md).
// GET only. Every answer is cache-control no-store. Query names other than the route's own are
// refused (400 INVALID_INPUT with details.fields names only, no value comes back or reaches the
// log). The C16 path is checked against the grammar, the 512-character limit and the kinds here
// again (not only by the schema) and is only ever a key of the chain's byPath map - never a file
// path. Read issues travel relative to the intent folder (the chain made them so).
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import {
  isNodePath,
  MAX_KEY_LENGTH,
  MAX_NODE_PATH_LENGTH,
  toStatusGroup,
  TRACE_CHILDREN_ALL,
  TRACE_CHILDREN_PAGE,
  type Meta,
  type TraceNodesData,
  type TraceNodeView,
  type TraceView,
} from '../../shared/contracts/index.ts';
import { HttpError } from '../http/errors.ts';
import { lookupKey, type Snapshot } from '../snapshot/index.ts';
import type { TraceNode } from './chain/index.ts';
import { TraceRetryError, type TraceIndex, type TraceLogger } from './index.ts';
import { decideTraceState } from './trace-state.ts';

export interface U9RouteOptions {
  readonly index: TraceIndex;
  readonly logger?: TraceLogger;
}

/** A 400 naming the field only (BR92.2). */
export class TraceInputError extends HttpError {
  readonly field: string;
  constructor(field: string) {
    super(400, 'INVALID_INPUT', { fields: [{ field, reason: 'invalid' }] });
    this.field = field;
  }
}

const keyParams = {
  type: 'object',
  properties: { intentKey: { type: 'string', maxLength: MAX_KEY_LENGTH } },
} as const;
const noQuery = { type: 'object', additionalProperties: false, properties: {} } as const;
const nodesQuery = {
  type: 'object',
  additionalProperties: false,
  required: ['path'],
  properties: {
    path: { type: 'string', maxLength: MAX_NODE_PATH_LENGTH },
    offset: { type: 'string', maxLength: 9 },
  },
} as const;
const NO_NAMES: ReadonlySet<string> = new Set();
const NODE_NAMES: ReadonlySet<string> = new Set(['path', 'offset']);

/** The first query field that is unknown or refused by the schema, or null. */
function invalidField(req: FastifyRequest, names: ReadonlySet<string>): string | null {
  const raw = req.url.includes('?') ? req.url.slice(req.url.indexOf('?') + 1) : '';
  for (const name of new URLSearchParams(raw).keys()) if (!names.has(name)) return 'query';
  const error = req.validationError as
    | { validation?: Array<{ instancePath?: string; params?: { missingProperty?: string } }> }
    | undefined;
  if (!error) return null;
  const first = error.validation?.[0];
  const name =
    (first?.instancePath ?? '').replace(/^\//, '') || first?.params?.missingProperty || '';
  if (name === 'intentKey') return 'intentKey';
  return names.has(name) ? name : 'query';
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

/** One row of an answer; `withChildren` for C15 roots (one level, 200 / 100 rule). */
export function nodeView(node: TraceNode, withChildren: boolean): TraceNodeView {
  const total = node.children.length;
  const cut = total > TRACE_CHILDREN_ALL;
  const view: TraceNodeView = {
    nodePath: node.nodePath,
    kind: node.kind,
    upstreamId: node.upstreamId,
    label: node.label,
    truncated: node.truncated,
    status: node.status,
    statusDetail: node.statusDetail,
    unitName: node.unitName,
    fileKind: node.fileKind,
    childCount: total,
    rollup: node.rollup,
    nextOffset: withChildren && cut ? TRACE_CHILDREN_PAGE : null,
  };
  if (!withChildren) return view;
  const shown = cut ? node.children.slice(0, TRACE_CHILDREN_PAGE) : node.children;
  return { ...view, children: shown.map((c) => nodeView(c, false)) };
}

/** C16: the children of a row from `offset` (all up to 200, otherwise 100 per page). */
export function childrenPage(node: TraceNode, offset: number): TraceNodesData {
  const total = node.children.length;
  const all = total <= TRACE_CHILDREN_ALL && offset === 0;
  const end = all ? total : Math.min(total, offset + TRACE_CHILDREN_PAGE);
  return {
    nodePath: node.nodePath,
    children: node.children.slice(offset, end).map((c) => nodeView(c, false)),
    total,
    nextOffset: end < total ? end : null,
  };
}

const noStore = (reply: FastifyReply): void => {
  reply.header('cache-control', 'no-store');
};

export const u9Routes: FastifyPluginAsync<U9RouteOptions> = async (app, options) => {
  const { index, logger } = options;

  async function run<T>(
    req: FastifyRequest,
    names: ReadonlySet<string>,
    work: () => Promise<T>,
  ): Promise<T> {
    try {
      const field = invalidField(req, names);
      if (field !== null) throw new TraceInputError(field);
      return await work();
    } catch (err) {
      if (err instanceof TraceInputError) {
        logger?.warn({ event: 'trace-invalid-input', field: err.field }, 'trace-invalid-input');
      } else if (err instanceof TraceRetryError) {
        logger?.info({ event: 'trace-retry-exhausted' }, 'trace-retry-exhausted');
      }
      throw err;
    }
  }

  app.get<{ Params: { intentKey: string } }>(
    '/intents/:intentKey/trace',
    { schema: { params: keyParams, querystring: noQuery }, attachValidation: true },
    async (req, reply) => {
      noStore(reply);
      return run(req, NO_NAMES, async () => {
        const { chain, hasCodeGenTraceability, codeGenReadUncertain, snapshot } = await index.view(
          req.params.intentKey,
        );
        // U20 (BR123.2, NFR6.204): completed is evaluated at answer time from this snapshot's
        // intent status - the same toStatusGroup judgement the list rows use - so the C15
        // answer and the C17 row of one snapshot always agree. view() 404s on an unknown key.
        const status = lookupKey(snapshot.index.intentByKey, req.params.intentKey)?.status ?? '';
        const data: TraceView = {
          intentKey: req.params.intentKey,
          hasTrace: chain.hasTrace,
          gauges: chain.gauges,
          brokenCount: chain.brokenCount,
          readIssueCount: chain.readIssueCount,
          readIssues: chain.readIssues,
          readIssuesTruncated: chain.readIssueCount > chain.readIssues.length,
          unknownValueCount: chain.unknownValueCount,
          roots: chain.roots.map((r) => nodeView(r, true)),
          // U26 (BR241.2, BR241.4): the read uncertainty stored at read time, not recomputed.
          traceState: decideTraceState({
            completed: toStatusGroup(status) === 'complete',
            hasTrace: chain.hasTrace,
            hasCodeGenTraceability,
            codeGenReadUncertain,
          }),
        };
        return { data, meta: metaOf(snapshot) };
      });
    },
  );

  app.get<{ Params: { intentKey: string }; Querystring: { path?: string; offset?: string } }>(
    '/intents/:intentKey/trace/nodes',
    { schema: { params: keyParams, querystring: nodesQuery }, attachValidation: true },
    async (req, reply) => {
      noStore(reply);
      return run(req, NODE_NAMES, async () => {
        const path = req.query.path ?? '';
        if (!isNodePath(path)) throw new TraceInputError('path');
        const rawOffset = req.query.offset ?? '0';
        if (!/^\d+$/.test(rawOffset)) throw new TraceInputError('offset');
        const offset = Number(rawOffset);
        const { chain, snapshot } = await index.view(req.params.intentKey);
        const node = chain.byPath.get(path);
        if (!node) throw new HttpError(404, 'NOT_FOUND');
        return { data: childrenPage(node, offset), meta: metaOf(snapshot) };
      });
    },
  );

  app.get(
    '/trace/intents',
    { schema: { querystring: noQuery }, attachValidation: true },
    async (req, reply) => {
      noStore(reply);
      return run(req, NO_NAMES, async () => {
        const { rows, snapshot } = await index.list();
        return { data: rows, meta: metaOf(snapshot) };
      });
    },
  );
};
