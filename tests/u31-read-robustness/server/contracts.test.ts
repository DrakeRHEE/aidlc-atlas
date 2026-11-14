// U31 contract additions (C57 change of 2026-11-14, NFR5.311): Meta.staleSources, ReadStatus
// progress, SourceStatus reading and Source.largeFiles are additive - the existing required field
// lists stay as they were and every new field is optional, so the earlier answers stay valid.
import { describe, expect, it } from 'vitest';
import {
  SOURCE_REQUIRED_FIELDS,
  type Meta,
  type ReadProgress,
  type ReadStatus,
  type Source,
  type SourceStatus,
  type StaleSource,
} from '../../../src/shared/contracts/index.ts';

const baseMeta: Meta = {
  dataMode: 'real',
  snapshotId: 'snap-1',
  readAt: '2026-11-14T01:00:00.000Z',
  partial: false,
  failedSources: [],
};

const baseStatus: ReadStatus = {
  state: 'idle',
  lastStartedAt: '2026-11-14T01:00:00.000Z',
  lastSuccessAt: '2026-11-14T01:00:01.000Z',
  lastFailureAt: null,
  autoIntervalMinutes: 5,
  unreadableLines: 0,
  settingsDataMode: 'real',
};

const baseSource: Source = {
  sourceId: 'local-000000000001',
  kind: 'local',
  location: '/work/demo',
  tokenEnvVar: null,
  projectKey: null,
  role: null,
  status: 'reading',
  failureReason: null,
  failureMessage: null,
  lastReadAt: null,
  registeredAt: '2026-11-14T00:00:00.000Z',
};

describe('U31 contract additions (C57)', () => {
  it('keeps the Source required field list unchanged', () => {
    expect(SOURCE_REQUIRED_FIELDS).toEqual([
      'sourceId',
      'kind',
      'location',
      'tokenEnvVar',
      'projectKey',
      'role',
      'status',
      'failureReason',
      'failureMessage',
      'lastReadAt',
      'registeredAt',
    ]);
    expect(Object.keys(baseSource)).toEqual([...SOURCE_REQUIRED_FIELDS]);
  });

  it('makes staleSources, progress and largeFiles optional additions', () => {
    // An answer built before U31 still type-checks and has none of the new fields.
    expect('staleSources' in baseMeta).toBe(false);
    expect('progress' in baseStatus).toBe(false);
    expect('largeFiles' in baseSource).toBe(false);
    const stale: StaleSource = {
      sourceId: 'local-000000000001',
      lastGoodAt: '2026-11-13T09:00:00.000Z',
      cause: 'failed',
    };
    const progress: ReadProgress = {
      sourceId: 'local-000000000001',
      phase: 'continuing',
      filesSeen: 3,
      filesDone: 1,
      bytesSeen: 300,
      bytesDone: 100,
    };
    const meta: Meta = { ...baseMeta, partial: true, staleSources: [stale] };
    const status: ReadStatus = { ...baseStatus, progress: [progress] };
    const source: Source = { ...baseSource, largeFiles: [{ relPath: 'a/b.md', size: 67108865 }] };
    expect(meta.staleSources?.[0]?.cause).toBe('failed');
    expect(status.progress?.[0]).toMatchObject({ phase: 'continuing', filesDone: 1 });
    expect(source.largeFiles).toEqual([{ relPath: 'a/b.md', size: 67108865 }]);
  });

  it('adds reading to the source status values and three causes to the stale list', () => {
    const statuses: SourceStatus[] = ['ok', 'failed', 'not-read-yet', 'reading'];
    const causes: StaleSource['cause'][] = ['failed', 'reading', 'cached'];
    expect(statuses).toContain('reading');
    expect(causes).toHaveLength(3);
  });
});
