// HTTP boundary (security-design.md, reliability-design.md, performance-design.md):
// Host/Origin checks, security headers, C1 error shape, error and not-found handlers,
// per-request debug log and static files of the built web UI.
// Each unit adds its routes as a plugin; units never change these hooks (C13).
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import fastifyStatic from '@fastify/static';
import Fastify, {
  LogController,
  type FastifyBaseLogger,
  type FastifyError,
  type FastifyInstance,
  type FastifyPluginAsync,
  type FastifyReply,
  type FastifyRequest,
} from 'fastify';
import { API_PREFIX } from '../../shared/contracts/index.ts';
import { codeForStatus, errorBody, HttpError } from './errors.ts';

export const VITE_DEV_PORT = 5173;

/**
 * Content-Security-Policy for `npm run serve` (NFR2.5). Only the three relaxations allowed by
 * security-design.md may ever be added, and only when the browser reports a violation.
 * Added: font-src data: - Cloudscape's global stylesheet embeds its fonts as data: URIs,
 * which the build cannot avoid (the e2e test saw these as the only violations).
 * Added by U8 (NFR2.45): img-src data: - the report export (PDF and PNG) draws the report area
 * with html-to-image, which loads the area as a data:image/svg+xml picture into an Image before
 * painting it on a canvas; this exception exists for that export only. The style relaxation
 * was not needed and stays off; scripts and connections are never widened.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "font-src 'self' data:",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join('; ');

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'content-security-policy': CONTENT_SECURITY_POLICY,
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
};

export interface RoutePlugin {
  // Each unit types its own options; the shell only passes them through.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly plugin: FastifyPluginAsync<any>;
  readonly options: object;
}

export interface AppOptions {
  /** The port the server will bind; used to build the Host/Origin allow lists. */
  readonly port: number;
  readonly logger: FastifyBaseLogger;
  readonly devMode?: boolean;
  /** Built web UI folder (dist/web). Missing folders are skipped with a warning. */
  readonly webRoot?: string | null;
  readonly routes: readonly RoutePlugin[];
}

/** NFR2.2/NFR2.3: allowed Host values and browser origins for this port. */
export function allowLists(port: number, devMode: boolean) {
  const ports = devMode ? [port, VITE_DEV_PORT] : [port];
  const hosts = new Set(ports.flatMap((p) => [`127.0.0.1:${p}`, `localhost:${p}`]));
  const origins = new Set([...hosts].map((h) => `http://${h}`));
  return { hosts, origins };
}

const SAFE_METHODS = new Set(['GET', 'HEAD']);
const pathOf = (url: string): string => url.split('?', 1)[0] ?? url;

/**
 * U3 (NFR2.17): request and 500 log lines carry the route template (for example
 * /api/v1/projects/:projectKey), never the URL, so neither query strings (search words) nor
 * path parameters (project keys that are local paths) reach the log.
 */
export const UNMATCHED_ROUTE = '(unmatched)';
const routeOf = (req: FastifyRequest): string => req.routeOptions.url ?? UNMATCHED_ROUTE;

/**
 * UI routes fall back to index.html; asset paths and paths with an extension do not. U3: a
 * last segment with a percent escape is an encoded key (/projects/github.com%2Facme%2Fweb),
 * never a file name, so it is a UI route even though it contains a dot.
 */
function isUiRoute(path: string): boolean {
  if (path.startsWith(`${API_PREFIX}/`) || path === API_PREFIX) return false;
  if (path.startsWith('/assets/')) return false;
  const last = path.split('/').pop() ?? '';
  return !last.includes('.') || last.includes('%');
}

function registerGuards(app: FastifyInstance, port: number, devMode: boolean): void {
  const { hosts, origins } = allowLists(port, devMode);
  app.addHook('onRequest', async (req: FastifyRequest, reply: FastifyReply) => {
    const host = (req.headers.host ?? '').toLowerCase();
    if (!hosts.has(host)) {
      return reply.code(403).send(errorBody('FORBIDDEN_ORIGIN', req.id));
    }
    if (!SAFE_METHODS.has(req.method)) {
      const origin = req.headers.origin?.toLowerCase();
      if (origin === undefined || !origins.has(origin)) {
        return reply.code(403).send(errorBody('FORBIDDEN_ORIGIN', req.id));
      }
    }
    return undefined;
  });
  app.addHook('onSend', async (_req, reply, payload) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) reply.header(name, value);
    return payload;
  });
  app.addHook('onResponse', async (req, reply) => {
    req.log.debug(
      {
        method: req.method,
        route: routeOf(req),
        statusCode: reply.statusCode,
        ms: Math.round(reply.elapsedTime),
      },
      'request',
    );
  });
}

function registerErrorHandlers(app: FastifyInstance, hasWeb: boolean): void {
  app.setNotFoundHandler(async (req, reply) => {
    const path = pathOf(req.url);
    if (hasWeb && SAFE_METHODS.has(req.method) && isUiRoute(path)) {
      return reply.header('cache-control', 'no-cache').sendFile('index.html');
    }
    return reply.code(404).send(errorBody('NOT_FOUND', req.id));
  });
  app.setErrorHandler(async (err: FastifyError | HttpError, req, reply) => {
    const raw = err.statusCode ?? 500;
    const status = raw >= 400 && raw < 500 ? raw : 500;
    if (status === 500) {
      // Handlers throw HttpError with fixed sentences; any other error may carry record
      // values in its message, so only its name is logged (NFR2.17).
      const logged =
        err instanceof HttpError
          ? { name: err.name, message: err.message }
          : { name: err.name, ...errorCodeOf(err) };
      req.log.error({ route: routeOf(req), err: logged }, 'request failed');
    }
    const code = err instanceof HttpError ? err.code : codeForStatus(status);
    const details: Record<string, unknown> = err instanceof HttpError ? { ...err.details } : {};
    if ('validation' in err && Array.isArray(err.validation)) {
      details.fields = err.validation.map((v) => ({
        field: v.instancePath || String(v.params?.missingProperty ?? ''),
        reason: v.message ?? 'invalid',
      }));
    }
    return reply.code(status).send(errorBody(code, req.id, details));
  });
}

async function registerStatic(app: FastifyInstance, webRoot: string): Promise<void> {
  await app.register(fastifyStatic, {
    root: webRoot,
    prefix: '/',
    wildcard: true,
    index: ['index.html'],
    cacheControl: false,
    setHeaders: (reply, filePath) => {
      // Hashed asset names change with their content, so they can be cached for a year;
      // index.html must always be revalidated to pick up new asset names (NFR1.2).
      reply.header(
        'cache-control',
        filePath.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable',
      );
    },
  });
}

export async function createApp(options: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    loggerInstance: options.logger,
    // Default 100 would 404 encoded keys (%2F, Korean) before the handler sees them.
    routerOptions: { maxParamLength: 20_000 },
    // Fastify's own per-request lines are info level; our onResponse hook logs at debug.
    logController: new LogController({ disableRequestLogging: true }),
  });
  const webRoot = options.webRoot ?? null;
  const hasWeb = webRoot !== null && existsSync(join(webRoot, 'index.html'));
  if (webRoot !== null && !hasWeb) {
    options.logger.warn({ webRoot }, 'web UI build not found; serving the API only');
  }
  registerGuards(app, options.port, options.devMode ?? false);
  registerErrorHandlers(app, hasWeb);
  if (hasWeb && webRoot !== null) await registerStatic(app, webRoot);
  for (const route of options.routes) {
    await app.register(route.plugin, { ...route.options, prefix: API_PREFIX });
  }
  return app;
}

/**
 * For unknown errors: only the error code, so the cause can be narrowed without logging a message
 * that may contain record values (NFR2.17) or a stack (U1 NFR6.7).
 */
function errorCodeOf(err: Error): { code?: string } {
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' ? { code } : {};
}
