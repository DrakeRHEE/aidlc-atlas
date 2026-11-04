// Browser API client (C1): unwraps the { data, meta } envelope, applies the 10 s request
// time limit (no automatic retry, contract-summary.md Q5) and turns failures into errors
// that carry a message key for a human-readable sentence and the server's requestId.
import {
  API_PREFIX,
  type ApiError,
  type Envelope,
  type ErrorCode,
} from '../../shared/contracts/index.ts';

export const REQUEST_TIMEOUT_MS = 10_000;

export type ClientErrorCode = ErrorCode | 'TIMEOUT' | 'NETWORK';

export class ApiClientError extends Error {
  readonly code: ClientErrorCode;
  /** Message catalog key for the sentence shown to people. */
  readonly messageKey: string;
  readonly status: number | null;
  readonly requestId: string | null;
  /** U2: the error's details (for example details.fields of a 400 answer). */
  readonly details: Readonly<Record<string, unknown>>;

  constructor(
    code: ClientErrorCode,
    status: number | null,
    requestId: string | null,
    details: Readonly<Record<string, unknown>> = {},
  ) {
    super(`API request failed: ${code}`);
    this.name = 'ApiClientError';
    this.code = code;
    this.messageKey = `u1.shell.error.code.${code}`;
    this.status = status;
    this.requestId = requestId;
    this.details = details;
  }
}

async function readError(res: Response): Promise<ApiClientError> {
  try {
    const body = (await res.json()) as Partial<ApiError>;
    const code = body.error?.code ?? 'INTERNAL';
    const requestId = body.error?.details?.requestId;
    return new ApiClientError(
      code,
      res.status,
      typeof requestId === 'string' ? requestId : null,
      body.error?.details ?? {},
    );
  } catch {
    return new ApiClientError('INTERNAL', res.status, null);
  }
}

/** U3: a caller's cancel signal (search drops requests the person typed past). */
export interface FetchOptions {
  readonly signal?: AbortSignal;
}

/** Thrown when the caller cancelled the request (never shown as an error notice). */
export class ApiAbortedError extends Error {
  constructor() {
    super('API request cancelled');
    this.name = 'ApiAbortedError';
  }
}

/** GET an API path (relative to /api/v1) and return the parsed body. */
export async function apiFetch<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const cancel = (): void => controller.abort();
  options.signal?.addEventListener('abort', cancel, { once: true });
  let res: Response;
  try {
    res = await fetch(`${API_PREFIX}${path}`, {
      signal: controller.signal,
      headers: { accept: 'application/json' },
    });
  } catch {
    if (options.signal?.aborted) throw new ApiAbortedError();
    throw new ApiClientError(controller.signal.aborted ? 'TIMEOUT' : 'NETWORK', null, null);
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', cancel);
  }
  if (!res.ok) throw await readError(res);
  try {
    return (await res.json()) as T;
  } catch {
    throw new ApiClientError('INTERNAL', res.status, null);
  }
}

/** GET an enveloped API path. */
export function apiGet<T>(path: string, options: FetchOptions = {}): Promise<Envelope<T>> {
  return apiFetch<Envelope<T>>(path, options);
}

/**
 * U2: POST / PUT / DELETE with a JSON body. Same-origin requests carry the Origin header the
 * server checks (NFR2.11). A 204 answer resolves to null.
 */
export async function apiSend<T>(
  method: 'POST' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<Envelope<T> | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_PREFIX}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        accept: 'application/json',
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiClientError(controller.signal.aborted ? 'TIMEOUT' : 'NETWORK', null, null);
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw await readError(res);
  if (res.status === 204) return null;
  try {
    return (await res.json()) as Envelope<T>;
  } catch {
    throw new ApiClientError('INTERNAL', res.status, null);
  }
}
