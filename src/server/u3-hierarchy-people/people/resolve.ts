// People resolution (W12; BR18.1-BR18.5, BR18.7, NFR1.27, ADR-006).
// A clone (project key + cloneId) is linked to a person in this order:
//   1. the mapping table's clone link (cloneIds are random per clone, so a link applies in
//      every project) -> basis mapping;
//   2. the first-commit authors of the clone's audit files (U2 BR12.5; later commits never
//      count, BR18.2), bots left out (BR18.4); the author with the most files wins, ties by
//      e-mail (BR18.3). An e-mail listed for a mapping-table person gives that person,
//      otherwise a person made from Git ('git:' + e-mail) -> basis git;
//   3. otherwise unresolved, with the bot or the "no Git history" reason as evidence.
// resolvePeople is synchronous and pure: one pass over the audit files, then O(1) per clone.
import {
  GIT_PERSON_PREFIX,
  type CloneAttribution,
  type GitAuthorCount,
  type GitLookupReason,
  type MergeSuggestion,
  type PeopleMapping,
  type PersonSummary,
} from '../../../shared/contracts/index.ts';
import type { Snapshot } from '../../snapshot/index.ts';
import type { SearchItem } from '../directory/build.ts';
import { compactName, compareNames, nfkcLower } from '../directory/text.ts';

/** BR18.5 evidence texts (Korean, as the functional design defines them). */
export const EVIDENCE = {
  mapping: '매핑표: 클론 연결',
  authors: '최초 커밋 작성자',
  bot: '봇 계정',
  noHistory: 'Git 이력 없음',
} as const;

export const UNKNOWN_REASON_TEXT: Readonly<Record<GitLookupReason, string>> = {
  'no-git': '저장소가 아님',
  shallow: '얕은 복제',
  worktree: 'worktree',
  'not-committed': '아직 커밋 안 됨',
  'git-timeout': '시간 초과',
  'git-unreadable': '이력을 읽을 수 없음',
};
const REASON_ORDER = Object.keys(UNKNOWN_REASON_TEXT) as GitLookupReason[];

export interface PeopleIndex {
  readonly snapshotId: string;
  /** Every clone of the snapshot, by project key then cloneId. */
  readonly attributions: readonly CloneAttribution[];
  readonly byClone: ReadonlyMap<string, CloneAttribution>;
  /** Mapping-table people and people made from Git, by display name. */
  readonly people: readonly PersonSummary[];
  readonly personById: ReadonlyMap<string, PersonSummary>;
  readonly unresolved: readonly CloneAttribution[];
  readonly mergeSuggestions: readonly MergeSuggestion[];
  readonly counts: { readonly unresolvedClones: number; readonly unresolvedBots: number };
  readonly search: readonly SearchItem[];
}

export const cloneKey = (projectKey: string, cloneId: string): string =>
  `${projectKey}\n${cloneId}`;

/** BR18.4: '[bot]', 'bot@' or 'noreply' in the name or e-mail, unless overridden. */
export function looksLikeBot(name: string, email: string): boolean {
  const text = `${name}\n${email}`.toLowerCase();
  return text.includes('[bot]') || text.includes('bot@') || text.includes('noreply');
}

interface CloneStats {
  readonly projectKey: string;
  readonly projectName: string;
  readonly cloneId: string;
  readonly authors: Map<string, { name: string; email: string; files: number }>;
  readonly reasons: Map<GitLookupReason, number>;
}

/** One pass over every audit file of the snapshot (NFR1.27). */
function collectClones(snapshot: Snapshot): CloneStats[] {
  const clones = new Map<string, CloneStats>();
  const names = new Map(snapshot.projects.map((p) => [p.projectKey, p.name]));
  for (const ws of snapshot.workspaces) {
    const projectName = names.get(ws.projectKey) ?? ws.folderName;
    for (const space of ws.spaces) {
      for (const intent of space.intents) {
        for (const file of intent.auditFiles ?? []) {
          const key = cloneKey(ws.projectKey, file.cloneId);
          let stats = clones.get(key);
          if (!stats) {
            stats = {
              projectKey: ws.projectKey,
              projectName,
              cloneId: file.cloneId,
              authors: new Map(),
              reasons: new Map(),
            };
            clones.set(key, stats);
          }
          const author = file.firstCommitAuthor;
          if (author) {
            const email = author.email.trim().toLowerCase();
            const known = stats.authors.get(email);
            if (known) known.files += 1;
            else stats.authors.set(email, { name: author.name, email, files: 1 });
          } else {
            const reason = file.authorUnknownReason ?? 'no-git';
            stats.reasons.set(reason, (stats.reasons.get(reason) ?? 0) + 1);
          }
        }
      }
    }
  }
  return [...clones.values()].sort(
    (a, b) =>
      compareNames(a.projectKey, b.projectKey) ||
      (a.cloneId < b.cloneId ? -1 : a.cloneId > b.cloneId ? 1 : 0),
  );
}

/** Most files first, then e-mail order (BR18.3). */
const byFiles = (a: GitAuthorCount, b: GitAuthorCount): number =>
  b.files - a.files || (a.email < b.email ? -1 : a.email > b.email ? 1 : 0);

function topReason(reasons: ReadonlyMap<GitLookupReason, number>): GitLookupReason {
  let best: GitLookupReason = 'no-git';
  let count = -1;
  for (const reason of REASON_ORDER) {
    const n = reasons.get(reason) ?? 0;
    if (n > count) {
      best = reason;
      count = n;
    }
  }
  return best;
}

interface MappingLookups {
  readonly personById: Map<
    string,
    { personId: string; displayName: string; emails: readonly string[] }
  >;
  readonly personByEmail: Map<string, string>;
  readonly linkByClone: Map<string, string>;
  readonly botByEmail: Map<string, boolean>;
}

function lookups(mapping: PeopleMapping): MappingLookups {
  const personById = new Map(mapping.people.map((p) => [p.personId, p]));
  const personByEmail = new Map<string, string>();
  for (const p of mapping.people) {
    for (const e of p.emails) {
      const email = e.toLowerCase();
      if (!personByEmail.has(email)) personByEmail.set(email, p.personId);
    }
  }
  const linkByClone = new Map<string, string>();
  for (const l of mapping.cloneLinks)
    if (personById.has(l.personId)) linkByClone.set(l.cloneId, l.personId);
  const botByEmail = new Map(mapping.botOverrides.map((b) => [b.email.toLowerCase(), b.isBot]));
  return { personById, personByEmail, linkByClone, botByEmail };
}

/** BR18.5: a Git person's name is the commit author name, else the e-mail's part before '@'. */
export function gitDisplayName(name: string, email: string): string {
  const trimmed = name.trim();
  if (trimmed !== '') return trimmed;
  const at = email.indexOf('@');
  return `${at > 0 ? email.slice(0, at) : email}@`;
}

interface Attributed {
  readonly attribution: CloneAttribution;
  readonly gitPerson?: { personId: string; displayName: string; email: string };
}

function attribute(stats: CloneStats, maps: MappingLookups): Attributed {
  const gitAuthors = [...stats.authors.values()].map((a) => ({ ...a })).sort(byFiles);
  const base = {
    projectKey: stats.projectKey,
    projectName: stats.projectName,
    cloneId: stats.cloneId,
    gitAuthors,
  };
  const linked = maps.linkByClone.get(stats.cloneId);
  if (linked !== undefined) {
    const person = maps.personById.get(linked)!;
    return {
      attribution: {
        ...base,
        personId: person.personId,
        displayName: person.displayName,
        basis: 'mapping',
        isBot: false,
        evidence: EVIDENCE.mapping,
        unknownReason: null,
      },
    };
  }
  const isBot = (a: GitAuthorCount): boolean =>
    maps.botByEmail.get(a.email) ?? looksLikeBot(a.name, a.email);
  const humans = gitAuthors.filter((a) => !isBot(a));
  const listed = gitAuthors.map((a) => `${a.email} (파일 ${a.files}개)`).join(', ');
  const chosen = humans[0];
  if (chosen) {
    const mapped = maps.personByEmail.get(chosen.email);
    const person = mapped !== undefined ? maps.personById.get(mapped) : undefined;
    const gitPerson = person
      ? undefined
      : {
          personId: `${GIT_PERSON_PREFIX}${chosen.email}`,
          displayName: gitDisplayName(chosen.name, chosen.email),
          email: chosen.email,
        };
    return {
      attribution: {
        ...base,
        personId: person?.personId ?? gitPerson!.personId,
        displayName: person?.displayName ?? gitPerson!.displayName,
        basis: 'git',
        isBot: false,
        evidence: `${EVIDENCE.authors} ${listed}`,
        unknownReason: null,
      },
      ...(gitPerson ? { gitPerson } : {}),
    };
  }
  const bot = gitAuthors[0];
  const reason = bot ? null : topReason(stats.reasons);
  return {
    attribution: {
      ...base,
      personId: null,
      displayName: null,
      basis: 'unresolved',
      isBot: bot !== undefined,
      evidence: bot
        ? `${EVIDENCE.bot} ${bot.email}`
        : `${EVIDENCE.noHistory}(${UNKNOWN_REASON_TEXT[reason ?? 'no-git']})`,
      unknownReason: reason,
    },
  };
}

/** BR18.7: different people whose names match after NFKC, lower case and no spaces. */
export function mergeSuggestionsOf(people: readonly PersonSummary[]): MergeSuggestion[] {
  const groups = new Map<string, string[]>();
  for (const p of people) {
    const key = compactName(p.displayName);
    if (key === '') continue;
    groups.set(key, [...(groups.get(key) ?? []), p.personId]);
  }
  return [...groups.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([normalizedName, ids]) => ({ normalizedName, personIds: [...ids].sort() }))
    .sort((a, b) => compareNames(a.normalizedName, b.normalizedName));
}

export function resolvePeople(snapshot: Snapshot, mapping: PeopleMapping): PeopleIndex {
  const maps = lookups(mapping);
  const attributions: CloneAttribution[] = [];
  const gitPeople = new Map<string, { personId: string; displayName: string; email: string }>();
  const cloneCounts = new Map<string, number>();
  for (const stats of collectClones(snapshot)) {
    const { attribution, gitPerson } = attribute(stats, maps);
    attributions.push(attribution);
    if (gitPerson && !gitPeople.has(gitPerson.personId))
      gitPeople.set(gitPerson.personId, gitPerson);
    if (attribution.personId !== null) {
      cloneCounts.set(attribution.personId, (cloneCounts.get(attribution.personId) ?? 0) + 1);
    }
  }
  const people: PersonSummary[] = [
    ...mapping.people.map((p) => ({
      personId: p.personId,
      displayName: p.displayName,
      emails: p.emails,
      origin: 'mapping' as const,
      cloneCount: cloneCounts.get(p.personId) ?? 0,
    })),
    ...[...gitPeople.values()].map((p) => ({
      personId: p.personId,
      displayName: p.displayName,
      emails: [p.email],
      origin: 'git' as const,
      cloneCount: cloneCounts.get(p.personId) ?? 0,
    })),
  ].sort(
    (a, b) => compareNames(a.displayName, b.displayName) || (a.personId < b.personId ? -1 : 1),
  );
  const unresolved = attributions.filter((a) => a.basis === 'unresolved');
  return {
    snapshotId: snapshot.snapshotId,
    attributions,
    byClone: new Map(attributions.map((a) => [cloneKey(a.projectKey, a.cloneId), a])),
    people,
    personById: new Map(people.map((p) => [p.personId, p])),
    unresolved,
    mergeSuggestions: mergeSuggestionsOf(people),
    counts: {
      unresolvedClones: unresolved.length,
      unresolvedBots: unresolved.filter((a) => a.isBot).length,
    },
    search: people.map((p) => ({
      key: p.personId,
      label: p.displayName,
      fields: [nfkcLower(p.displayName), ...p.emails.map((e) => nfkcLower(e))],
      context: p.emails.join(', '),
    })),
  };
}
