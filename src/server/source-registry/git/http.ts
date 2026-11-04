// HTTP client handed to isomorphic-git, one per sync (security-design.md "redirect rules",
// NFR2.10, NFR2.13, NFR6.9, NFR6.22, BR12.4).
// 1. Before sending: the request origin (scheme + host + port) must equal the registered
//    address's origin; otherwise nothing is sent and the sync fails ("moved to another host").
// 2. The request body (an async iterator the library reads once) is collected first, up to 1 MB.
// 3. Redirects are handled here (redirect: 'manual'): 307/308 resend the same method and body;
//    301/302/303 are followed only for GET; at most 5; every target is checked as in 1.
// 4. The response body is passed on chunk by chunk (no copy kept), counting bytes for the
//    120 MB limit; a 30 s no-data timer restarts on headers and on every chunk.
// TLS verification stays Node's default; nothing here can turn it off.
import type { SourceFailureReason } from '../../../shared/contracts/index.ts';

export const MAX_REQUEST_BODY = 1024 * 1024;
export const MAX_REDIRECTS = 5;
export const IDLE_TIMEOUT_MS = 30_000;
// 120 MB: isomorphic-git holds up to about 6x the received pack while syncing (272-300 MB for
// 50 MB on Linux CI; 8x is the budget), so one sync stays under about 1 GB (NFR6.22, revised
// in the CI Pipeline stage).
export const DEFAULT_MAX_BYTES = 120 * 1024 * 1024;

export const SYNC_MESSAGES = {
  otherHost: '다른 호스트로 이동',
  tooLarge: '저장소가 너무 큼',
  certificate: '인증서를 확인할 수 없음',
  connection: '연결 실패',
  idle: '응답 없음(30초)',
  redirectMethod: 'POST 요청을 다른 주소로 옮기라는 응답',
  tooManyRedirects: '이동 응답이 너무 많음',
  bodyTooLarge: '요청 본문이 너무 큼',
} as const;

const CERT_CODES = new Set([
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'SELF_SIGNED_CERT_IN_CHAIN',
  'DEPTH_ZERO_SELF_SIGNED_CERT',
  'CERT_HAS_EXPIRED',
  'ERR_TLS_CERT_ALTNAME_INVALID',
  'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
]);
const CONNECTION_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'ECONNRESET',
  'EHOSTUNREACH',
  'EAI_AGAIN',
]);

/** A classified sync failure; `message` is shown on the settings screen (no secrets). */
export class GitSyncFailure extends Error {
  readonly reason: SourceFailureReason;
  constructor(reason: SourceFailureReason, message: string) {
    super(message);
    this.name = 'GitSyncFailure';
    this.reason = reason;
  }
}

export interface GitHttpRequest {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  body?: AsyncIterableIterator<Uint8Array> | Iterable<Uint8Array>;
}

export interface GitHttpResponse {
  url: string;
  method: string;
  statusCode: number;
  statusMessage: string;
  headers: Record<string, string>;
  body: AsyncIterableIterator<Uint8Array>;
}

export interface GitHttpOptions {
  /** Registered address; its origin is the only one requests may go to. */
  readonly origin: string;
  /** Stop signal of the sync (total limit, local limit, mode change, removal). */
  readonly signal: AbortSignal;
  readonly maxBytes?: number;
  readonly idleMs?: number;
  readonly fetchImpl?: typeof fetch;
}

export interface GitHttpClient {
  request(req: GitHttpRequest): Promise<GitHttpResponse>;
  bytesReceived(): number;
  /** The classified failure, if this client caused the sync to fail. */
  failure(): GitSyncFailure | null;
  /** Last HTTP status received (401/403 identify auth failures). */
  lastStatus(): number | null;
}

async function collect(body: GitHttpRequest['body']): Promise<Uint8Array<ArrayBuffer> | undefined> {
  if (!body) return undefined;
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of body as AsyncIterable<Uint8Array>) {
    size += part.byteLength;
    if (size > MAX_REQUEST_BODY) throw new GitSyncFailure('read-error', SYNC_MESSAGES.bodyTooLarge);
    parts.push(part);
  }
  return Buffer.concat(parts);
}

function errorCode(err: unknown): string | undefined {
  let current: unknown = err;
  for (let depth = 0; depth < 5 && current; depth += 1) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === 'string' && code !== 'UND_ERR_SOCKET') return code;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}

export function createGitHttp(options: GitHttpOptions): GitHttpClient {
  const allowed = new URL(options.origin).origin;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const idleMs = options.idleMs ?? IDLE_TIMEOUT_MS;
  const doFetch = options.fetchImpl ?? fetch;
  let received = 0;
  let failed: GitSyncFailure | null = null;
  let status: number | null = null;

  const fail = (reason: SourceFailureReason, message: string): GitSyncFailure => {
    failed ??= new GitSyncFailure(reason, message);
    return failed;
  };

  /** A restartable no-data timer whose abort ends the request. */
  const idleTimer = () => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const restart = (): void => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        fail('timeout', SYNC_MESSAGES.idle);
        controller.abort();
      }, idleMs);
    };
    return { signal: controller.signal, restart, stop: () => clearTimeout(timer) };
  };

  const classify = (err: unknown): Error => {
    if (failed) return failed;
    if (options.signal.aborted) return err as Error;
    const code = errorCode(err);
    if (code && CERT_CODES.has(code)) return fail('read-error', SYNC_MESSAGES.certificate);
    if (code && CONNECTION_CODES.has(code)) return fail('read-error', SYNC_MESSAGES.connection);
    return fail('read-error', SYNC_MESSAGES.connection);
  };

  async function* streamBody(
    reader: ReadableStreamDefaultReader<Uint8Array>,
    idle: ReturnType<typeof idleTimer>,
    controller: AbortController,
  ): AsyncIterableIterator<Uint8Array> {
    try {
      for (;;) {
        let chunk: Awaited<ReturnType<typeof reader.read>>;
        try {
          chunk = await reader.read();
        } catch (err) {
          throw classify(err);
        }
        if (chunk.done) return;
        idle.restart();
        received += chunk.value.byteLength;
        if (received > maxBytes) {
          controller.abort();
          throw fail('read-error', SYNC_MESSAGES.tooLarge);
        }
        yield chunk.value;
      }
    } finally {
      idle.stop();
      reader.releaseLock();
    }
  }

  const request = async (req: GitHttpRequest): Promise<GitHttpResponse> => {
    let url = new URL(req.url);
    if (url.origin !== allowed) throw fail('read-error', SYNC_MESSAGES.otherHost);
    const method = (req.method ?? 'GET').toUpperCase();
    let body = await collect(req.body);
    for (let hop = 0; ; hop += 1) {
      const idle = idleTimer();
      const local = new AbortController();
      const signal = AbortSignal.any([options.signal, idle.signal, local.signal]);
      idle.restart();
      let res: Response;
      try {
        res = await doFetch(url, {
          method,
          headers: req.headers ?? {},
          ...(body !== undefined ? { body } : {}),
          redirect: 'manual',
          signal,
        });
      } catch (err) {
        idle.stop();
        throw classify(err);
      }
      idle.restart();
      status = res.status;
      if (res.status >= 300 && res.status < 400 && res.headers.has('location')) {
        idle.stop();
        await res.body?.cancel().catch(() => undefined);
        if (hop >= MAX_REDIRECTS) throw fail('read-error', SYNC_MESSAGES.tooManyRedirects);
        const next = new URL(res.headers.get('location') ?? '', url);
        if (next.origin !== allowed) throw fail('read-error', SYNC_MESSAGES.otherHost);
        if (res.status === 307 || res.status === 308) {
          url = next;
          continue;
        }
        if (method !== 'GET') throw fail('read-error', SYNC_MESSAGES.redirectMethod);
        url = next;
        body = undefined;
        continue;
      }
      const headers: Record<string, string> = {};
      res.headers.forEach((value, key) => {
        headers[key] = value;
      });
      const empty = (async function* () {})();
      if (!res.body) idle.stop();
      return {
        url: url.toString(),
        method,
        statusCode: res.status,
        statusMessage: res.statusText,
        headers,
        body: res.body ? streamBody(res.body.getReader(), idle, local) : empty,
      };
    }
  };

  return {
    request,
    bytesReceived: () => received,
    failure: () => failed,
    lastStatus: () => status,
  };
}
