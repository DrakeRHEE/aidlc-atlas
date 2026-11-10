// U23 lead-sentence fragments (FR3; BR214.1-BR214.5). Pure and total: each fragment carries a
// raw value only when its own denominator holds, so the screen can never put an unfounded
// claim into the sentence (FR3.2a). The hold rules are BR214.2 exactly:
//   people: the active people (false when it cannot be worked out, or 0 - review R-08)
//   completed: completed intents (0 -> false)
//   involvement: the human share (elapsed 0 -> false)
//   cost: the period's cost sum (no cost recorded ever -> false)
//   decisions: human decisions (0 -> false)
// The notes are the caveats: a trace rate under 100% never claims "all traceable" (BR214.3)
// and a cost sum with missing information says so (BR214.4). Every fragment may be
// unavailable at once, and that is an answer, not an error (BR214.5).
import type { LeadFacts, LeadFragment } from '../../shared/contracts/index.ts';

export interface Fraction {
  readonly numerator: number;
  readonly denominator: number;
}

export interface LeadInput {
  /** null when the scope gives no people count at all. */
  readonly people: number | null;
  readonly completedIntents: number;
  /** The hero's own window hours (BR214.1: the fixed 8-week window for an organization). */
  readonly involvement: { readonly humanHours: number; readonly totalHours: number };
  readonly cost: {
    readonly cents: number;
    readonly hasCostEver: boolean;
    /** Any unpriced stage or left-out intent in the sum (BR214.4). */
    readonly incomplete: boolean;
  };
  readonly decisions: {
    readonly count: number;
    /** The existing decision trace rate of the same scope; null when its denominator is 0. */
    readonly traceRate: Fraction | null;
  };
}

const fragment = (
  key: LeadFragment['key'],
  available: boolean,
  raw: number,
  note?: LeadFragment['note'],
): LeadFragment => {
  if (!available) return { key, available: false };
  return note === undefined ? { key, available: true, raw } : { key, available: true, raw, note };
};

const isCount = (v: number): boolean => Number.isFinite(v) && v > 0;

/** BR214.3: only a rate of exactly 100% may claim that every decision is traceable. */
const traceNote = (rate: Fraction | null): LeadFragment['note'] =>
  rate !== null && rate.denominator > 0 && rate.numerator >= rate.denominator
    ? 'full-trace'
    : 'partial-trace';

export function leadOf(input: LeadInput): LeadFacts {
  const { humanHours, totalHours } = input.involvement;
  const involvementHolds = Number.isFinite(totalHours) && totalHours > 0;
  // A percentage value 0-100, the unit of Delta.pct and AssuranceItem.pct (BR215.6).
  const involvement = involvementHolds ? (humanHours / totalHours) * 100 : 0;
  const people = input.people;
  return {
    fragments: [
      // Review R-08: no count, or a count of 0, drops the fragment like the other counts -
      // a sentence never says "0 people worked".
      fragment('people', people !== null && isCount(people), people ?? 0),
      fragment('completed', isCount(input.completedIntents), input.completedIntents),
      fragment('involvement', involvementHolds, involvement),
      fragment(
        'cost',
        input.cost.hasCostEver,
        input.cost.cents,
        input.cost.incomplete ? 'cost-caveat' : undefined,
      ),
      fragment(
        'decisions',
        isCount(input.decisions.count),
        input.decisions.count,
        traceNote(input.decisions.traceRate),
      ),
    ],
  };
}
