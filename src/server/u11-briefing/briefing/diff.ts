// U45 the difference from the previous briefing (rules.md BR453.1-BR453.3; performance-design.md
// PD-1; security-design.md SD-3; logical-components.md LC-3). Pure: no clock, no file system, no
// network (BRIEFING_PURE_FILES), and no service type - the service hands each cache entry as a
// DiffEntry and the two item lists with names already turned back.
//   - pickPrevious: one pass over the slot (at most 200 entries); the same (scope, lang), another
//     key, earlier by (createdMs, keyId), not all dropped and another pack hash; the latest one.
//   - briefingDiff: an item's targets are its evidence's (source, label) pairs, the label NFKC
//     normalised and trimmed; the scope's own totals (label = the scope name or '<name>:...') and
//     labels still holding '사람 N' are left out. Two items are the same when they share a target,
//     or when both have none and their texts match without spaces and punctuation. New items match
//     no previous item; gone items match no current item (no one-to-one pairing).
import type { BriefingDiff, BriefingSentence } from '../../../shared/contracts/index.ts';
import { hasPseudonym } from './privacy.ts';

/** What the previous look-up reads of one cache entry. */
export interface DiffEntry {
  readonly keyId: string;
  readonly scopeLang: string;
  readonly createdMs: number;
  readonly packHash: string;
  readonly allDropped: boolean;
}

/** BR453.1 (1): (createdMs, keyId) order - the key id breaks a tie of the same instant. */
const isBefore = (a: DiffEntry, b: DiffEntry): boolean =>
  a.createdMs < b.createdMs || (a.createdMs === b.createdMs && a.keyId < b.keyId);

/** BR453.1: the latest earlier entry of the shown one's (scope, lang) worth comparing, or null. */
export function pickPrevious(entries: Iterable<DiffEntry>, shown: DiffEntry): DiffEntry | null {
  let best: DiffEntry | null = null;
  for (const e of entries) {
    if (e.scopeLang !== shown.scopeLang || e.keyId === shown.keyId) continue;
    if (e.allDropped || e.packHash === shown.packHash || !isBefore(e, shown)) continue;
    if (best === null || isBefore(best, e)) best = e;
  }
  return best;
}

const tidy = (text: string): string => text.normalize('NFKC').trim();

/** BR453.2: the text of an item without targets - no spaces, no punctuation. */
const bareText = (text: string): string => text.normalize('NFKC').replace(/[\s\p{P}]/gu, '');

/** BR453.2: an item's targets, without the scope's own totals and the labels left as '사람 N'. */
function targetsOf(sentence: BriefingSentence, scopeLabel: string): Set<string> {
  const keys = new Set<string>();
  for (const e of sentence.evidence) {
    const label = tidy(e.label);
    if (label === scopeLabel || label.startsWith(`${scopeLabel}:`) || hasPseudonym(label)) continue;
    keys.add(JSON.stringify([e.source, label]));
  }
  return keys;
}

interface Keyed {
  readonly targets: Set<string>;
  readonly bare: string;
}

const isSame = (a: Keyed, b: Keyed): boolean =>
  a.targets.size === 0 && b.targets.size === 0
    ? a.bare === b.bare
    : [...a.targets].some((key) => b.targets.has(key));

const isSentence = (s: unknown): s is BriefingSentence => {
  const v = s as BriefingSentence | null;
  return (
    typeof v?.text === 'string' &&
    Array.isArray(v.evidence) &&
    v.evidence.every((e) => typeof e?.source === 'string' && typeof e.label === 'string')
  );
};

const isList = (list: unknown): list is readonly BriefingSentence[] =>
  Array.isArray(list) && list.every(isSentence);

const hasKeptPseudonym = (s: BriefingSentence): boolean =>
  hasPseudonym(s.text) || s.evidence.some((e) => hasPseudonym(e.label));

/**
 * BR453.2, BR453.3: the diff of the current items from the previous ones (both with names turned
 * back); null when either list is not a list of sentences (a damaged previous entry, RD-3).
 * `previousTableKept` says whether the previous pack's pseudonym table was still in memory.
 */
export function briefingDiff(
  current: readonly BriefingSentence[],
  previous: readonly BriefingSentence[],
  scopeLabel: string,
  previousGeneratedAt: string,
  previousTableKept: boolean,
): BriefingDiff | null {
  if (!isList(current) || !isList(previous)) return null;
  const scope = tidy(scopeLabel);
  const keyed = (s: BriefingSentence): Keyed => ({
    targets: targetsOf(s, scope),
    bare: bareText(s.text),
  });
  const now = current.map(keyed);
  const before = previous.map(keyed);
  const newItems = now.flatMap((item, i) => (before.some((b) => isSame(item, b)) ? [] : [i]));
  const goneItems = previous.filter((_, i) => !now.some((item) => isSame(before[i]!, item)));
  const kept = !previousTableKept && goneItems.some(hasKeptPseudonym);
  return {
    previousGeneratedAt,
    newItems,
    goneItems,
    ...(kept ? { pseudonymsKept: true as const } : {}),
  };
}
