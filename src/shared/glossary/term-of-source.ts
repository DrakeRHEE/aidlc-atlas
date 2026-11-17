// U43 fact source -> term id (rules.md BR438.1-BR438.3; reliability-design.md RD-5;
// logical-components.md LC-6): the one fixed table that ties a fact pack source (C55) and a
// briefing evidence row (C50) to a glossary term. The server only: the fact pack puts the id on
// the fact (BR438.1) and the briefing service on the evidence row of its answer (BR438.3). Pure,
// values only. An id the glossary does not hold is left out without an error (BR438.2); the
// "table within the glossary" test makes such a slip visible.
import { GLOSSARY, type TermId } from './glossary.ts';

/**
 * BR438.1: the sources that carry a term (no other source does) - the six rows of the rules
 * table (the plan's "seven" counted one row twice; see the code summary).
 */
export const TERM_OF_SOURCE: ReadonlyMap<string, TermId> = new Map<string, TermId>([
  ['u5.ledger.intentCents', 'cost'],
  ['u5.ledger.spaceTotalCents', 'cost'],
  ['u10.value.leverage', 'leverage'],
  ['u10.value.humanHours', 'leverage'],
  ['u10.value.totalHours', 'leverage'],
  ['u10.value.assurancePct', 'assurance'],
]);

const GLOSSARY_TERM_IDS: ReadonlySet<string> = new Set(GLOSSARY.terms.map((t) => t.termId));

/**
 * The term id of a source, or undefined when the source carries none or its id is not in the
 * glossary (`known`, the glossary's ids by default; tests pass another set, BR438.2).
 */
export function termOf(
  source: string,
  known: ReadonlySet<string> = GLOSSARY_TERM_IDS,
): TermId | undefined {
  const termId = TERM_OF_SOURCE.get(source);
  return termId !== undefined && known.has(termId) ? termId : undefined;
}
