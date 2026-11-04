// Filters and search over the directory (BR21.1, BR22.1, AC2.6.1, AC2.6.2, AC2.7.1, NFR2.19,
// NFR8.3).
import { describe, expect, it } from 'vitest';
import type { PeopleMapping } from '../../../src/shared/contracts/index.ts';
import { buildDirectory } from '../../../src/server/u3-hierarchy-people/directory/build.ts';
import {
  filterIntents,
  pageOf,
  search,
} from '../../../src/server/u3-hierarchy-people/directory/query.ts';
import { resolvePeople } from '../../../src/server/u3-hierarchy-people/people/resolve.ts';
import { synthDirectory } from '../fixtures/synth-directory.ts';
import {
  auditFile,
  intentRecord,
  intentWithFiles,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../fixtures/snapshot-builder.ts';

function sample() {
  return snapshotOf([
    workspace({
      sourceId: 'a',
      remote: 'https://github.com/acme/web',
      spaces: [
        spaceRecord('default', [
          intentRecord({
            slug: 'alpha',
            status: 'in-flight',
            scope: 'mvp',
            startedAt: '2026-10-10T03:00:00.000Z',
          }),
          intentRecord({
            slug: 'beta',
            status: 'complete',
            scope: 'mvp',
            startedAt: '2026-10-12T03:00:00.000Z',
          }),
          intentRecord({ slug: 'gamma', status: 'in-flight', scope: 'feature', startedAt: null }),
        ]),
        spaceRecord('payments', [
          intentRecord({
            slug: 'delta',
            status: 'in-flight',
            scope: 'mvp',
            startedAt: '2026-10-11T03:00:00.000Z',
          }),
        ]),
      ],
    }),
    workspace({
      sourceId: 'b',
      remote: 'https://github.com/other/api',
      spaces: [
        spaceRecord('default', [
          intentRecord({ slug: 'alpha-two', status: 'in-flight', scope: 'mvp' }),
        ]),
      ],
    }),
  ]);
}

const labels = (list: ReturnType<typeof filterIntents>) => list.map((i) => i.detail.label);

describe('intent filters and search', () => {
  it('applies the seven conditions together (AND, AC2.6.1)', () => {
    const dir = buildDirectory(sample(), [], { timeZone: 'UTC' });
    const all = {
      orgKey: 'github.com/acme',
      projectKey: 'github.com/acme/web',
      spaceKey: 'github.com/acme/web/default',
      status: 'in-flight' as const,
      scope: 'mvp',
      harness: 'claude',
      from: '2026-10-01',
      to: '2026-10-31',
    };
    expect(labels(filterIntents(dir, all))).toEqual(['alpha']);
    expect(labels(filterIntents(dir, { orgKey: 'github.com/acme', status: 'in-flight' }))).toEqual([
      'delta',
      'alpha',
      'gamma',
    ]);
    expect(
      labels(filterIntents(dir, { scope: 'mvp', harness: 'claude', status: 'complete' })),
    ).toEqual(['beta']);
    expect(labels(filterIntents(dir, { ...all, scope: 'feature' }))).toEqual([]);
  });

  it('pages by 20 with the total: 48 intents give 1-20 of 48 (AC2.6.2)', () => {
    const many = Array.from({ length: 48 }, (_, i) =>
      intentRecord({ slug: `i-${String(i).padStart(2, '0')}` }),
    );
    const dir = buildDirectory(
      snapshotOf([
        workspace({
          sourceId: 'm',
          remote: 'https://github.com/acme/m',
          spaces: [spaceRecord('default', many)],
        }),
      ]),
      [],
    );
    const first = pageOf(filterIntents(dir, {}), 1);
    expect(first).toMatchObject({ page: 1, pageSize: 20, total: 48 });
    expect(first.items).toHaveLength(20);
    expect(pageOf(filterIntents(dir, {}), 3).items).toHaveLength(8);
  });

  it('gives an empty list, not an error, for values that match nothing', () => {
    const dir = buildDirectory(sample(), []);
    expect(filterIntents(dir, { orgKey: 'github.com/nobody' })).toEqual([]);
    expect(filterIntents(dir, { spaceKey: '__proto__' })).toEqual([]);
    expect(filterIntents(dir, { harness: 'kiro' })).toEqual([]);
  });

  it('compares start dates in this computer time zone near midnight (NFR8.3)', () => {
    const snapshot = snapshotOf([
      workspace({
        sourceId: 'tz',
        remote: 'https://github.com/acme/tz',
        spaces: [
          spaceRecord('default', [
            intentRecord({ slug: 'late', startedAt: '2026-10-14T16:30:00.000Z' }),
          ]),
        ],
      }),
    ]);
    const seoul = buildDirectory(snapshot, [], { timeZone: 'Asia/Seoul' });
    const utc = buildDirectory(snapshot, [], { timeZone: 'UTC' });
    expect(seoul.intents[0]?.localDate).toBe('2026-10-15');
    expect(utc.intents[0]?.localDate).toBe('2026-10-14');
    const day15 = { from: '2026-10-15', to: '2026-10-15' };
    expect(labels(filterIntents(seoul, day15))).toEqual(['late']);
    expect(labels(filterIntents(utc, day15))).toEqual([]);
    expect(labels(filterIntents(utc, { to: '2026-10-14' }))).toEqual(['late']);
  });

  it('answers a page past the last one with an empty page and the total (BR21.1)', () => {
    const dir = buildDirectory(sample(), []);
    const beyond = pageOf(filterIntents(dir, {}), 9);
    expect(beyond).toEqual({ items: [], page: 9, pageSize: 20, total: 5 });
  });

  it('ranks prefix matches first, at most 5 per kind, kinds in fixed order (BR22.1)', () => {
    const intents = [
      'zz-alpha',
      'alpha-b',
      'b-alpha',
      'alpha-a',
      'c-alpha',
      'd-alpha',
      'alpha-c',
      'e-alpha',
    ];
    const dir = buildDirectory(
      snapshotOf([
        workspace({
          sourceId: 's',
          remote: 'https://github.com/alpha-org/alpha-project',
          spaces: [
            spaceRecord(
              'alpha-team',
              intents.map((slug) => intentRecord({ slug })),
            ),
          ],
        }),
      ]),
      [],
    );
    const hits = search(dir, [], ' ALPHA ');
    expect(hits.map((h) => h.kind)).toEqual([
      'org',
      'project',
      'space',
      'intent',
      'intent',
      'intent',
      'intent',
      'intent',
    ]);
    expect(hits.filter((h) => h.kind === 'intent').map((h) => h.label)).toEqual([
      'alpha-a',
      'alpha-b',
      'alpha-c',
      'b-alpha',
      'c-alpha',
    ]);
    expect(hits.find((h) => h.kind === 'intent')).toMatchObject({
      context: 'alpha-org › alpha-project › alpha-team',
      projectKey: 'github.com/alpha-org/alpha-project',
    });
    expect(search(dir, [], '   ')).toEqual([]);
  });

  it('finds a person by an e-mail that is not in the name (AC2.7.1)', () => {
    const snapshot = snapshotOf([
      workspace({
        sourceId: 'p',
        remote: 'https://github.com/acme/web',
        spaces: [
          spaceRecord('default', [
            intentWithFiles('one', [
              auditFile('c1', 1, { name: 'Kim Minji', email: 'mj.k@example.com' }),
            ]),
          ]),
        ],
      }),
    ]);
    const mapping: PeopleMapping = {
      people: [
        { personId: 'p-000000000001', displayName: 'Lee Jun', emails: ['zeta-only@example.com'] },
      ],
      cloneLinks: [],
      botOverrides: [],
      updatedAt: null,
    };
    const people = resolvePeople(snapshot, mapping);
    const dir = buildDirectory(snapshot, []);
    expect(search(dir, people.search, 'zeta-only')).toEqual([
      expect.objectContaining({ kind: 'person', key: 'p-000000000001', label: 'Lee Jun' }),
    ]);
    expect(search(dir, people.search, 'mj.k@')).toEqual([
      expect.objectContaining({ kind: 'person', key: 'git:mj.k@example.com', label: 'Kim Minji' }),
    ]);
  });

  it('answers a catastrophic-backtracking pattern like (a+)+$ within 200 ms (NFR2.19)', () => {
    const synth = synthDirectory();
    const dir = buildDirectory(synth.snapshot, []);
    const people = resolvePeople(synth.snapshot, synth.mapping);
    for (const q of ['(a+)+$', `${'a'.repeat(199)}!`, '.*.*.*.*=', '[', '\\']) {
      const started = performance.now();
      const hits = search(dir, people.search, q);
      expect(performance.now() - started, q).toBeLessThan(200);
      expect(hits).toEqual([]);
    }
  });
});
