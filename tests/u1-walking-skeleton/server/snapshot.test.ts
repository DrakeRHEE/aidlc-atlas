// Snapshot ordering, indexes and immutability (BR4.6, NFR1.4, NFR1.8).
import { describe, expect, it } from 'vitest';
import { buildBaseDirectory as buildDirectory } from '../../../src/server/u3-hierarchy-people/directory/base.ts';
import {
  buildSnapshot,
  createSnapshotStore,
  selectIntents,
} from '../../../src/server/snapshot/index.ts';
import { projectKeyFor } from '../../../src/server/source-registry/normalize.ts';
import type { WorkspaceRecord } from '../../../src/server/record-reader/index.ts';
import { intentRecord, okOutcome, spaceRecord, workspaceRecord } from './helpers/records.ts';

function snapshotOf(workspaces: WorkspaceRecord[]) {
  const keyed = workspaces.map((workspace) => ({
    projectKey: projectKeyFor(workspace.remote, workspace.realRootPath),
    workspace,
  }));
  return buildSnapshot(okOutcome(workspaces), buildDirectory(keyed), { snapshotId: 'snap-1' });
}

const twoProjects = () => [
  workspaceRecord({
    sourceId: 'a',
    remote: 'https://github.com/demo-team/alpha',
    spaces: [
      spaceRecord('default', [
        intentRecord({ slug: 'older', startedAt: '2026-01-01T00:00:00.000Z' }),
        intentRecord({ slug: 'newest', startedAt: '2026-10-01T00:00:00.000Z' }),
        intentRecord({ slug: 'no-date', startedAt: null }),
      ]),
      spaceRecord('ops', [intentRecord({ slug: 'tie-b', startedAt: '2026-05-01T00:00:00.000Z' })]),
    ],
  }),
  workspaceRecord({
    sourceId: 'b',
    remote: 'https://github.com/other-team/beta',
    spaces: [
      spaceRecord('default', [
        intentRecord({ slug: 'tie-a', startedAt: '2026-05-01T00:00:00.000Z' }),
      ]),
    ],
  }),
];

describe('snapshot', () => {
  it('orders intents newest first, missing start dates last, ties by intentKey', () => {
    const snapshot = snapshotOf(twoProjects());
    expect(snapshot.intents.map((i) => i.label)).toEqual([
      'newest',
      'tie-b',
      'tie-a',
      'older',
      'no-date',
    ]);
    // tie-b's key (github.com/demo-team/...) sorts before tie-a's (github.com/other-team/...).
    expect(snapshot.intents[1]!.intentKey < snapshot.intents[2]!.intentKey).toBe(true);
  });

  it('indexes intents by organization, project and space in the same order', () => {
    const snapshot = snapshotOf(twoProjects());
    const { index } = snapshot;
    expect(index.intentsByOrg['github.com/demo-team']?.map((i) => i.label)).toEqual([
      'newest',
      'tie-b',
      'older',
      'no-date',
    ]);
    expect(index.intentsByProject['github.com/other-team/beta']?.map((i) => i.label)).toEqual([
      'tie-a',
    ]);
    expect(index.intentsBySpace['github.com/demo-team/alpha/ops']?.map((i) => i.label)).toEqual([
      'tie-b',
    ]);
    expect(index.projectsByOrg['github.com/demo-team']?.map((p) => p.name)).toEqual(['alpha']);
  });

  it('selects the intersection of the given keys and returns empty lists for unknown keys', () => {
    const snapshot = snapshotOf(twoProjects());
    expect(selectIntents(snapshot, {})).toBe(snapshot.intents);
    expect(
      selectIntents(snapshot, {
        orgKey: 'github.com/demo-team',
        spaceKey: 'github.com/demo-team/alpha/default',
      }).map((i) => i.label),
    ).toEqual(['newest', 'older', 'no-date']);
    expect(
      selectIntents(snapshot, {
        orgKey: 'github.com/other-team',
        projectKey: 'github.com/demo-team/alpha',
      }),
    ).toEqual([]);
    expect(selectIntents(snapshot, { spaceKey: 'nope' })).toEqual([]);
    expect(selectIntents(snapshot, { orgKey: '__proto__' })).toEqual([]);
  });

  it('is deeply frozen so concurrent requests can share it without locks', () => {
    const snapshot = snapshotOf(twoProjects());
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot.intents)).toBe(true);
    expect(Object.isFrozen(snapshot.intents[0])).toBe(true);
    expect(Object.isFrozen(snapshot.index.intentsByOrg)).toBe(true);
    expect(() => {
      (snapshot.intents as unknown as unknown[]).push({});
    }).toThrow(TypeError);
  });

  it('keeps the read times, failed sources and one snapshot in the store', () => {
    const outcome = okOutcome([workspaceRecord({ sourceId: 'ok' })]);
    const withFailure = {
      ...outcome,
      results: [
        ...outcome.results,
        {
          source: { sourceId: 'demo:gone', kind: 'demo-fixture' as const, location: '/gone' },
          status: 'failed' as const,
          failureReason: 'folder-missing' as const,
          issues: [],
          durationMs: 1,
        },
      ],
    };
    const snapshot = buildSnapshot(withFailure, buildDirectory([]), { snapshotId: 'snap-2' });
    expect(snapshot).toMatchObject({
      snapshotId: 'snap-2',
      dataMode: 'demo',
      readStartedAt: '2026-11-01T00:00:00.000Z',
      readAt: '2026-11-01T00:00:01.000Z',
      workspaceCount: 1,
      failedSources: [{ sourceId: 'demo:gone', reason: 'folder-missing' }],
    });
    const store = createSnapshotStore(snapshot);
    expect(store.get()).toBe(snapshot);
  });
});
