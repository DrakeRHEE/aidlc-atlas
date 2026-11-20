// U33 BriefingVerifier (C56; rules.md BR332-BR334). Pure: no clock, no file system, no network.
//   1. shape (BR332.1, BR332.2): exactly the five fields, a known verdict, items 3-5, anomaly
//      notes 0-5, next decisions 0-3, and every sentence exactly { text 1-200 characters,
//      factIds at most 6 distinct f-<n> }. Anything else - an unknown field too - makes the whole
//      output invalid-output; nothing of it is used. Build and Test loop-back 2: the result names
//      the one rule it broke first (SHAPE_RULES) for the job-done log line.
//   2. sentences (BR333.1, BR333.2): kept only when they cite at least one fact, every cited id is
//      in the pack, and every number in the text matches a cited value (numbers.ts). An empty
//      factIds list is a dropped sentence, not a shape error (the "no evidence" case of BR333.1);
//      the model's JSON schema still asks for at least one.
//   3. result (BR334): the dropped count over the five parts, summary null when it was dropped,
//      allDropped when nothing is left. Each kept sentence carries its facts' { factId, label,
//      value, unit, source } as they were.
import {
  BRIEFING_VERDICTS,
  OUTPUT_LIMITS,
  type BriefingEvidence,
  type BriefingVerdict,
  type Fact,
  type FactPack,
  type OutputSentence,
} from '../../../shared/contracts/index.ts';
import { sentenceNumbersMatch } from './numbers.ts';
import { pseudonymMaskLabels } from './privacy.ts';

export interface VerifiedSentence {
  readonly text: string;
  readonly factIds: readonly string[];
  readonly evidence: readonly BriefingEvidence[];
}

export interface VerifiedBriefing {
  readonly summary: VerifiedSentence | null;
  readonly verdict: BriefingVerdict;
  readonly items: readonly VerifiedSentence[];
  readonly anomalyNotes: readonly VerifiedSentence[];
  readonly nextDecisions: readonly VerifiedSentence[];
  readonly droppedCount: number;
  readonly allDropped: boolean;
}

/**
 * Build and Test loop-back 2: the one shape rule an invalid output broke first, in checking
 * order. Only the name leaves this file (the job-done log line) - never a text, value or id.
 *   keys            the output is not a plain object with exactly the five fields, or a sentence
 *                   is not a plain object with exactly text and factIds
 *   verdict         the verdict is not one of BRIEFING_VERDICTS
 *   summary         the summary is not an object at all (a string, an array, null)
 *   text-length     a text is not a string of 1 to OUTPUT_LIMITS.textMax code points
 *   fact-ids        factIds is not a list of at most OUTPUT_LIMITS.factIdsMax distinct f-<n>
 *   items-count     items is not a list within OUTPUT_LIMITS.items
 *   notes-count     anomalyNotes is not a list within OUTPUT_LIMITS.anomalyNotes
 *   decisions-count nextDecisions is not a list within OUTPUT_LIMITS.nextDecisions
 */
export const SHAPE_RULES = [
  'keys',
  'verdict',
  'summary',
  'text-length',
  'fact-ids',
  'items-count',
  'notes-count',
  'decisions-count',
] as const;
export type ShapeRule = (typeof SHAPE_RULES)[number];

export type VerifyResult =
  | { readonly ok: true; readonly briefing: VerifiedBriefing }
  | { readonly ok: false; readonly code: 'invalid-output'; readonly shape: ShapeRule };

const OUTPUT_FIELDS = ['summary', 'verdict', 'items', 'anomalyNotes', 'nextDecisions'] as const;
const SENTENCE_FIELDS = ['text', 'factIds'] as const;
const FACT_ID = /^f-[1-9]\d*$/;
const VERDICTS: ReadonlySet<string> = new Set(BRIEFING_VERDICTS);

type Plain = Record<string, unknown>;

const isPlain = (value: unknown): value is Plain =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A plain object with exactly the given keys (no more, no less). */
function hasExactKeys(value: unknown, keys: readonly string[]): value is Plain {
  if (!isPlain(value)) return false;
  const own = Object.keys(value);
  return own.length === keys.length && keys.every((k) => Object.hasOwn(value, k));
}

const codePoints = (text: string): number => Array.from(text).length;

function isFactIdList(factIds: unknown): boolean {
  if (!Array.isArray(factIds) || factIds.length > OUTPUT_LIMITS.factIdsMax) return false;
  if (!factIds.every((id) => typeof id === 'string' && FACT_ID.test(id))) return false;
  return new Set(factIds).size === factIds.length;
}

/** The rule a sentence breaks, or null when it is exactly { text, factIds } within the limits. */
function sentenceRule(value: unknown): ShapeRule | null {
  if (!hasExactKeys(value, SENTENCE_FIELDS)) return 'keys';
  const { text, factIds } = value;
  if (typeof text !== 'string') return 'text-length';
  const length = codePoints(text);
  if (length < 1 || length > OUTPUT_LIMITS.textMax) return 'text-length';
  return isFactIdList(factIds) ? null : 'fact-ids';
}

/** The count rule of a list when it is not a list within its range, else its first sentence's. */
function listRule(
  value: unknown,
  range: readonly [number, number],
  count: ShapeRule,
): ShapeRule | null {
  if (!Array.isArray(value) || value.length < range[0] || value.length > range[1]) return count;
  for (const sentence of value) {
    const rule = sentenceRule(sentence);
    if (rule !== null) return rule;
  }
  return null;
}

interface ShapedOutput {
  readonly summary: OutputSentence;
  readonly verdict: BriefingVerdict;
  readonly items: readonly OutputSentence[];
  readonly anomalyNotes: readonly OutputSentence[];
  readonly nextDecisions: readonly OutputSentence[];
}

export type ShapeCheck =
  | { readonly ok: true; readonly output: ShapedOutput }
  | { readonly ok: false; readonly rule: ShapeRule };

/** The first rule of SHAPE_RULES the output breaks, or null when its shape is exactly C56. */
function outputRule(output: unknown): ShapeRule | null {
  if (!hasExactKeys(output, OUTPUT_FIELDS)) return 'keys';
  if (typeof output.verdict !== 'string' || !VERDICTS.has(output.verdict)) return 'verdict';
  if (!isPlain(output.summary)) return 'summary';
  return (
    sentenceRule(output.summary) ??
    listRule(output.items, OUTPUT_LIMITS.items, 'items-count') ??
    listRule(output.anomalyNotes, OUTPUT_LIMITS.anomalyNotes, 'notes-count') ??
    listRule(output.nextDecisions, OUTPUT_LIMITS.nextDecisions, 'decisions-count')
  );
}

/** BR332: the output when its shape is exactly C56, else the one rule it broke first. */
export function checkShape(output: unknown): ShapeCheck {
  const rule = outputRule(output);
  return rule === null ? { ok: true, output: output as ShapedOutput } : { ok: false, rule };
}

/**
 * The labels a sentence may name without them being numbers (masked before extraction). U34
 * (BR348.1): plus '사람 N', 'Person N' and 'person N' of every pseudonym in the pack, so the N
 * of a pseudonym is never read as a number; a number outside the table stays a number.
 */
export function labelsOf(pack: FactPack): string[] {
  const labels = new Set<string>([pack.scope.label]);
  for (const f of pack.facts) labels.add(f.subject.label);
  for (const masked of pseudonymMaskLabels(pack)) labels.add(masked);
  return [...labels];
}

const evidenceOf = (fact: Fact): BriefingEvidence => ({
  factId: fact.id,
  label: fact.subject.label,
  value: fact.value,
  unit: fact.unit,
  source: fact.source,
});

/** BR333.1, BR333.2: the kept sentence with its evidence, or null when it is dropped. */
export function verifySentence(
  sentence: OutputSentence,
  facts: ReadonlyMap<string, Fact>,
  labels: readonly string[],
): VerifiedSentence | null {
  if (sentence.factIds.length === 0) return null;
  const cited: Fact[] = [];
  for (const id of sentence.factIds) {
    const fact = facts.get(id);
    if (fact === undefined) return null;
    cited.push(fact);
  }
  if (!sentenceNumbersMatch(sentence.text, cited, labels)) return null;
  return { text: sentence.text, factIds: [...sentence.factIds], evidence: cited.map(evidenceOf) };
}

/**
 * C56 -> VerifiedBriefing, or invalid-output for a shape that is not C56 with the one rule it
 * broke (BR332: any broken rule still refuses the whole output).
 */
export function verifyBriefing(pack: FactPack, output: unknown): VerifyResult {
  const check = checkShape(output);
  if (!check.ok) return { ok: false, code: 'invalid-output', shape: check.rule };
  const shaped = check.output;
  const facts = new Map(pack.facts.map((f) => [f.id, f]));
  const labels = labelsOf(pack);
  let dropped = 0;
  const keep = (sentences: readonly OutputSentence[]): VerifiedSentence[] => {
    const kept: VerifiedSentence[] = [];
    for (const s of sentences) {
      const verified = verifySentence(s, facts, labels);
      if (verified === null) dropped += 1;
      else kept.push(verified);
    }
    return kept;
  };
  const [summary = null] = keep([shaped.summary]);
  const items = keep(shaped.items);
  const anomalyNotes = keep(shaped.anomalyNotes);
  const nextDecisions = keep(shaped.nextDecisions);
  const left =
    (summary === null ? 0 : 1) + items.length + anomalyNotes.length + nextDecisions.length;
  return {
    ok: true,
    briefing: {
      summary,
      verdict: shaped.verdict,
      items,
      anomalyNotes,
      nextDecisions,
      droppedCount: dropped,
      allDropped: left === 0,
    },
  };
}
