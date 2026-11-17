// U35 model prices and the estimated cost (functional-design rules.md BR354.1; nfr-design
// performance-design.md section 3, scalability-design.md SCD-3; logical-components.md LC-5).
// Pure: no clock, no file system, no network. The table holds one row per base id (Anthropic
// "Pricing", base rates); a regional or geographic profile prefix costs 1.1 times as much, the
// global profile and an id without a prefix the base rate. The screen always says "estimated":
// Bedrock's own bill may differ. The sum is integer arithmetic in tenths of a millionth of a
// cent, rounded up to whole cents only at the end, so floating point never moves the rounding.
import { baseModelId } from '../../../shared/briefing-models.ts';
import type { BriefingModelUsage } from './port.ts';

/** The day the table was checked against its source. */
export const PRICES_AS_OF = '2026-11-17';

/** One row: USD per million tokens (input, output). */
export interface ModelPrice {
  readonly baseId: string;
  readonly inputUsdPerMillion: number;
  readonly outputUsdPerMillion: number;
}

/** SCD-3: at most 20 rows (seven now). */
export const MODEL_PRICES: readonly ModelPrice[] = [
  { baseId: 'anthropic.claude-opus-5-5', inputUsdPerMillion: 4, outputUsdPerMillion: 20 },
  { baseId: 'anthropic.claude-opus-5', inputUsdPerMillion: 5, outputUsdPerMillion: 25 },
  { baseId: 'anthropic.claude-opus-4-8', inputUsdPerMillion: 5, outputUsdPerMillion: 25 },
  { baseId: 'anthropic.claude-sonnet-5-5', inputUsdPerMillion: 2, outputUsdPerMillion: 10 },
  { baseId: 'anthropic.claude-sonnet-5', inputUsdPerMillion: 2, outputUsdPerMillion: 10 },
  { baseId: 'anthropic.claude-haiku-5-5', inputUsdPerMillion: 0.1, outputUsdPerMillion: 0.5 },
  { baseId: 'anthropic.claude-fable-5-1', inputUsdPerMillion: 10, outputUsdPerMillion: 50 },
];

/**
 * USD per million tokens is cents x 100 per million tokens, so one row's rate is a whole number
 * of millionths of a cent per token ($0.10 -> 10, $4 -> 400).
 */
const microCentsPerToken = (usdPerMillion: number): number => Math.round(usdPerMillion * 100);

const PRICE_BY_BASE: ReadonlyMap<string, { readonly input: number; readonly output: number }> =
  new Map(
    MODEL_PRICES.map((row) => [
      row.baseId,
      {
        input: microCentsPerToken(row.inputUsdPerMillion),
        output: microCentsPerToken(row.outputUsdPerMillion),
      },
    ]),
  );

/** The profile prefixes with the 10 percent premium (regional and multi-Region endpoints). */
const PREMIUM_PREFIXES: ReadonlySet<string> = new Set([
  'us',
  'eu',
  'apac',
  'jp',
  'au',
  'ca',
  'us-gov',
]);

/** Tenths of the base rate: 11 for a regional profile, 10 for global or no prefix. */
function tenthsOf(modelId: string): number {
  const base = baseModelId(modelId);
  if (base === modelId) return 10;
  const prefix = modelId.slice(0, modelId.length - base.length - 1);
  return PREMIUM_PREFIXES.has(prefix) ? 11 : 10;
}

/** The rates of an id: the id itself first, then its base id (BR354.1); null when unknown. */
function ratesOf(modelId: string) {
  return PRICE_BY_BASE.get(modelId) ?? PRICE_BY_BASE.get(baseModelId(modelId)) ?? null;
}

const isCount = (n: number): boolean => Number.isSafeInteger(n) && n >= 0;
const TENTH_MICRO_CENTS_PER_CENT = 10_000_000;

/**
 * BR354.1: input tokens x input rate + output tokens x output rate, rounded up to whole cents
 * (at least 1 cent when above 0, 0 for no tokens); null when the price is unknown.
 */
export function estimateCostCents(usage: BriefingModelUsage, modelId: string): number | null {
  const rates = ratesOf(modelId);
  if (rates === null || !isCount(usage.inputTokens) || !isCount(usage.outputTokens)) return null;
  const microCents = usage.inputTokens * rates.input + usage.outputTokens * rates.output;
  const tenthMicroCents = microCents * tenthsOf(modelId);
  if (!Number.isSafeInteger(tenthMicroCents)) return null;
  // One cent is 1,000,000 millionths, so 10,000,000 tenths of a millionth; whole-number ceiling.
  const rest = tenthMicroCents % TENTH_MICRO_CENTS_PER_CENT;
  return (tenthMicroCents - rest) / TENTH_MICRO_CENTS_PER_CENT + (rest > 0 ? 1 : 0);
}
