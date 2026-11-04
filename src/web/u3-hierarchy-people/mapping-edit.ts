// Pure edits of the mapping table made by the people screen (W14; BR18.6, BR18.7). The
// screen always sends the whole table (PUT /people/mapping) with the updatedAt it received.
import type {
  MappingPerson,
  PeopleMapping,
  PersonSummary,
  SaveMappingRequest,
} from '../../shared/contracts/index.ts';

/** 'p-' + 12 random hex digits (entities.md Person: the first 12 digits of a random id). */
export function newPersonId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `p-${[...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export type Table = SaveMappingRequest['mapping'];

export const tableOf = (m: PeopleMapping): Table => ({
  people: m.people,
  cloneLinks: m.cloneLinks,
  botOverrides: m.botOverrides,
});

export type LinkTarget =
  { readonly personId: string } | { readonly displayName: string; readonly email: string | null };

/** [Link a person]: the clone points at an existing or a new mapping-table person. */
export function linkClone(table: Table, cloneId: string, target: LinkTarget): Table {
  let people = [...table.people];
  let personId: string;
  if ('personId' in target) {
    personId = target.personId;
  } else {
    personId = newPersonId();
    const email = target.email?.trim().toLowerCase();
    people = [
      ...people,
      { personId, displayName: target.displayName.trim(), emails: email ? [email] : [] },
    ];
  }
  const cloneLinks = [
    ...table.cloneLinks.filter((l) => l.cloneId !== cloneId),
    { cloneId, personId },
  ];
  return { ...table, people, cloneLinks };
}

/**
 * BR18.7 [Merge] (Q4 A): one mapping-table person keeps every e-mail of the group. The first
 * mapping-table person of the group is kept (others are folded in and their clone links move);
 * a group of people made from Git becomes a new mapping-table person.
 */
export function mergePeople(table: Table, group: readonly PersonSummary[]): Table {
  const mapped = group.filter((p) => p.origin === 'mapping');
  const first = group[0];
  if (!first) return table;
  const keep: MappingPerson = mapped[0]
    ? (table.people.find((p) => p.personId === mapped[0]!.personId) ?? mapped[0])
    : { personId: newPersonId(), displayName: first.displayName, emails: [] };
  const emails = [...new Set([...keep.emails, ...group.flatMap((p) => p.emails)])];
  const folded = new Set(mapped.map((p) => p.personId).filter((id) => id !== keep.personId));
  const people = [
    ...table.people.filter((p) => p.personId !== keep.personId && !folded.has(p.personId)),
    { ...keep, emails },
  ];
  const cloneLinks = table.cloneLinks.map((l) =>
    folded.has(l.personId) ? { ...l, personId: keep.personId } : l,
  );
  return { ...table, people, cloneLinks };
}

/** [Not a bot] / [Mark as bot]: one override per e-mail (BR18.4). */
export function setBot(table: Table, email: string, isBot: boolean): Table {
  const lower = email.toLowerCase();
  return {
    ...table,
    botOverrides: [...table.botOverrides.filter((b) => b.email !== lower), { email: lower, isBot }],
  };
}
