// U35 real client with the real SDK and an injected handler (BR351-BR353; security-design.md SD-2,
// SD-3, SD-5, SD-8 (3); reliability-design.md RD-1-RD-3, RD-7; AC4.3.1, AC4.3.4, AC4.5.2). The
// made-up AWS environment sets every variable a careless client would follow (environment keys,
// AWS_BEARER_TOKEN_BEDROCK, AWS_PROFILE=default, the endpoint overrides, AWS_REGION, a bearer auth
// preference, five attempts); the requests still go out signed with SigV4 by the settings
// profile, to the settings Region's default host, once. No socket opens: the handler answers in
// memory and the network block is the second layer.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createBedrockPort } from '../../../src/server/u11-briefing/briefing/bedrock-client.ts';
import type { BriefingGenerateInput } from '../../../src/server/u11-briefing/briefing/port.ts';
import { REAL_MODEL_LIMITS } from '../../../src/server/u11-briefing/briefing/port.ts';
import {
  BRIEFING_INSTRUCTIONS,
  OUTPUT_SCHEMA,
} from '../../../src/server/u11-briefing/briefing/prompt.ts';
import { packOf } from '../../u33-briefing-thread/fixtures/packs.ts';
import { FAKE, setUpAwsEnv, type AwsEnv } from '../fixtures/aws-env.ts';
import { captureHandler, modelAnswer, type Reply } from '../fixtures/capture-handler.ts';

const SAMPLE = 'SAMPLE-RECORD-TEXT-7f3a';
const OUTPUT = { summary: { text: 'x', factIds: ['f-1'] } };
/** An answer cut at the output limit (OD-2: outputTokens equals the limit). */
const CUT_USAGE = { input_tokens: 9, output_tokens: 16_000 };

let env: AwsEnv;
beforeEach(() => {
  env = setUpAwsEnv();
});
afterEach(() => env.restore());

function input(overrides: Partial<BriefingGenerateInput> = {}): BriefingGenerateInput {
  return {
    ...REAL_MODEL_LIMITS,
    modelId: 'global.anthropic.claude-opus-5-5',
    region: 'eu-west-3',
    profileName: FAKE.profile,
    instructions: BRIEFING_INSTRUCTIONS,
    pack: packOf([[12, 'hours']]),
    outputSchema: OUTPUT_SCHEMA,
    lang: 'ko',
    signal: new AbortController().signal,
    ...overrides,
  };
}

function portWith(replies: readonly Reply[]) {
  const capture = captureHandler(replies);
  const port = createBedrockPort({ requestHandler: capture.handler });
  return { port, capture };
}

const ok = (body = modelAnswer(OUTPUT)): Reply => ({ kind: 'answer', body });
const error = (status: number, type: string, message = `${SAMPLE} said no`): Reply => ({
  kind: 'error',
  status,
  type,
  message,
});

describe('U35 real client: signing, profile and host (BR351.1, SD-2, SD-3)', () => {
  it('signs with SigV4 by the settings profile, no bearer, to the settings Region host', async () => {
    const { port, capture } = portWith([ok()]);
    const result = await port.generate(input());
    expect(result).toEqual({
      ok: true,
      output: OUTPUT,
      usage: { inputTokens: 8_000, outputTokens: 5_000 },
      stopReason: 'end_turn',
    });
    expect(capture.requests).toHaveLength(1);
    const [request] = capture.requests;
    const auth = request!.headers.authorization ?? '';
    expect(auth.startsWith('AWS4-HMAC-SHA256 ')).toBe(true);
    expect(auth).toContain(`Credential=${FAKE.profileKeyId}/`);
    expect(auth).toContain('/eu-west-3/bedrock/aws4_request');
    expect(JSON.stringify(request!.headers)).not.toMatch(/Bearer|ABSK/);
    for (const decoy of [FAKE.envKeyId, FAKE.defaultKeyId, FAKE.bearer]) {
      expect(JSON.stringify(request)).not.toContain(decoy);
    }
    expect(request!.hostname).toBe('bedrock-runtime.eu-west-3.amazonaws.com');
    expect(request!.path).toBe(
      `/model/${encodeURIComponent('global.anthropic.claude-opus-5-5')}/invoke`,
    );
    port.close();
  });

  it('sends the SD-4 body with the instructions in system and the pack in the data text', async () => {
    const { port, capture } = portWith([ok()]);
    await port.generate(input());
    const body = JSON.parse(capture.requests[0]!.body) as Record<string, unknown>;
    expect(body.anthropic_version).toBe('bedrock-2023-05-31');
    expect(body.system).toBe(BRIEFING_INSTRUCTIONS);
    expect(body.max_tokens).toBe(16_000);
    expect(body.output_config).toMatchObject({ effort: 'medium' });
    expect(capture.requests[0]!.body).not.toContain(FAKE.profile);
    port.close();
  });

  it('never calls the SDK for an empty profile (BR351.2)', async () => {
    const { port, capture } = portWith([ok()]);
    expect(await port.generate(input({ profileName: '' }))).toEqual({
      ok: false,
      code: 'credentials',
      errorName: null,
    });
    expect(capture.requests).toHaveLength(0);
    expect(port.clientsMade).toBe(0);
  });

  it('answers credentials for a missing profile with a bearer token set, without a request', async () => {
    const { port, capture } = portWith([ok()]);
    const result = await port.generate(input({ profileName: 'atlas-missing' }));
    expect(result).toEqual({
      ok: false,
      code: 'credentials',
      errorName: 'BriefingCredentialsError',
    });
    expect(capture.requests).toHaveLength(0);
    port.close();
  });

  it('answers credentials when the provider throws like an expired SSO session', async () => {
    const capture = captureHandler([ok()]);
    const port = createBedrockPort({
      requestHandler: capture.handler,
      credentialsFor: () => async () => {
        throw Object.assign(new Error(`${SAMPLE} The SSO session has expired`), {
          name: 'TokenProviderError',
        });
      },
    });
    const result = await port.generate(input());
    expect(result).toEqual({
      ok: false,
      code: 'credentials',
      errorName: 'BriefingCredentialsError',
    });
    expect(capture.requests).toHaveLength(0);
    expect(JSON.stringify(result)).not.toContain(SAMPLE);
    port.close();
  });
});

describe('U35 real client: one send, signals and names (RD-2, RD-3, SD-5)', () => {
  it('sends once on 429 and answers service-error (maxAttempts 1, AWS_MAX_ATTEMPTS ignored)', async () => {
    const { port, capture } = portWith([error(429, 'ThrottlingException'), ok()]);
    expect(await port.generate(input())).toEqual({
      ok: false,
      code: 'service-error',
      errorName: 'ThrottlingException',
    });
    expect(capture.requests).toHaveLength(1);
    port.close();
  });

  it('answers timeout when timeoutMs runs out and cuts the handler signal', async () => {
    const { port, capture } = portWith([{ kind: 'hold' }]);
    const result = await port.generate(input({ timeoutMs: 20 }));
    expect(result.ok === false && result.code).toBe('timeout');
    expect(capture.requests[0]!.signal?.aborted).toBe(true);
    port.close();
  });

  it("answers timeout when the service's own signal is cut", async () => {
    const { port, capture } = portWith([{ kind: 'hold' }]);
    const controller = new AbortController();
    const running = port.generate(input({ signal: controller.signal }));
    await new Promise((resolve) => setTimeout(resolve, 10));
    controller.abort();
    const result = await running;
    expect(result.ok === false && result.code).toBe('timeout');
    expect(capture.requests[0]!.signal?.aborted).toBe(true);
    port.close();
  });

  it('maps the error type names of the server to the codes of the table', async () => {
    const cases: Array<[number, string, string]> = [
      [403, 'UnrecognizedClientException', 'credentials'],
      [403, 'ExpiredTokenException', 'credentials'],
      [403, 'AccessDeniedException', 'service-error'],
      [408, 'ModelTimeoutException', 'timeout'],
      [404, 'ResourceNotFoundException', 'service-error'],
      [400, 'ValidationException', 'service-error'],
      [503, 'ServiceUnavailableException', 'service-error'],
      [500, 'SomethingNewException', 'service-error'],
    ];
    for (const [status, type, code] of cases) {
      const { port } = portWith([error(status, type)]);
      const result = await port.generate(input());
      expect([type, result.ok === false && result.code]).toEqual([type, code]);
      expect(result.ok === false && result.errorName).toBe(type);
      port.close();
    }
  });

  it('judges the stop reason before the content (refusal, max_tokens, end_turn without JSON)', async () => {
    const cases: Array<[Reply, string]> = [
      [ok(modelAnswer(OUTPUT, 'refusal')), 'refusal'],
      [ok(modelAnswer(OUTPUT, 'guardrail_intervened')), 'refusal'],
      [ok(modelAnswer(OUTPUT, 'max_tokens', CUT_USAGE)), 'invalid-output'],
      [ok(modelAnswer(`not json ${SAMPLE}`)), 'invalid-output'],
    ];
    for (const [reply, code] of cases) {
      const { port } = portWith([reply]);
      const result = await port.generate(input());
      expect(result).toMatchObject({ ok: false, code, errorName: null });
      expect(JSON.stringify(result)).not.toContain(SAMPLE);
      port.close();
    }
    const { port } = portWith([ok(modelAnswer(OUTPUT, 'max_tokens', CUT_USAGE))]);
    expect(await port.generate(input())).toEqual({
      ok: false,
      code: 'invalid-output',
      errorName: null,
      usage: { inputTokens: 9, outputTokens: 16_000 },
    });
    port.close();
  });

  it('keeps no message, sample or unsafe name of an error in the result (BR353.2, AC4.5.2)', async () => {
    for (const type of ['ValidationException', `Bad${SAMPLE}`]) {
      const { port } = portWith([error(400, type, `${SAMPLE} in the message`)]);
      const result = await port.generate(input());
      expect(JSON.stringify(result)).not.toContain(SAMPLE);
      expect(result).toMatchObject({ ok: false, code: 'service-error' });
      port.close();
    }
  });
});

describe('U35 real client: client slots (RD-7, SCD-1)', () => {
  it('uses one client per profile and Region and retires the old one on a key change', async () => {
    const { port, capture } = portWith([ok()]);
    await port.generate(input());
    await port.generate(input());
    expect(port.clientsMade).toBe(1);
    await port.generate(input({ region: 'us-east-1' }));
    expect(port.clientsMade).toBe(2);
    expect(capture.destroyed).toBe(1);
    expect(capture.requests[2]!.hostname).toBe('bedrock-runtime.us-east-1.amazonaws.com');
    port.close();
    expect(capture.destroyed).toBe(2);
  });

  it('lets A finish while B fails on credentials, and destroys the client after A only', async () => {
    let release: () => void = () => undefined;
    const until = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { port, capture } = portWith([
      { kind: 'hold', until, body: modelAnswer(OUTPUT) },
      error(403, 'UnrecognizedClientException'),
    ]);
    const a = port.generate(input());
    await new Promise((resolve) => setTimeout(resolve, 10));
    const b = await port.generate(input());
    expect(b).toMatchObject({ ok: false, code: 'credentials' });
    expect(capture.destroyed).toBe(0);
    release();
    expect(await a).toMatchObject({ ok: true });
    expect(capture.destroyed).toBe(1);
    // The next call makes a new client (the files are read again).
    await port.generate(input());
    expect(port.clientsMade).toBe(2);
    port.close();
  });

  it('describes the recipient: crossRegion for a global profile only (C53)', async () => {
    const { port } = portWith([ok()]);
    const base = { profileName: FAKE.profile, region: 'eu-west-3' };
    const of = (modelId: string) => port.describeRecipient({ ...base, modelId });
    expect(await of('global.anthropic.claude-opus-5-5')).toEqual({ crossRegion: true });
    expect(await of('eu.anthropic.claude-opus-5-5')).toEqual({ crossRegion: false });
  });
});
