// U35 request body (BR352.2; security-design.md SD-3, SD-4; performance-design.md section 2): the
// body fields, the fixed instructions in the system field and only the pack and the language in
// the data text, the allow-list schema (nothing outside it, also for a schema with extra
// constraints) while the verifier still refuses an output that breaks a removed constraint, the
// three endpoint shapes, the token estimate, and the worst pack's whole body within 40,000
// estimated tokens (the measurement of the NFR design, kept here as a test). Made-up values.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import { buildFactPack } from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import { REAL_MODEL_LIMITS } from '../../../src/server/u11-briefing/briefing/port.ts';
import {
  BRIEFING_INSTRUCTIONS,
  OUTPUT_SCHEMA,
} from '../../../src/server/u11-briefing/briefing/prompt.ts';
import { verifyBriefing } from '../../../src/server/u11-briefing/briefing/verify.ts';
import {
  ANTHROPIC_VERSION,
  bodyOf,
  endpointFor,
  estimateTokens,
  toWireSchema,
} from '../../../src/server/u11-briefing/briefing/wire-request.ts';
import {
  anomalyInput,
  intentPackInput,
  packOf,
  row,
  spacePackInput,
  validOutput,
} from '../../u33-briefing-thread/fixtures/packs.ts';

const KEPT = new Set([
  'type',
  'properties',
  'required',
  'additionalProperties',
  'items',
  'enum',
  'const',
  'anyOf',
  'allOf',
  'description',
  'minItems',
]);

/** Every schema key at every depth (property names are names, not keys). */
function schemaKeys(schema: unknown, out: string[] = []): string[] {
  if (typeof schema !== 'object' || schema === null) return out;
  for (const [key, value] of Object.entries(schema)) {
    out.push(key);
    const nested =
      key === 'properties'
        ? Object.values(value as object)
        : key === 'items'
          ? [value]
          : key === 'anyOf' || key === 'allOf'
            ? (value as unknown[])
            : [];
    for (const s of nested) schemaKeys(s, out);
  }
  return out;
}

const pack = buildFactPack(intentPackInput()).pack;
const call = {
  ...REAL_MODEL_LIMITS,
  modelId: 'global.anthropic.claude-opus-5-5',
  region: 'eu-west-3',
  profileName: 'atlas-made-up-profile',
  instructions: BRIEFING_INSTRUCTIONS,
  pack,
  outputSchema: OUTPUT_SCHEMA,
  lang: 'ko' as const,
};

describe('U35 request body (SD-4)', () => {
  it('fills the five body fields of the table', () => {
    const body = bodyOf(call);
    expect(Object.keys(body).sort()).toEqual(
      ['anthropic_version', 'max_tokens', 'messages', 'output_config', 'system'].sort(),
    );
    expect(body.anthropic_version).toBe(ANTHROPIC_VERSION);
    expect(ANTHROPIC_VERSION).toBe('bedrock-2023-05-31');
    expect(body.max_tokens).toBe(16_000);
    expect(body.output_config.effort).toBe('medium');
    expect(body.output_config.format.type).toBe('json_schema');
  });

  it('puts the fixed instructions in the system field and only lang and pack in the data text', () => {
    const body = bodyOf(call);
    expect(body.system).toBe(BRIEFING_INSTRUCTIONS);
    expect(body.messages).toHaveLength(1);
    const text = body.messages[0]!.content[0]!.text;
    expect(JSON.parse(text)).toEqual({ lang: 'ko', pack });
    expect(text).not.toContain(BRIEFING_INSTRUCTIONS.slice(0, 40));
  });

  it('carries no profile name, Region or model id in the body (SD-4)', () => {
    const json = JSON.stringify(bodyOf(call));
    expect(json).not.toContain('atlas-made-up-profile');
    expect(json).not.toContain('eu-west-3');
    expect(json).not.toContain('claude-opus-5-5');
  });

  it('keeps only allow-listed keys of the output schema', () => {
    const wire = toWireSchema(OUTPUT_SCHEMA);
    expect(schemaKeys(wire).filter((k) => !KEPT.has(k))).toEqual([]);
    expect(schemaKeys(OUTPUT_SCHEMA)).toContain('maxLength');
    expect(JSON.stringify(wire)).not.toMatch(/minLength|maxLength|pattern|uniqueItems|maxItems/);
    // minItems 3 of items is removed, minItems 1 of factIds stays.
    const items = (wire.properties as Record<string, Record<string, unknown>>).items!;
    expect(items.minItems).toBeUndefined();
    expect(JSON.stringify(wire)).toContain('"minItems":1');
  });

  it('removes constraints added later, at every depth, and unsupported values', () => {
    const wire = toWireSchema({
      type: 'object',
      additionalProperties: true,
      properties: {
        n: { type: 'integer', minimum: 1, maximum: 9, format: 'int32' },
        s: {
          anyOf: [
            { type: 'string', pattern: 'x' },
            { const: 'a', description: 'd' },
          ],
        },
        l: { type: 'array', minItems: 2, items: { allOf: [{ type: 'string', maxLength: 3 }] } },
      },
      properties2: 1,
    });
    expect(schemaKeys(wire).filter((k) => !KEPT.has(k))).toEqual([]);
    expect(wire.additionalProperties).toBeUndefined();
    expect(wire).toEqual({
      type: 'object',
      properties: {
        n: { type: 'integer' },
        s: { anyOf: [{ type: 'string' }, { const: 'a', description: 'd' }] },
        l: { type: 'array', items: { allOf: [{ type: 'string' }] } },
      },
    });
    expect(toWireSchema('not a schema')).toEqual({});
    expect(toWireSchema({ properties: 'x', anyOf: 'y' })).toEqual({});
  });

  it('still refuses an output that breaks a removed constraint (BriefingVerifier, SD-4)', () => {
    const facts = packOf([
      [12, 'hours'],
      [3, 'count'],
      [5, 'count'],
    ]);
    expect(verifyBriefing(facts, validOutput()).ok).toBe(true);
    const tooLong = { ...validOutput(), summary: { text: '가'.repeat(201), factIds: ['f-1'] } };
    expect(verifyBriefing(facts, tooLong).ok).toBe(false);
    const tooFew = { ...validOutput(), items: validOutput().items.slice(0, 2) };
    expect(verifyBriefing(facts, tooFew).ok).toBe(false);
  });
});

describe('U35 endpoint and token estimate (SD-3, performance-design.md section 2)', () => {
  it('names the Region default endpoint, .com.cn for the cn- Regions', () => {
    expect(endpointFor('us-east-1')).toBe('https://bedrock-runtime.us-east-1.amazonaws.com');
    expect(endpointFor('ap-northeast-2')).toBe(
      'https://bedrock-runtime.ap-northeast-2.amazonaws.com',
    );
    expect(endpointFor('cn-north-1')).toBe('https://bedrock-runtime.cn-north-1.amazonaws.com.cn');
  });

  it('counts ASCII / 3 and every other character x 1.5, rounded up', () => {
    expect(estimateTokens('')).toBe(0);
    expect(estimateTokens('abc')).toBe(1);
    expect(estimateTokens('abcd')).toBe(2);
    expect(estimateTokens('가')).toBe(2);
    expect(estimateTokens('가나')).toBe(3);
    expect(estimateTokens('ab가')).toBe(3);
  });

  it('keeps the worst pack body (Korean 110-character labels) within 40,000 tokens', () => {
    const longKo = '가'.repeat(110);
    const rows = Array.from({ length: 200 }, (_, i) => ({
      ...row(i + 1, 10 + i),
      label: `${longKo}-${i}`,
    }));
    const anomalies = Array.from({ length: 40 }, (_, i) =>
      anomalyInput(i + 1, { target: { kind: 'intent', label: `${longKo}-${i}` } }),
    );
    const worst = buildFactPack(spacePackInput({ space: { rows }, anomalies })).pack;
    const tokens = estimateTokens(JSON.stringify(bodyOf({ ...call, pack: worst })));
    expect(worst.facts.length).toBeGreaterThan(100);
    expect(tokens).toBeGreaterThan(20_000);
    expect(tokens).toBeLessThanOrEqual(REAL_MODEL_LIMITS.maxInputTokens);
  });
});
