// U35 result codes (BR353.1, BR353.2; security-design.md SD-2, SD-5; AC3.6.1, AC4.5.2): every row of
// the name table and an unknown name, a cut signal before any name, the stop reason table (the
// guardrail and filter stops are refusals; the output limit and the context window are invalid
// output), a body that is not JSON, an answer without a text block, and the safe name shape. The
// error texts hold a made-up record-like sample that must never come out.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import {
  BriefingCredentialsError,
  codeOfError,
  codeOfResponse,
  CREDENTIAL_ERROR_NAMES,
  safeErrorName,
  usageOf,
} from '../../../src/server/u11-briefing/briefing/gateway-errors.ts';

const SAMPLE = 'SAMPLE-RECORD-TEXT-7f3a';
const named = (name: string): Error => Object.assign(new Error(`${SAMPLE} failed`), { name });
const answer = (body: Record<string, unknown>) =>
  JSON.stringify({ usage: { input_tokens: 10, output_tokens: 20 }, ...body });
const textBlock = (text: string) => ({ type: 'text', text });

describe('U35 error names (SD-5)', () => {
  it('maps every credentials name of the table to credentials', () => {
    expect(CREDENTIAL_ERROR_NAMES.size).toBe(9);
    for (const name of CREDENTIAL_ERROR_NAMES) {
      expect(codeOfError(named(name), false)).toBe('credentials');
    }
    expect(codeOfError(new BriefingCredentialsError(), false)).toBe('credentials');
  });

  it('maps the model timeout name to timeout and the service names to service-error', () => {
    expect(codeOfError(named('ModelTimeoutException'), false)).toBe('timeout');
    for (const name of [
      'AccessDeniedException',
      'ThrottlingException',
      'ServiceQuotaExceededException',
      'ResourceNotFoundException',
      'ValidationException',
      'ModelNotReadyException',
      'ModelErrorException',
      'InternalServerException',
      'ServiceUnavailableException',
      'SomethingNewException',
    ]) {
      expect(codeOfError(named(name), false)).toBe('service-error');
    }
  });

  it('answers timeout for a cut signal whatever the name (BR353.1)', () => {
    expect(codeOfError(named('AbortError'), true)).toBe('timeout');
    expect(codeOfError(named('CredentialsProviderError'), true)).toBe('timeout');
    expect(codeOfError(named('AbortError'), false)).toBe('service-error');
  });

  it('treats a thrown string, null and a nameless object as service-error', () => {
    expect(codeOfError(SAMPLE, false)).toBe('service-error');
    expect(codeOfError(null, false)).toBe('service-error');
    expect(codeOfError(Object.create(null) as object, false)).toBe('service-error');
  });

  it('keeps the BriefingCredentialsError message fixed (no provider text)', () => {
    const err = new BriefingCredentialsError();
    expect(err.name).toBe('BriefingCredentialsError');
    expect(err.message).not.toContain(SAMPLE);
  });
});

describe('U35 safe error name (BR353.2)', () => {
  it('returns the name of the safe shape and the class name when there is no own name', () => {
    expect(safeErrorName(named('ThrottlingException'))).toBe('ThrottlingException');
    class OddError {}
    expect(safeErrorName(new OddError())).toBe('OddError');
    expect(safeErrorName(named('a.b_C1'))).toBe('a.b_C1');
  });

  it('refuses a name with a space, a sample, 65 characters or a wrong first character', () => {
    expect(safeErrorName(named(`Bad ${SAMPLE}`))).toBeNull();
    expect(safeErrorName(named('A'.repeat(65)))).toBeNull();
    expect(safeErrorName(named('A'.repeat(64)))).toBe('A'.repeat(64));
    expect(safeErrorName(named('1Error'))).toBeNull();
    expect(safeErrorName(named('com.x#Err'))).toBeNull();
    expect(safeErrorName('ThrottlingException')).toBeNull();
    expect(safeErrorName({ name: 7 })).toBe('Object');
  });
});

describe('U35 answer judgement (SD-5 stop_reason table)', () => {
  it('reads end_turn with JSON in the first text block as ok, after a thinking block', () => {
    const output = { verdict: 'watch' };
    const result = codeOfResponse(
      answer({
        stop_reason: 'end_turn',
        content: [{ type: 'thinking', thinking: 'x' }, textBlock(JSON.stringify(output))],
      }),
    );
    expect(result).toEqual({
      ok: true,
      output,
      usage: { inputTokens: 10, outputTokens: 20 },
      stopReason: 'end_turn',
    });
  });

  it('answers refusal for refusal, guardrail and filtered stops even with content', () => {
    for (const stop of ['refusal', 'guardrail_intervened', 'content_filtered']) {
      expect(codeOfResponse(answer({ stop_reason: stop, content: [textBlock('{}')] }))).toEqual({
        ok: false,
        code: 'refusal',
        usage: { inputTokens: 10, outputTokens: 20 },
      });
    }
  });

  it('answers invalid-output for the output limit, the context window and other stops', () => {
    for (const stop of ['max_tokens', 'model_context_window_exceeded', 'stop_sequence', 7]) {
      const result = codeOfResponse(answer({ stop_reason: stop, content: [textBlock('{}')] }));
      expect(result.ok === false && result.code).toBe('invalid-output');
    }
  });

  it('answers invalid-output for a body that is not JSON, no text block, text that is not JSON', () => {
    expect(codeOfResponse(`<html>${SAMPLE}</html>`)).toEqual({ ok: false, code: 'invalid-output' });
    expect(codeOfResponse('[1,2]')).toEqual({ ok: false, code: 'invalid-output' });
    expect(codeOfResponse(answer({ stop_reason: 'end_turn', content: [] }))).toMatchObject({
      ok: false,
      code: 'invalid-output',
    });
    expect(
      codeOfResponse(answer({ stop_reason: 'end_turn', content: [textBlock(SAMPLE)] })),
    ).toMatchObject({ ok: false, code: 'invalid-output' });
    expect(
      codeOfResponse(JSON.stringify({ stop_reason: 'end_turn', content: [textBlock('{}')] })),
    ).toEqual({ ok: false, code: 'invalid-output' });
  });

  it('keeps usage only when both numbers are whole numbers', () => {
    expect(usageOf({ usage: { input_tokens: 1, output_tokens: 2 } })).toEqual({
      inputTokens: 1,
      outputTokens: 2,
    });
    expect(usageOf({ usage: { input_tokens: 1.5, output_tokens: 2 } })).toBeUndefined();
    expect(usageOf({ usage: { input_tokens: '1', output_tokens: 2 } })).toBeUndefined();
    expect(usageOf({})).toBeUndefined();
    expect(usageOf(null)).toBeUndefined();
  });
});
