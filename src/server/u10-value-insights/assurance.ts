// U23 governance assurance (FR4; BR215.1-BR215.6). Pure and total, one pass over the events.
// The four items, and where each comes from:
//   (1) decision-trace   - the hero's own trace rate, passed in; no new judgement (BR215.1).
//   (2) named-approver   - denominator: gate approvals a PERSON made (kind approved, letter A,
//       subkind gate, actorKind human); an autonomous approval is not a person's approval and
//       stays out. Numerator: those with a personId whose basis is `mapping` - a commit-author
//       guess (`git`) or an unresolved clone is not a confirmed name (BR215.2).
//   (3) finding-disposition - denominator: the recorded disposition items of every gate
//       approval (autonomous ones included: they carry dispositions too). An approval whose
//       dispositions could only be kept as raw text has no countable items and is left out of
//       the denominator. Numerator: the items whose status reads as one of the four recorded
//       kinds; an unreadable status stays out of the numerator (BR215.3).
//   (4) chain-link       - U9's existing requirement-chain gauge, passed in (BR215.4).
// An empty denominator leaves that one item unavailable; the card and the other items still
// answer (BR215.5). pct is a percentage value 0-100, never a 0-1 rate (BR215.6).
import {
  ASSURANCE_KEYS,
  dispositionKind,
  type AssuranceFacts,
  type AssuranceItem,
  type AssuranceKey,
} from '../../shared/contracts/index.ts';
import type { Fraction } from './lead.ts';

/** The fields of one decision event this aggregation reads (a narrow view of C5). */
export interface AssuranceEvent {
  readonly kind: string;
  readonly subkind: string | null;
  readonly letter: string | null;
  readonly actorKind: string;
  readonly personId: string | null;
  readonly personBasis: string | null;
  readonly findingDispositions: readonly { readonly status: string }[];
  readonly dispositionsRaw: string | null;
}

export interface AssuranceInput {
  /** The existing decision trace rate of this scope; null when its denominator is 0. */
  readonly decisionTrace: Fraction | null;
  readonly events: readonly AssuranceEvent[];
  /** U9's requirement-chain gauge of this scope; null when it is not available. */
  readonly chainLink: Fraction | null;
}

/** A gate approval of any actor (the hero's own definition of a stage-gate approval). */
const isGateApproval = (e: AssuranceEvent): boolean =>
  e.kind === 'approved' && e.letter === 'A' && (e.subkind === 'gate' || e.subkind === 'autonomous');

/** BR215.2: a gate approval a person made (an autonomous one is not). */
const isHumanGateApproval = (e: AssuranceEvent): boolean =>
  e.kind === 'approved' && e.letter === 'A' && e.subkind === 'gate' && e.actorKind === 'human';

/** BR215.2: linked through the mapping table, not guessed from a commit author. */
const isNamedApprover = (e: AssuranceEvent): boolean =>
  e.personId !== null && e.personId !== '' && e.personBasis === 'mapping';

/** BR215.6: an item of the answer; an empty denominator carries nothing but the flag. */
export function assuranceItem(key: AssuranceKey, fraction: Fraction | null): AssuranceItem {
  if (fraction === null || !(fraction.denominator > 0)) return { key, available: false };
  return {
    key,
    available: true,
    pct: (fraction.numerator / fraction.denominator) * 100,
    numerator: fraction.numerator,
    denominator: fraction.denominator,
  };
}

/** The (2) and (3) fractions of one scope, counted in a single pass over its events. */
export function countApprovals(events: readonly AssuranceEvent[]): {
  readonly namedApprover: Fraction;
  readonly findingDisposition: Fraction;
} {
  let approvals = 0;
  let named = 0;
  let items = 0;
  let readable = 0;
  for (const e of events) {
    if (isHumanGateApproval(e)) {
      approvals += 1;
      if (isNamedApprover(e)) named += 1;
    }
    if (!isGateApproval(e)) continue;
    // Raw-text-only dispositions cannot be counted, so that approval adds nothing (BR215.3).
    if (e.findingDispositions.length === 0) continue;
    for (const d of e.findingDispositions) {
      items += 1;
      if (dispositionKind(d.status) !== null) readable += 1;
    }
  }
  return {
    namedApprover: { numerator: named, denominator: approvals },
    findingDisposition: { numerator: readable, denominator: items },
  };
}

export function assuranceOf(input: AssuranceInput): AssuranceFacts {
  const counts = countApprovals(input.events);
  const fractions: Readonly<Record<AssuranceKey, Fraction | null>> = {
    'decision-trace': input.decisionTrace,
    'named-approver': counts.namedApprover,
    'finding-disposition': counts.findingDisposition,
    'chain-link': input.chainLink,
  };
  return { items: ASSURANCE_KEYS.map((key) => assuranceItem(key, fractions[key])) };
}
