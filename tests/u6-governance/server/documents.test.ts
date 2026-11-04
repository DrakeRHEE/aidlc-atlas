// Reference documents (BR50.1, BR50.2; AC4.3.1-AC4.3.3): scope, UUID -> intent of the same
// space, unresolved links, filters and order. The removed-row test reads a real DocumentKB index
// through the U2 record reader.
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { CatalogDocument } from '../../../src/shared/contracts/index.ts';
import {
  buildDocumentIndex,
  filterDocuments,
  intentDocumentGroups,
  type DocumentSpace,
} from '../../../src/server/u6-governance/rules/documents.ts';
import { makeTmpDir, readWorkspace, removeDir, writeWorkspace } from '../fixtures/workspaces.ts';

const UUID_A = '019a1f40-0000-7000-8000-00000000000a';
const UUID_B = '019a1f40-0000-7000-8000-00000000000b';
const P = 'github.com/demo-sample/orders';

const doc = (id: string, title: string, uuids: string[] | null): CatalogDocument => ({
  documentId: id,
  title,
  kind: title.split('.').pop() ?? '',
  linkedIntentUuids: uuids,
  lastSyncedAt: '2026-10-01T00:00:00Z',
});

const spaces = (): DocumentSpace[] => [
  {
    spaceKey: `${P}/default`,
    spaceName: 'default',
    projectKey: P,
    projectName: 'orders',
    documents: [
      doc('d2', 'guide.md', [UUID_A, 'not-a-known-uuid', UUID_B]),
      doc('d1', 'glossary.pdf', null),
      doc('d3', 'empty-list.md', []),
    ],
    intents: [
      { uuid: UUID_A, intentKey: `${P}/default/261015-checkout`, label: 'checkout' },
      { uuid: null, intentKey: `${P}/default/261016-other`, label: 'other' },
    ],
  },
  {
    spaceKey: `${P}/payments`,
    spaceName: 'payments',
    projectKey: P,
    projectName: 'orders',
    documents: [],
    // UUID_B belongs to an intent of another space: not resolved from the default space.
    intents: [{ uuid: UUID_B, intentKey: `${P}/payments/261020-refund`, label: 'refund' }],
  },
];

let tmp: string;
beforeEach(() => {
  tmp = makeTmpDir('atlas-u6-doc-');
});
afterEach(() => removeDir(tmp));

describe('reference documents (BR50.1)', () => {
  it('tells whole-space documents from those linked to intents (AC4.3.1)', () => {
    const index = buildDocumentIndex(spaces());
    const byId = new Map(index.all.map((d) => [d.documentId, d]));
    expect(byId.get('d1')).toMatchObject({ scope: 'space', linkedIntents: [], unresolvedLinks: 0 });
    expect(byId.get('d3')?.scope).toBe('space');
    expect(byId.get('d2')).toMatchObject({
      scope: 'intents',
      spaceName: 'default',
      projectName: 'orders',
      linkedIntents: [{ intentKey: `${P}/default/261015-checkout`, label: 'checkout' }],
    });
  });

  it('counts UUIDs not found among the same space intents', () => {
    const d2 = buildDocumentIndex(spaces()).all.find((d) => d.documentId === 'd2');
    expect(d2?.unresolvedLinks).toBe(2);
    expect(JSON.stringify(d2)).not.toContain('not-a-known-uuid');
  });

  it('leaves out rows marked removed (U2 reads them away)', async () => {
    const root = writeWorkspace(tmp, 'ws', {
      documentIndex: {
        default: JSON.stringify({
          schema_version: 1,
          documents: [
            {
              id: 'kept',
              source: { kind: 'managed', path: 'a.md' },
              indexed_at: '2026-10-01T00:00:00Z',
            },
            {
              id: 'gone',
              source: { kind: 'managed', path: 'b.md' },
              indexed_at: '2026-10-01T00:00:00Z',
              removed_at: '2026-10-02T00:00:00Z',
            },
          ],
        }),
      },
    });
    const result = await readWorkspace(root, { claudeHome: join(tmp, 'home') });
    const space = result.workspace.spaces[0]!;
    const index = buildDocumentIndex([
      {
        spaceKey: 'k/default',
        spaceName: space.name,
        projectKey: 'k',
        projectName: 'ws',
        documents: space.documents ?? [],
        intents: [],
      },
    ]);
    expect(index.all.map((d) => d.documentId)).toEqual(['kept']);
  });

  it('filters by space, and by intent (its links plus the whole-space documents)', () => {
    const index = buildDocumentIndex(spaces());
    expect(filterDocuments(index, { spaceKey: `${P}/default` }).map((d) => d.documentId)).toEqual([
      'd3',
      'd1',
      'd2',
    ]);
    const intent = { intentKey: `${P}/default/261015-checkout`, spaceKey: `${P}/default` };
    expect(
      filterDocuments(index, { intent })
        .map((d) => d.documentId)
        .sort(),
    ).toEqual(['d1', 'd2', 'd3']);
    const other = { intentKey: `${P}/default/261016-other`, spaceKey: `${P}/default` };
    expect(
      filterDocuments(index, { intent: other })
        .map((d) => d.documentId)
        .sort(),
    ).toEqual(['d1', 'd3']);
    const groups = intentDocumentGroups(filterDocuments(index, { intent }), intent.intentKey);
    expect(groups.linked.map((d) => d.documentId)).toEqual(['d2']);
    expect(groups.space.map((d) => d.documentId)).toEqual(['d3', 'd1']);
  });

  it('gives an empty list for a space without documents (AC4.3.3)', () => {
    const index = buildDocumentIndex(spaces());
    expect(filterDocuments(index, { spaceKey: `${P}/payments` })).toEqual([]);
    expect(filterDocuments(index, { spaceKey: 'no/such/space' })).toEqual([]);
  });

  it('orders by space name, then title', () => {
    const list = spaces();
    list.unshift({
      ...list[1]!,
      spaceKey: `${P}/alpha`,
      spaceName: 'alpha',
      documents: [doc('z', 'zeta.md', null), doc('a', 'Alpha.md', null)],
    });
    const all = buildDocumentIndex(list).all;
    expect(all.map((d) => `${d.spaceName}:${d.title}`)).toEqual([
      'alpha:Alpha.md',
      'alpha:zeta.md',
      'default:empty-list.md',
      'default:glossary.pdf',
      'default:guide.md',
    ]);
  });
});
