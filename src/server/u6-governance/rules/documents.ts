// Reference documents (FR10; BR50.1, BR50.2): the rows of each space's DocumentKB index that
// U2 read (rows marked removed are already left out). A row without linked intent UUIDs is for
// the whole space; each UUID is looked up among the same space's intents (intents.json uuid)
// and turned into { intentKey, label }; UUIDs not found there are counted, never shown. Only
// the index rows are used - document contents are never read (C14). Pure.
import type {
  CatalogDocument,
  LinkedIntent,
  ReferenceDocument,
} from '../../../shared/contracts/index.ts';
import { byCodeUnit, compareNames } from './text.ts';

export interface DocumentSpace {
  readonly spaceKey: string;
  readonly spaceName: string;
  readonly projectKey: string;
  readonly projectName: string;
  readonly documents: readonly CatalogDocument[];
  /** The space's intents with their intents.json uuid. */
  readonly intents: ReadonlyArray<{ readonly uuid: string | null } & LinkedIntent>;
}

export interface DocumentIndex {
  /** Every document, space name -> title order. */
  readonly all: readonly ReferenceDocument[];
  readonly bySpace: ReadonlyMap<string, readonly ReferenceDocument[]>;
}

function toReference(
  space: DocumentSpace,
  doc: CatalogDocument,
  byUuid: Map<string, LinkedIntent>,
) {
  const uuids = doc.linkedIntentUuids ?? [];
  const linked: LinkedIntent[] = [];
  let unresolved = 0;
  const seen = new Set<string>();
  for (const uuid of uuids) {
    if (seen.has(uuid)) continue;
    seen.add(uuid);
    const found = byUuid.get(uuid);
    if (found) linked.push(found);
    else unresolved += 1;
  }
  const reference: ReferenceDocument = {
    documentId: doc.documentId,
    spaceKey: space.spaceKey,
    spaceName: space.spaceName,
    projectKey: space.projectKey,
    projectName: space.projectName,
    title: doc.title,
    kind: doc.kind,
    scope: uuids.length === 0 ? 'space' : 'intents',
    linkedIntents: linked.sort((a, b) => compareNames(a.label, b.label)),
    unresolvedLinks: unresolved,
    lastSyncedAt: doc.lastSyncedAt,
  };
  return reference;
}

const compareDocuments = (a: ReferenceDocument, b: ReferenceDocument): number =>
  compareNames(a.spaceName, b.spaceName) ||
  compareNames(a.projectName, b.projectName) ||
  byCodeUnit(a.spaceKey, b.spaceKey) ||
  compareNames(a.title, b.title) ||
  byCodeUnit(a.documentId, b.documentId);

/** BR50.1: the documents of every space, indexed by space. */
export function buildDocumentIndex(spaces: readonly DocumentSpace[]): DocumentIndex {
  const all: ReferenceDocument[] = [];
  const bySpace = new Map<string, ReferenceDocument[]>();
  for (const space of spaces) {
    const byUuid = new Map<string, LinkedIntent>();
    for (const i of space.intents) {
      if (i.uuid !== null) byUuid.set(i.uuid, { intentKey: i.intentKey, label: i.label });
    }
    const docs = space.documents.map((d) => toReference(space, d, byUuid)).sort(compareDocuments);
    bySpace.set(space.spaceKey, docs);
    all.push(...docs);
  }
  return { all: all.sort(compareDocuments), bySpace };
}

export interface DocumentFilter {
  readonly spaceKey?: string | undefined;
  /** The intent and the key of its space (the caller resolves both). */
  readonly intent?: { readonly intentKey: string; readonly spaceKey: string } | undefined;
}

/**
 * BR50.1 filters: a space gives its documents; an intent gives its space's documents linked to
 * it plus the whole-space ones; neither gives every document.
 */
export function filterDocuments(index: DocumentIndex, filter: DocumentFilter): ReferenceDocument[] {
  let docs: readonly ReferenceDocument[] = index.all;
  if (filter.spaceKey !== undefined) docs = index.bySpace.get(filter.spaceKey) ?? [];
  const intent = filter.intent;
  if (intent !== undefined) {
    docs = docs.filter(
      (d) =>
        d.spaceKey === intent.spaceKey &&
        (d.scope === 'space' || d.linkedIntents.some((l) => l.intentKey === intent.intentKey)),
    );
  }
  return [...docs];
}

/** BR50.2: the two groups of the intent detail. */
export function intentDocumentGroups(
  docs: readonly ReferenceDocument[],
  intentKey: string,
): { linked: ReferenceDocument[]; space: ReferenceDocument[] } {
  return {
    linked: docs.filter(
      (d) => d.scope === 'intents' && d.linkedIntents.some((l) => l.intentKey === intentKey),
    ),
    space: docs.filter((d) => d.scope === 'space'),
  };
}
