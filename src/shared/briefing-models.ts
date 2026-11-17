// U35 model names (functional-design rules.md BR356.1, Q2 A, Q3 A; nfr-design logical-components.md
// LC-4, scalability-design.md SCD-3, performance-design.md section 3). Pure and import-free: the
// server (the price table, the recipient) and the two lazy web chunks `briefing` and
// `briefing-settings` read the same table, so the names never drift apart; the entry bundle never
// imports this file. A name is for display only - cache keys, logs and the answer's `model` keep
// the id as it is.

/** BR355.1 default model: the global cross-Region inference profile of Claude Opus 5.5. */
export const DEFAULT_MODEL_ID = 'global.anthropic.claude-opus-5-5';

/** The inference profile prefixes a model id may start with (BR355.1). */
export const INFERENCE_PREFIXES = [
  'global',
  'us',
  'eu',
  'apac',
  'jp',
  'au',
  'ca',
  'us-gov',
] as const;

/** One known model: its base id (without a profile prefix) and its display name. */
export interface ModelName {
  readonly baseId: string;
  readonly label: string;
}

/** SCD-3: the name table (at most 20 rows); the first row is the default model's. */
export const MODEL_NAMES: readonly ModelName[] = [
  { baseId: 'anthropic.claude-opus-5-5', label: 'Claude Opus 5.5' },
  { baseId: 'anthropic.claude-opus-5', label: 'Claude Opus 5' },
  { baseId: 'anthropic.claude-opus-4-8', label: 'Claude Opus 4.8' },
  { baseId: 'anthropic.claude-sonnet-5-5', label: 'Claude Sonnet 5.5' },
  { baseId: 'anthropic.claude-sonnet-5', label: 'Claude Sonnet 5' },
  { baseId: 'anthropic.claude-haiku-5-5', label: 'Claude Haiku 5.5' },
  { baseId: 'anthropic.claude-fable-5-1', label: 'Claude Fable 5.1' },
];

const NAME_BY_BASE: ReadonlyMap<string, string> = new Map(
  MODEL_NAMES.map((row) => [row.baseId, row.label]),
);

/** The id without its inference profile prefix (`global.`, `us.`, ...); other ids as they are. */
export function baseModelId(modelId: string): string {
  const dot = modelId.indexOf('.');
  if (dot <= 0) return modelId;
  const prefix = modelId.slice(0, dot);
  const rest = modelId.slice(dot + 1);
  const known = (INFERENCE_PREFIXES as readonly string[]).includes(prefix);
  return known && rest.startsWith('anthropic.') ? rest : modelId;
}

/** BR356.1: the display name of a known id, else the id itself (`fake`, `sample` included). */
export function modelLabel(modelId: string): string {
  return NAME_BY_BASE.get(baseModelId(modelId)) ?? modelId;
}

/** C53 recipient `crossRegion`: a global profile may be processed in another Region. */
export function isGlobalProfile(modelId: string): boolean {
  return modelId.startsWith('global.');
}

/** One suggestion of the settings model field (Q3 A): the global profile id and its name. */
export interface ModelSuggestion {
  readonly value: string;
  readonly label: string;
}

/** Q3 A: the global profiles of the name table, the default first. */
export const MODEL_SUGGESTIONS: readonly ModelSuggestion[] = MODEL_NAMES.map((row) => ({
  value: `global.${row.baseId}`,
  label: row.label,
}));
