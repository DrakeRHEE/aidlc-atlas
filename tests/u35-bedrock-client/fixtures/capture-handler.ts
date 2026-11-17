// U35 request handler of the real SDK tests (security-design.md SD-8 (1)): it takes the place of
// the SDK's HTTP handler (`requestHandler`), so no socket is ever opened. Each request is recorded
// (method, host, path, headers, body text and the abort signal) and answered as told: a success
// body, an error status with its error type header, or a hold that ends only when the signal is
// cut (the timeout tests) or when the test releases it. Every answer body is made up.
import { Readable } from 'node:stream';

export interface CapturedRequest {
  readonly method: string;
  readonly hostname: string;
  readonly path: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
  readonly signal: AbortSignal | undefined;
}

export type Reply =
  | { readonly kind: 'answer'; readonly body: unknown }
  | {
      readonly kind: 'error';
      readonly status: number;
      readonly type: string;
      readonly message: string;
    }
  | { readonly kind: 'hold'; readonly until?: Promise<unknown>; readonly body?: unknown };

interface HandlerRequest {
  readonly method: string;
  readonly hostname: string;
  readonly path: string;
  readonly headers: Record<string, string>;
  readonly body?: unknown;
}

const textOf = (body: unknown): string => {
  if (body === undefined || body === null) return '';
  if (typeof body === 'string') return body;
  if (body instanceof Uint8Array) return new TextDecoder().decode(body);
  return String(body);
};

const responseOf = (status: number, headers: Record<string, string>, body: string) => ({
  response: {
    statusCode: status,
    reason: '',
    headers: { 'content-type': 'application/json', ...headers },
    body: Readable.from([Buffer.from(body, 'utf8')]),
  },
});

/** A made-up Bedrock answer of the Anthropic Messages shape. */
export function modelAnswer(
  output: unknown,
  stopReason = 'end_turn',
  usage = { input_tokens: 8_000, output_tokens: 5_000 },
) {
  return {
    id: 'msg_made_up',
    type: 'message',
    role: 'assistant',
    content: [{ type: 'text', text: typeof output === 'string' ? output : JSON.stringify(output) }],
    stop_reason: stopReason,
    usage,
  };
}

function abortError(): Error {
  return Object.assign(new Error('The operation was aborted'), { name: 'AbortError' });
}

/** A handler that answers each request with the next reply (the last one repeats). */
export function captureHandler(replies: readonly Reply[]) {
  const requests: CapturedRequest[] = [];
  let destroyed = 0;
  const handler = {
    metadata: { handlerProtocol: 'h2' },
    async handle(request: HandlerRequest, options: { abortSignal?: AbortSignal } = {}) {
      requests.push({
        method: request.method,
        hostname: request.hostname,
        path: request.path,
        headers: { ...request.headers },
        body: textOf(request.body),
        signal: options.abortSignal,
      });
      const reply = replies[Math.min(requests.length - 1, replies.length - 1)]!;
      const signal = options.abortSignal;
      if (signal?.aborted) throw abortError();
      if (reply.kind === 'error') {
        return responseOf(
          reply.status,
          { 'x-amzn-errortype': `${reply.type}:http://internal.example.invalid/` },
          JSON.stringify({ message: reply.message }),
        );
      }
      if (reply.kind === 'hold') {
        await new Promise<void>((resolve, reject) => {
          signal?.addEventListener('abort', () => reject(abortError()), { once: true });
          reply.until?.then(() => resolve());
        });
        return responseOf(200, {}, JSON.stringify(reply.body ?? {}));
      }
      return responseOf(200, {}, JSON.stringify(reply.body));
    },
    updateHttpClientConfig() {},
    httpHandlerConfigs() {
      return {};
    },
    destroy() {
      destroyed += 1;
    },
  };
  return {
    handler,
    requests,
    get destroyed() {
      return destroyed;
    },
  };
}
