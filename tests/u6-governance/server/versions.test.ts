// AI-DLC versions (C19-1..C19-4; BR48.1-BR48.3, BR49.1; NFR8.6): current versions, the
// '최신보다 낮음' comparison, the distribution and the per-intent estimate. The stamp history
// test commits real stamp changes with isomorphic-git in a temporary workspace.
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  chooseRepresentatives,
  type CloneRecord,
} from '../../../src/server/u6-governance/rules/representative.ts';
import {
  compareVersions,
  currentVersions,
  estimateVersion,
  intentTimes,
  newestByHarness,
  parseVersion,
  versionGroups,
  withNewest,
} from '../../../src/server/u6-governance/rules/versions.ts';
import { harness, stamp } from '../fixtures/governance-builder.ts';
import {
  commitStampHistory,
  makeTmpDir,
  readWorkspace,
  removeDir,
  writeWorkspace,
} from '../fixtures/workspaces.ts';

let tmp: string;
beforeEach(() => {
  tmp = makeTmpDir('atlas-u6-ver-');
});
afterEach(() => removeDir(tmp));

const one = (sourceId: string, harnesses = [harness('.claude')]): CloneRecord[] => [
  { sourceId, kind: 'local', harnesses },
];
const lines = (projectKey: string, clones: CloneRecord[], unreadable: string[] = []) =>
  currentVersions(projectKey, chooseRepresentatives(clones), (s, f) =>
    unreadable.includes(`${s}:${f}`),
  );
const v = (text: string) => parseVersion(text)!;

describe('current versions (BR48.1, BR48.2)', () => {
  it('reads the stamp, tells a missing stamp from a broken one (C19-1)', () => {
    expect(lines('p1', one('s1', [harness('.claude', { stamp: stamp('2.11.2') })]))).toEqual([
      {
        projectKey: 'p1',
        harness: 'claude',
        harnessDir: '.claude',
        frameworkVersion: '2.11.2',
        stampUnreadable: false,
        clonesDiffer: false,
      },
    ]);
    expect(lines('p2', one('s2'))[0]).toMatchObject({
      frameworkVersion: null,
      stampUnreadable: false,
    });
    expect(lines('p3', one('s3'), ['s3:.claude/tools/data/aidlc-stamp.json'])[0]).toMatchObject({
      frameworkVersion: null,
      stampUnreadable: true,
    });
    expect(lines('p4', one('s4', []))).toEqual([]);
  });

  it('compares piece by piece as numbers, filling missing pieces with 0', () => {
    expect(compareVersions(v('2.11.2'), v('2.9.10'))).toBeGreaterThan(0);
    expect(compareVersions(v('2.11'), v('2.11.0'))).toBe(0);
    expect(compareVersions(v('2.011'), v('2.11'))).toBe(0);
    expect(parseVersion('2.12.0-beta')).toBeNull();
    expect(parseVersion('2.1234567890.0')).toBeNull();
    expect(parseVersion('2..1')).toBeNull();
    expect(parseVersion('123456789.1')).toEqual([123456789, 1]);
  });

  it('marks versions lower than the newest of the same harness only (C19-2)', () => {
    const all = [
      ...lines('a', one('a', [harness('.claude', { stamp: stamp('2.9.10') })])),
      ...lines('b', one('b', [harness('.claude', { stamp: stamp('2.11.2') })])),
      ...lines('c', one('c', [harness('.claude', { stamp: stamp('2.12.0-beta') })])),
      ...lines('d', one('d', [harness('.kiro', { stamp: stamp('2.1.0') })])),
    ];
    const newest = newestByHarness(all);
    expect([...newest]).toEqual([
      ['claude', '2.11.2'],
      ['kiro', '2.1.0'],
    ]);
    expect(all.map((l) => [l.projectKey, withNewest(l, newest).isOlder])).toEqual([
      ['a', true],
      ['b', false],
      ['c', false],
      ['d', false],
    ]);
    expect(withNewest(all[0]!, newest).newestVersion).toBe('2.11.2');
  });

  it('groups projects by harness and version, unknown harness last (C19-3)', () => {
    const projects = [
      { key: 'orders', harnesses: [harness('.claude', { stamp: stamp('2.11.2') })] },
      {
        key: 'mobile',
        harnesses: [harness('.claude', { stamp: stamp('2.10.4') }), harness('.kiro')],
      },
      { key: 'insights', harnesses: [] },
      { key: 'sandbox', harnesses: [] },
    ];
    const all = projects.flatMap((p) => lines(p.key, one(p.key, p.harnesses)));
    const newest = newestByHarness(all);
    const groups = versionGroups(
      projects.map((p) => ({
        projectKey: p.key,
        label: p.key,
        orgName: 'demo',
        versions: all.filter((l) => l.projectKey === p.key).map((l) => withNewest(l, newest)),
      })),
      newest,
    );
    expect(groups.map((g) => [g.harness, g.frameworkVersion, g.projectCount, g.isOlder])).toEqual([
      ['claude', '2.11.2', 1, false],
      ['claude', '2.10.4', 1, true],
      ['kiro', null, 1, false],
      ['unknown', null, 2, false],
    ]);
    expect(groups[3]?.projectKeys).toEqual(['insights', 'sandbox']);
    expect(groups[1]?.projects).toEqual([
      { projectKey: 'mobile', label: 'mobile', orgName: 'demo', isOlder: true },
    ]);
  });
});

const T = (iso: string) => Date.parse(iso);
const history = [
  { committedAt: '2026-09-01T00:00:00.000Z', frameworkVersion: '2.10.4' },
  { committedAt: '2026-10-10T00:00:00.000Z', frameworkVersion: '2.11.2' },
];
const estimate = (
  start: string | null,
  end: string | null,
  current: string | null = '2.11.2',
  h = history,
) =>
  estimateVersion({
    intentKey: 'k',
    harness: 'claude',
    current,
    history: h,
    start: start === null ? null : T(start),
    end: end === null ? null : T(end),
  });

describe('intent version estimate (BR49.1, C19-4)', () => {
  it('reads the versions at start and end from a committed stamp history', async () => {
    const root = writeWorkspace(tmp, 'ws', { harnesses: { '.claude': { stamp: '2.11.2' } } });
    await commitStampHistory(root, [
      { version: '2.10.4', at: '2026-09-01T00:00:00Z' },
      { version: '2.11.2', at: '2026-10-10T00:00:00Z' },
    ]);
    const result = await readWorkspace(root, { claudeHome: join(tmp, 'home') });
    const claude = result.workspace.harnesses?.[0];
    expect(claude?.stampHistory.map((h) => h.frameworkVersion)).toEqual(['2.10.4', '2.11.2']);
    expect(
      estimateVersion({
        intentKey: 'k',
        harness: 'claude',
        current: claude?.stamp?.frameworkVersion ?? null,
        history: claude?.stampHistory ?? [],
        start: T('2026-10-01T00:00:00Z'),
        end: T('2026-10-20T00:00:00Z'),
      }),
    ).toEqual({
      intentKey: 'k',
      harness: 'claude',
      versionAtStart: '2.10.4',
      versionAtEnd: '2.11.2',
      isEstimate: true,
      basis: 'history',
    });
  });

  it('says history-after-start when the first stamp came after the start', () => {
    expect(estimate('2026-08-01T00:00:00Z', '2026-09-15T00:00:00Z')).toMatchObject({
      versionAtStart: null,
      versionAtEnd: '2.10.4',
      basis: 'history-after-start',
    });
    // An end before the first history value leaves the end empty too.
    expect(estimate('2026-08-01T00:00:00Z', '2026-08-02T00:00:00Z')).toMatchObject({
      versionAtStart: null,
      versionAtEnd: null,
      basis: 'history-after-start',
    });
    // The start time itself counts (at or before).
    expect(estimate('2026-09-01T00:00:00Z', '2026-09-01T00:00:00Z')).toMatchObject({
      versionAtStart: '2.10.4',
      basis: 'history',
    });
  });

  it('falls back to the current version or none without history or a start time', () => {
    expect(estimate('2026-10-01T00:00:00Z', null, '2.11.2', [])).toMatchObject({
      versionAtStart: '2.11.2',
      versionAtEnd: '2.11.2',
      basis: 'current-only',
    });
    expect(estimate('2026-10-01T00:00:00Z', null, null, [])).toMatchObject({ basis: 'none' });
    expect(estimate(null, null)).toMatchObject({ basis: 'current-only' });
    expect(estimate(null, null, null)).toMatchObject({ basis: 'none' });
    expect(intentTimes({ startedAt: null, status: 'complete', auditTimes: ['bad'] }, 0)).toEqual({
      start: null,
      end: null,
    });
  });

  it('finds the first and last of 200,000 audit times without overflowing the stack', () => {
    const base = T('2026-01-01T00:00:00Z');
    const times = Array.from({ length: 200_000 }, (_, i) =>
      new Date(base + ((i * 7919) % 200_000) * 1000).toISOString(),
    );
    times.push('not a time');
    expect(intentTimes({ startedAt: null, status: 'complete', auditTimes: times }, 0)).toEqual({
      start: base,
      end: base + 199_999 * 1000,
    });
  });

  it('ends an intent in progress at the given now, a finished one at its last audit entry', () => {
    const audit = ['2026-10-05T00:00:00Z', '2026-10-01T00:00:00Z', '2026-10-12T00:00:00Z'];
    const now = T('2026-11-04T00:00:00Z');
    expect(intentTimes({ startedAt: null, status: 'in-flight', auditTimes: audit }, now)).toEqual({
      start: T('2026-10-01T00:00:00Z'),
      end: now,
    });
    expect(
      intentTimes(
        { startedAt: '2026-09-30T00:00:00Z', status: 'complete', auditTimes: audit },
        now,
      ),
    ).toEqual({ start: T('2026-09-30T00:00:00Z'), end: T('2026-10-12T00:00:00Z') });
    const times = intentTimes(
      { startedAt: '2026-10-01T00:00:00Z', status: 'in-flight', auditTimes: [] },
      now,
    );
    expect(
      estimateVersion({ intentKey: 'k', harness: 'claude', current: '2.11.2', history, ...times }),
    ).toMatchObject({ versionAtStart: '2.10.4', versionAtEnd: '2.11.2', basis: 'history' });
  });

  it('gives the same estimate in two time zones (NFR8.6)', () => {
    const saved = process.env.TZ;
    const run = () =>
      estimateVersion({
        intentKey: 'k',
        harness: 'claude',
        current: '2.11.2',
        history,
        ...intentTimes(
          {
            startedAt: '2026-10-09T23:30:00.000Z',
            status: 'complete',
            auditTimes: ['2026-10-10T00:30:00Z'],
          },
          0,
        ),
      });
    try {
      process.env.TZ = 'Asia/Seoul';
      const seoul = run();
      process.env.TZ = 'America/Los_Angeles';
      const la = run();
      expect(seoul).toEqual(la);
      expect(seoul).toMatchObject({ versionAtStart: '2.10.4', versionAtEnd: '2.11.2' });
    } finally {
      if (saved === undefined) delete process.env.TZ;
      else process.env.TZ = saved;
    }
  });
});
