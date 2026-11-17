// U35 request body of one Bedrock InvokeModel call (functional-design rules.md BR352.2; nfr-design
// security-design.md SD-3, SD-4, performance-design.md sections 1-2; logical-components.md LC-3).
// Pure: no clock, no file system, no network. The fixed instructions go into the system field
// and the pack with the language into the one user text, as JSON - never mixed (AC2.2.4). The
// profile name, paths and the Region are not in the body (the Region is only in the host).
import type { BriefingLang, FactPack } from '../../../shared/contracts/index.ts';

/** SD-4: the InvokeModel body value of the Anthropic Messages shape on Bedrock. */
export const ANTHROPIC_VERSION = 'bedrock-2023-05-31';

export interface WireInput {
  readonly instructions: string;
  readonly pack: FactPack;
  readonly lang: BriefingLang;
  readonly outputSchema: object;
  readonly effort: string;
  readonly maxOutputTokens: number;
}

/**
 * SD-4: the schema keys structured output supports. Numerical, string and complex array
 * constraints are not supported; BriefingVerifier (U33) still checks what is left out.
 */
const KEPT_KEYS: ReadonlySet<string> = new Set([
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

type Schema = Record<string, unknown>;

const isObject = (value: unknown): value is Schema =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** One kept key's value: nested schemas are cleaned too; null drops the key. */
function keptValue(key: string, value: unknown): unknown {
  switch (key) {
    case 'properties':
      return isObject(value)
        ? Object.fromEntries(Object.entries(value).map(([name, s]) => [name, toWireSchema(s)]))
        : null;
    case 'items':
      return toWireSchema(value);
    case 'anyOf':
    case 'allOf':
      return Array.isArray(value) ? value.map((s) => toWireSchema(s)) : null;
    case 'additionalProperties':
      return value === false ? false : null;
    case 'minItems':
      return value === 0 || value === 1 ? value : null;
    default:
      return value;
  }
}

/** SD-4 (allow list): only the supported keys stay, at every depth; anything else is removed. */
export function toWireSchema(schema: unknown): Schema {
  if (!isObject(schema)) return {};
  const out: Schema = {};
  for (const [key, value] of Object.entries(schema)) {
    if (!KEPT_KEYS.has(key)) continue;
    const kept = keptValue(key, value);
    if (kept !== null) out[key] = kept;
  }
  return out;
}

/** The one user text: the pack and the language as JSON (the data area). */
export function dataTextOf(pack: FactPack, lang: BriefingLang): string {
  return JSON.stringify({ lang, pack });
}

/** SD-4 table: the InvokeModel JSON body. */
export function bodyOf(input: WireInput) {
  return {
    anthropic_version: ANTHROPIC_VERSION,
    max_tokens: input.maxOutputTokens,
    system: input.instructions,
    messages: [
      {
        role: 'user',
        content: [{ type: 'text', text: dataTextOf(input.pack, input.lang) }],
      },
    ],
    output_config: {
      effort: input.effort,
      format: { type: 'json_schema', schema: toWireSchema(input.outputSchema) },
    },
  };
}

/** SD-3: the Region's default Bedrock runtime endpoint (`cn-` Regions use .amazonaws.com.cn). */
export function endpointFor(region: string): string {
  const domain = region.startsWith('cn-') ? 'amazonaws.com.cn' : 'amazonaws.com';
  return `https://bedrock-runtime.${region}.${domain}`;
}

/**
 * performance-design.md section 2: a cautious token estimate - ASCII characters / 3 plus every
 * other character x 1.5, rounded up (Korean is 1-1.5 tokens a character, JSON 3-4 a token).
 */
export function estimateTokens(text: string): number {
  let ascii = 0;
  let other = 0;
  for (const ch of text) {
    if (ch.codePointAt(0)! < 0x80) ascii += 1;
    else other += 1;
  }
  return Math.ceil(ascii / 3 + other * 1.5);
}
