// U34 PrivacyKit (nfr-design/security-design.md sections 2-5, logical-components.md LC1; rules.md
// BR342, BR344, BR345.1, BR346, BR347.2, BR348.1). Pure: no clock, no file system, no network
// (ESLint briefing pure block), and every pattern is a literal (no RegExp is built at run time; a
// `g` literal is used with replace and matchAll only, never with test or exec).
//   - Name texts (scope, intent, space and stage names, anomaly target labels - the "결정 필요"
//     row titles among them) pass one gate, cleanLabel: a list of text pieces and person pieces
//     made in five steps - NFKC, pseudonym-like forms broken, known names to person pieces and
//     unknown e-mails to "-", only the kept characters left, then the second break and match.
//   - Known names are found with a two-code-point key index: every match of the whole text is
//     collected, the longest first, then the leftmost; a Latin-only name needs three code points
//     and a word boundary, any other name two code points and no boundary.
//   - Pseudonyms are numbered after the fact limit: people of the person facts by decisions
//     (most first, then person key), then people found only in labels by person key. The pack
//     hash takes the digest of the person keys in number order, so one hash is one mapping.
//   - renderLabel closes a piece list into text: '사람 N' for a person (a space where a letter or
//     digit touches it), cut at 120 code points but never inside a pseudonym, "-" when empty.
//   - reverseText turns '사람 N' and 'Person N' back into display names (screen answers only).
import { createHash } from 'node:crypto';
import {
  UNRESOLVED_PERSON_PREFIX,
  type BriefingScopeKind,
  type Fact,
  type FactPack,
} from '../../../shared/contracts/index.ts';

/** BR342.3 (U33 LABEL_MAX_CODE_POINTS): the longest name text a pack carries. */
export const LABEL_MAX_CODE_POINTS = 120;
/** BR344.1: the person facts of a space scope at most. */
export const PERSON_FACTS_PER_SPACE = 8;
/** The U4 lane name of an unresolved person (U4 timeline/events.ts UNRESOLVED_NAME). */
export const UNRESOLVED_LANE_NAME = '미확인';

/** A piece of a name text while it is cleaned: text, or one person (its person key). */
export type Segment = { readonly text: string } | { readonly person: string };

/** One known text of a person (display name, e-mail, Git author name or e-mail, lane name). */
export interface KnownIdentity {
  readonly text: string;
  readonly personKey: string;
  readonly displayName: string;
}

interface Candidate {
  /** The compare form (NFKC, ASCII A-Z folded). */
  readonly text: string;
  readonly codePoints: number;
  readonly latin: boolean;
  /** Person keys that own this text, in key order. */
  readonly owners: readonly string[];
}

/** The two-code-point key index of known texts (security-design.md section 3). */
export interface NameMatcher {
  readonly byKey: ReadonlyMap<string, readonly Candidate[]>;
  /** The display name of each person key (the first one given). */
  readonly displayNames: ReadonlyMap<string, string>;
  /** How many distinct texts the index holds. */
  readonly size: number;
}

/** One person decision count of the scope (U4 human decisions by person key). */
export interface PersonDecision {
  readonly personKey: string;
  /** The U4 lane name, shown when the pseudonym is reversed (BR347.1). */
  readonly displayName: string;
  readonly humanDecisions: number;
}

/** What the fact pack builder gets about people (all optional to the U33 input). */
export interface PeopleInput {
  readonly decisions: readonly PersonDecision[];
  readonly matchers: readonly NameMatcher[];
}

/** One row of a pack's pseudonym table (kept in server memory only, ADR-006). */
export interface PseudonymEntry {
  readonly number: number;
  readonly label: string;
  readonly personKey: string;
  readonly displayName: string;
}

/** Thrown for a person piece without a number (a coding error, never a record value). */
export class PrivacyError extends Error {
  constructor() {
    super('fact pack: person without a pseudonym');
    this.name = 'PrivacyError';
  }
}

const LATIN_ONLY = /^[a-z0-9 .,'_@+-]+$/u;
const ASCII_ALNUM = /[A-Za-z0-9]/;
const WORD_CHAR = /[\p{L}\p{N}]/u;
const EMAIL_LOCAL = /[\p{L}\p{N}._%+-]/u;
const EMAIL_DOMAIN = /[\p{L}\p{N}.-]/u;
const PSEUDONYM_FORM = /(사람|person)\s+(?=[0-9])/giu;
const SPACE_CONTROLS = /[\t\n\v\f\r]/gu;
const MARKUP_AND_INVISIBLE = /[<>*`[\]{}|\p{Cc}\p{Cf}]/gu;
const NOT_KEPT = /[^\p{L}\p{M}\p{N} _.,:/()#&+'-]/gu;
const SPACES = / {2,}/gu;
const ASCII_UPPER = /[A-Z]/gu;
const PSEUDONYM_LABEL = /^사람 [1-9][0-9]*$/u;
const PSEUDONYM_IN_PACK = /(?<![\p{L}\p{N}])사람 ([1-9][0-9]*)(?![0-9])/gu;
const PSEUDONYM_IN_TEXT = /(?<![\p{L}\p{N}])(사람|person) ([1-9][0-9]*)(?![0-9])/giu;
const HAS_PSEUDONYM = /(?<![\p{L}\p{N}])(사람|person) [1-9][0-9]*(?![0-9])/iu;

const textCompare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const isText = (s: Segment): s is { readonly text: string } => 'text' in s;

/** '사람 N' - the same in both languages (Q3 A). */
export const pseudonymOf = (n: number): string => `사람 ${n}`;

/** The compare form: NFKC with ASCII A-Z folded (the length stays, so positions stay). */
export const compareFormOf = (text: string): string =>
  text.normalize('NFKC').replace(ASCII_UPPER, (c) => c.toLowerCase());

/** BR346.2: the index of known texts (Latin-only from 3 code points, others from 2). */
export function buildNameMatcher(identities: readonly KnownIdentity[]): NameMatcher {
  const owners = new Map<string, Set<string>>();
  const displayNames = new Map<string, string>();
  for (const identity of identities) {
    const text = compareFormOf(identity.text).trim();
    const latin = LATIN_ONLY.test(text);
    if (Array.from(text).length < (latin ? 3 : 2)) continue;
    const set = owners.get(text) ?? new Set<string>();
    set.add(identity.personKey);
    owners.set(text, set);
    if (!displayNames.has(identity.personKey)) {
      displayNames.set(identity.personKey, identity.displayName);
    }
  }
  const byKey = new Map<string, Candidate[]>();
  for (const [text, keys] of owners) {
    const points = Array.from(text);
    const key = points.slice(0, 2).join('');
    const list = byKey.get(key) ?? [];
    list.push({
      text,
      codePoints: points.length,
      latin: LATIN_ONLY.test(text),
      owners: [...keys].sort(textCompare),
    });
    byKey.set(key, list);
  }
  for (const list of byKey.values()) {
    list.sort((a, b) => b.codePoints - a.codePoints || textCompare(a.text, b.text));
  }
  return { byKey, displayNames, size: owners.size };
}

/** BR346.1: the U3 people and Git authors of the people door as known texts. */
export function peopleIdentities(answer: {
  readonly people: readonly {
    readonly personId: string;
    readonly displayName: string;
    readonly emails: readonly string[];
  }[];
  readonly clones: readonly {
    readonly cloneId: string;
    readonly personId: string | null;
    readonly gitAuthors: readonly { readonly name: string; readonly email: string }[];
  }[];
}): KnownIdentity[] {
  const out: KnownIdentity[] = [];
  const nameOf = new Map<string, string>();
  for (const p of answer.people) {
    nameOf.set(p.personId, p.displayName);
    out.push({ text: p.displayName, personKey: p.personId, displayName: p.displayName });
    for (const email of p.emails) {
      out.push({ text: email, personKey: p.personId, displayName: p.displayName });
    }
  }
  for (const clone of answer.clones) {
    const personKey = clone.personId ?? `${UNRESOLVED_PERSON_PREFIX}${clone.cloneId}`;
    const first = clone.gitAuthors[0];
    const displayName =
      (clone.personId === null ? undefined : nameOf.get(clone.personId)) ??
      (first === undefined || first.name.trim() === '' ? '-' : first.name.trim());
    for (const author of clone.gitAuthors) {
      out.push({ text: author.name, personKey, displayName });
      out.push({ text: author.email, personKey, displayName });
    }
  }
  return out;
}

interface Match {
  readonly start: number;
  readonly end: number;
  readonly codePoints: number;
  readonly owners: readonly string[];
}

const boundaryAt = (text: string, at: number): boolean =>
  at < 0 || at >= text.length || !ASCII_ALNUM.test(text[at]!);

/** Every match of every index in one text (positions in the text's own code units). */
function matchesIn(text: string, matchers: readonly NameMatcher[]): Match[] {
  const folded = text.replace(ASCII_UPPER, (c) => c.toLowerCase());
  const out: Match[] = [];
  let i = 0;
  while (i < folded.length) {
    const first = folded.codePointAt(i)! > 0xffff ? 2 : 1;
    if (i + first >= folded.length) break;
    const second = folded.codePointAt(i + first)! > 0xffff ? 2 : 1;
    const key = folded.slice(i, i + first + second);
    for (const matcher of matchers) {
      for (const c of matcher.byKey.get(key) ?? []) {
        if (!folded.startsWith(c.text, i)) continue;
        const end = i + c.text.length;
        if (c.latin && !(boundaryAt(folded, i - 1) && boundaryAt(folded, end))) continue;
        out.push({ start: i, end, codePoints: c.codePoints, owners: c.owners });
      }
    }
    i += first;
  }
  return out;
}

/** BR346.2: the longest matches first, then the leftmost, never overlapping. */
function chooseMatches(matches: Match[]): Match[] {
  matches.sort((a, b) => b.codePoints - a.codePoints || a.start - b.start);
  const chosen: Match[] = [];
  for (const m of matches) {
    if (chosen.some((c) => m.start < c.end && c.start < m.end)) continue;
    chosen.push(m);
  }
  return chosen.sort((a, b) => a.start - b.start);
}

/** BR346.2: a person of the pack's person facts first, then the smallest person key. */
const ownerOf = (owners: readonly string[], preferred: ReadonlySet<string>): string =>
  owners.find((key) => preferred.has(key)) ?? owners[0]!;

/** Known texts of the text pieces become person pieces. */
function substitute(
  segments: readonly Segment[],
  matchers: readonly NameMatcher[],
  preferred: ReadonlySet<string>,
): Segment[] {
  const out: Segment[] = [];
  for (const segment of segments) {
    if (!isText(segment)) {
      out.push(segment);
      continue;
    }
    let from = 0;
    for (const m of chooseMatches(matchesIn(segment.text, matchers))) {
      if (m.start > from) out.push({ text: segment.text.slice(from, m.start) });
      out.push({ person: ownerOf(m.owners, preferred) });
      from = m.end;
    }
    if (from < segment.text.length) out.push({ text: segment.text.slice(from) });
  }
  return out;
}

/**
 * BR342.1 step 3 (review R-05, R-08): an e-mail form that is not a known person becomes "-".
 * One linear scan from each '@': the local part to the left, the domain to the right; the domain
 * needs a dot with two or more characters after it (trailing dots are not part of it).
 */
export function maskUnknownEmails(text: string): string {
  let out = '';
  let from = 0;
  for (let at = text.indexOf('@'); at !== -1; at = text.indexOf('@', at + 1)) {
    let left = at;
    while (left > from && EMAIL_LOCAL.test(text[left - 1]!)) left -= 1;
    let right = at + 1;
    while (right < text.length && EMAIL_DOMAIN.test(text[right]!)) right += 1;
    while (right > at + 1 && text[right - 1] === '.') right -= 1;
    const domain = text.slice(at + 1, right);
    const dot = domain.lastIndexOf('.');
    if (left === at || dot <= 0 || domain.length - dot - 1 < 2) continue;
    out += `${text.slice(from, left)}-`;
    from = right;
    at = right - 1;
  }
  return out + text.slice(from);
}

/** BR342.1 step 2 (and again in step 5): '사람 3' / 'Person 3' written in a record lose the space. */
export const breakPseudonymForms = (text: string): string => text.replace(PSEUDONYM_FORM, '$1');

/** BR342.2 (Q4 A, review R-06): markup and invisible characters go, other ones become spaces. */
export const keepCharacters = (text: string): string =>
  text
    .replace(SPACE_CONTROLS, ' ')
    .replace(MARKUP_AND_INVISIBLE, '')
    .replace(NOT_KEPT, ' ')
    .replace(SPACES, ' ');

/** Neighbouring text pieces joined, double spaces made one. */
function joinTexts(segments: readonly Segment[]): Segment[] {
  const out: Segment[] = [];
  for (const segment of segments) {
    const last = out[out.length - 1];
    if (isText(segment) && last !== undefined && isText(last)) {
      out[out.length - 1] = { text: last.text + segment.text };
    } else out.push(segment);
  }
  return out.map((s) => (isText(s) ? { text: s.text.replace(SPACES, ' ') } : s));
}

/** The ends of the list lose their spaces; empty text pieces go. */
function trimEnds(segments: readonly Segment[]): Segment[] {
  const out = [...segments];
  const first = out[0];
  if (first !== undefined && isText(first)) out[0] = { text: first.text.trimStart() };
  const last = out[out.length - 1];
  if (last !== undefined && isText(last)) out[out.length - 1] = { text: last.text.trimEnd() };
  return out.filter((s) => !isText(s) || s.text !== '');
}

const mapTexts = (segments: readonly Segment[], fn: (text: string) => string): Segment[] =>
  segments.map((s) => (isText(s) ? { text: fn(s.text) } : s));

/** BR342.1 steps 1-5: a name text as text and person pieces (no RegExp built at run time). */
export function cleanLabel(
  raw: string,
  matchers: readonly NameMatcher[],
  preferred: ReadonlySet<string>,
): Segment[] {
  const first = [{ text: breakPseudonymForms(raw.normalize('NFKC')) }];
  const matched = mapTexts(substitute(first, matchers, preferred), maskUnknownEmails);
  const kept = joinTexts(trimEnds(mapTexts(matched, keepCharacters)));
  const again = substitute(mapTexts(kept, breakPseudonymForms), matchers, preferred);
  return trimEnds(joinTexts(again));
}

/** BR342.1 steps 6-7: pseudonyms in, cut at 120 code points but never inside one, "-" if empty. */
export function renderLabel(
  segments: readonly Segment[],
  numbers: ReadonlyMap<string, number>,
): string {
  const pieces: { readonly text: string; readonly whole: boolean }[] = [];
  let lastChar = '';
  let afterPerson = false;
  for (const segment of segments) {
    if (isText(segment)) {
      if (afterPerson && WORD_CHAR.test(segment.text.charAt(0))) {
        pieces.push({ text: ' ', whole: false });
      }
      pieces.push({ text: segment.text, whole: false });
      lastChar = segment.text.slice(-1);
      afterPerson = false;
      continue;
    }
    const n = numbers.get(segment.person);
    if (n === undefined) throw new PrivacyError();
    if (WORD_CHAR.test(lastChar)) pieces.push({ text: ' ', whole: false });
    pieces.push({ text: pseudonymOf(n), whole: true });
    lastChar = String(n).slice(-1);
    afterPerson = true;
  }
  let out = '';
  let count = 0;
  for (const piece of pieces) {
    const points = Array.from(piece.text);
    if (count + points.length <= LABEL_MAX_CODE_POINTS) {
      out += piece.text;
      count += points.length;
      continue;
    }
    if (!piece.whole) out += points.slice(0, LABEL_MAX_CODE_POINTS - count).join('');
    break;
  }
  const trimmed = out.trimEnd();
  return trimmed === '' ? '-' : trimmed;
}

const byDecisions = (a: PersonDecision, b: PersonDecision): number =>
  b.humanDecisions - a.humanDecisions || textCompare(a.personKey, b.personKey);

/** BR344.1, BR344.3: the person facts of a scope - most decisions first; a space keeps 8. */
export function personFactsOf(
  people: PeopleInput | undefined,
  scopeKind: BriefingScopeKind,
): PersonDecision[] {
  const sorted = (people?.decisions ?? []).filter((p) => p.humanDecisions > 0).sort(byDecisions);
  return scopeKind === 'space' ? sorted.slice(0, PERSON_FACTS_PER_SPACE) : sorted;
}

/** BR344.2: the person facts' source (in the fact-pack.ts source table). */
export const PERSON_FACT_SOURCE = 'u4.events.humanDecisionsByPerson';

/**
 * BR344.2, BR344.3: the person layer of a pack - one group of one fact per person, most decisions
 * first, so the limit drops the fewest decisions first. The label holds the person key until
 * nameTableOf().person() replaces it with the pseudonym; it never leaves the builder as it is.
 */
export function personLayer(
  people: PeopleInput | undefined,
  scopeKind: BriefingScopeKind,
): Omit<Fact, 'id'>[][] {
  return personFactsOf(people, scopeKind).map((p) => [
    {
      kind: 'decisions',
      subject: { kind: 'person', label: p.personKey },
      value: p.humanDecisions,
      unit: 'count',
      source: PERSON_FACT_SOURCE,
      stale: false,
    },
  ]);
}

/** BR345.1: numbers from 1 - person facts by decisions, then label-only people by key. */
export function assignPseudonyms(
  personFacts: readonly PersonDecision[],
  labelPersons: Iterable<string>,
  displayNames: ReadonlyMap<string, string>,
): PseudonymEntry[] {
  const out: PseudonymEntry[] = [];
  const seen = new Set<string>();
  const add = (personKey: string, displayName: string): void => {
    if (seen.has(personKey)) return;
    seen.add(personKey);
    const number = out.length + 1;
    out.push({ number, label: pseudonymOf(number), personKey, displayName });
  };
  for (const p of [...personFacts].sort(byDecisions)) add(p.personKey, p.displayName);
  for (const key of [...labelPersons].sort(textCompare)) {
    add(key, displayNames.get(key) ?? '-');
  }
  return out;
}

/** BR345.1 (review R-02, R-08): the SHA-256 of the person keys in number order (a JSON array). */
export function pseudonymDigest(entries: readonly PseudonymEntry[]): string {
  const keys = entries.map((e) => e.personKey);
  return createHash('sha256').update(JSON.stringify(keys), 'utf8').digest('hex');
}

/** The rendered names of one pack and its pseudonym table. */
export interface NameTable {
  readonly entries: readonly PseudonymEntry[];
  readonly digest: string;
  /** A scope or subject name text, cleaned, with pseudonyms, at most 120 code points. */
  label(raw: string): string;
  /** The pseudonym of a person fact's person. */
  person(personKey: string): string;
}

/**
 * BR342, BR345.1, BR346: every name text of the pack as pieces (one cleaning per distinct text),
 * the pseudonym numbers of the people left after the fact limit, and the closing render.
 */
export function nameTableOf(parts: {
  readonly labels: readonly string[];
  readonly people: PeopleInput | undefined;
  readonly keptPersons: ReadonlySet<string>;
}): NameTable {
  const matchers = parts.people?.matchers ?? [];
  const personFacts = (parts.people?.decisions ?? []).filter((p) =>
    parts.keptPersons.has(p.personKey),
  );
  const preferred = new Set(personFacts.map((p) => p.personKey));
  const pieces = new Map<string, Segment[]>();
  const labelPersons = new Set<string>();
  for (const raw of parts.labels) {
    if (pieces.has(raw)) continue;
    const segments = cleanLabel(raw, matchers, preferred);
    pieces.set(raw, segments);
    for (const s of segments) if (!isText(s)) labelPersons.add(s.person);
  }
  const displayNames = new Map<string, string>();
  for (const matcher of [...matchers].reverse()) {
    for (const [key, name] of matcher.displayNames) displayNames.set(key, name);
  }
  const entries = assignPseudonyms(personFacts, labelPersons, displayNames);
  const numbers = new Map(entries.map((e) => [e.personKey, e.number]));
  const rendered = new Map<string, string>();
  return {
    entries,
    digest: pseudonymDigest(entries),
    label(raw) {
      const known = rendered.get(raw);
      if (known !== undefined) return known;
      const text = renderLabel(pieces.get(raw) ?? cleanLabel(raw, matchers, preferred), numbers);
      rendered.set(raw, text);
      return text;
    },
    person(personKey) {
      const label = renderLabel([{ person: personKey }], numbers);
      if (!PSEUDONYM_LABEL.test(label)) throw new PrivacyError();
      return label;
    },
  };
}

/** NFR2.342: a person subject's label is a pseudonym and nothing else. */
export const isPseudonymLabel = (label: string): boolean => PSEUDONYM_LABEL.test(label);

/** BR348.1: '사람 N', 'Person N' and 'person N' of every pseudonym in the pack's labels. */
export function pseudonymMaskLabels(pack: FactPack): string[] {
  const numbers = new Set<string>();
  for (const label of [pack.scope.label, ...pack.facts.map((f) => f.subject.label)]) {
    for (const m of label.matchAll(PSEUDONYM_IN_PACK)) numbers.add(m[1]!);
  }
  return [...numbers].flatMap((n) => [`사람 ${n}`, `Person ${n}`, `person ${n}`]);
}

/** BR347.2: whether a text holds a '사람 N' / 'Person N' form. */
export const hasPseudonym = (text: string): boolean => HAS_PSEUDONYM.test(text);

/** BR347.2 (review R-03): '사람 N' / 'Person N' of the table become display names; others stay. */
export function reverseText(text: string, entries: readonly PseudonymEntry[]): string {
  const byNumber = new Map(entries.map((e) => [String(e.number), e.displayName]));
  return text.replace(
    PSEUDONYM_IN_TEXT,
    (match, _word: string, n: string) => byNumber.get(n) ?? match,
  );
}
