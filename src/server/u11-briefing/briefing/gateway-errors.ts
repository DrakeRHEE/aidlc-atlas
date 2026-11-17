// U35 result codes of one Bedrock call (functional-design rules.md BR353.1, BR353.2; nfr-design
// security-design.md SD-2, SD-5; logical-components.md LC-6). Pure: no clock, no file system, no
// network. A thrown error gives its name only - the message, the cause and the response body are
// never read; an answer is judged by its stop_reason before its content (a refusal with content
// is still a refusal). Usage numbers are kept only when they are whole numbers.
import type { BriefingFailureCode } from '../../../shared/contracts/index.ts';
import type { BriefingModelUsage } from './port.ts';

/**
 * SD-2: the one error the credentials provider wrapper throws, whatever the provider threw (an
 * SDK chain may throw a plain Error that joins several failures and loses the original name).
 */
export class BriefingCredentialsError extends Error {
  constructor() {
    super('the briefing profile gave no credentials');
    this.name = 'BriefingCredentialsError';
  }
}

/** SD-5: the names that mean the credentials could not be had or were not accepted. */
export const CREDENTIAL_ERROR_NAMES: ReadonlySet<string> = new Set([
  'BriefingCredentialsError',
  'CredentialsProviderError',
  'TokenProviderError',
  'UnrecognizedClientException',
  'InvalidSignatureException',
  'ExpiredTokenException',
  'ExpiredToken',
  'IncompleteSignatureException',
  'MissingAuthenticationTokenException',
]);

/** SD-5: the server said the model timed out. */
export const MODEL_TIMEOUT_NAME = 'ModelTimeoutException';

const SAFE_NAME = /^[A-Za-z][A-Za-z0-9_.]{0,63}$/;

/** BR353.2: the error's name (its `name`, else its class name) when it has the safe shape. */
export function safeErrorName(err: unknown): string | null {
  if (typeof err !== 'object' || err === null) return null;
  const own = (err as { name?: unknown }).name;
  const name = typeof own === 'string' ? own : (err as object).constructor?.name;
  return typeof name === 'string' && SAFE_NAME.test(name) ? name : null;
}

/** SD-5: a thrown error's code; a cut signal is a timeout whatever the name (BR353.1). */
export function codeOfError(err: unknown, aborted: boolean): BriefingFailureCode {
  if (aborted) return 'timeout';
  const name = safeErrorName(err);
  if (name === null) return 'service-error';
  if (CREDENTIAL_ERROR_NAMES.has(name)) return 'credentials';
  if (name === MODEL_TIMEOUT_NAME) return 'timeout';
  return 'service-error';
}

/** SD-5: the stop reasons that mean the service or the model did not answer the content. */
const REFUSAL_STOPS: ReadonlySet<string> = new Set([
  'refusal',
  'guardrail_intervened',
  'content_filtered',
]);

export type ResponseJudgement =
  | {
      readonly ok: true;
      readonly output: unknown;
      readonly usage: BriefingModelUsage;
      readonly stopReason: string;
    }
  | {
      readonly ok: false;
      readonly code: BriefingFailureCode;
      readonly usage?: BriefingModelUsage;
    };

type Plain = Record<string, unknown>;
const isPlain = (v: unknown): v is Plain =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;

/** The answer's usage when both numbers are whole numbers (SD-5). */
export function usageOf(body: unknown): BriefingModelUsage | undefined {
  const usage = isPlain(body) ? body.usage : undefined;
  if (!isPlain(usage) || !isCount(usage.input_tokens) || !isCount(usage.output_tokens)) {
    return undefined;
  }
  return { inputTokens: usage.input_tokens, outputTokens: usage.output_tokens };
}

/** The first text block of the content (a thinking block before it is passed over). */
function firstText(body: Plain): string | null {
  const content = Array.isArray(body.content) ? body.content : [];
  for (const block of content) {
    if (isPlain(block) && block.type === 'text' && typeof block.text === 'string') {
      return block.text;
    }
  }
  return null;
}

const failed = (code: BriefingFailureCode, usage: BriefingModelUsage | undefined) =>
  usage === undefined ? ({ ok: false, code } as const) : ({ ok: false, code, usage } as const);

/**
 * SD-5: the body text of an answer. Not JSON -> invalid-output; refusal, guardrail or filtered
 * -> refusal; end_turn -> the first text block parsed as JSON (none, not JSON, or no usage ->
 * invalid-output); any other stop reason (max_tokens, context window, ...) -> invalid-output.
 */
export function codeOfResponse(text: string): ResponseJudgement {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return { ok: false, code: 'invalid-output' };
  }
  if (!isPlain(body)) return { ok: false, code: 'invalid-output' };
  const usage = usageOf(body);
  const stop = typeof body.stop_reason === 'string' ? body.stop_reason : '';
  if (REFUSAL_STOPS.has(stop)) return failed('refusal', usage);
  if (stop !== 'end_turn') return failed('invalid-output', usage);
  const answer = firstText(body);
  if (answer === null || usage === undefined) return failed('invalid-output', usage);
  try {
    return { ok: true, output: JSON.parse(answer) as unknown, usage, stopReason: stop };
  } catch {
    return failed('invalid-output', usage);
  }
}
