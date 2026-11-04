// Typed builders for reader records, so fixtures follow the real shapes (and break when they change).
import type {
  IntentRecord,
  ReadOutcome,
  SpaceRecord,
  WorkspaceRecord,
} from '../../../../src/server/record-reader/index.ts';

export function intentRecord(overrides: Partial<IntentRecord> & { slug: string }): IntentRecord {
  return {
    dirName: `261001-${overrides.slug}`,
    uuid: null,
    scope: 'feature',
    status: 'in-flight',
    stateStatus: 'ok',
    stateVersion: 8,
    startedAt: '2026-10-01T00:00:00.000Z',
    currentStage: 'requirements-analysis',
    phaseProgress: { Inception: 'Active' },
    stateScope: null,
    ...overrides,
  };
}

export function spaceRecord(name: string, intents: IntentRecord[] = []): SpaceRecord {
  return { name, intentsListPresent: true, intents };
}

export function workspaceRecord(
  overrides: Partial<WorkspaceRecord> & { sourceId: string },
): WorkspaceRecord {
  return {
    rootPath: `/work/${overrides.sourceId}`,
    realRootPath: `/work/${overrides.sourceId}`,
    remote: null,
    remoteSource: 'none',
    markerDisplayName: null,
    folderName: overrides.sourceId,
    harnessDirs: ['.claude'],
    spaces: [spaceRecord('default')],
    ...overrides,
  };
}

/** A read outcome where every workspace was read successfully. */
export function okOutcome(workspaces: readonly WorkspaceRecord[]): ReadOutcome {
  return {
    readStartedAt: '2026-11-01T00:00:00.000Z',
    readFinishedAt: '2026-11-01T00:00:01.000Z',
    results: workspaces.map((workspace) => ({
      source: { sourceId: workspace.sourceId, kind: 'demo-fixture', location: workspace.rootPath },
      status: 'ok',
      workspace,
      issues: [],
      durationMs: 5,
    })),
  };
}
