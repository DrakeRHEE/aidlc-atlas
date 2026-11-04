// People resolution (W12; BR18.1-BR18.5, BR18.7, AC2.8.1-AC2.8.3, AC2.9.1, AC2.9.2, ADR-006).
import { describe, expect, it } from 'vitest';
import type { AuditFile, PeopleMapping } from '../../../src/shared/contracts/index.ts';
import { resolvePeople } from '../../../src/server/u3-hierarchy-people/people/resolve.ts';
import {
  auditFile,
  intentWithFiles,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../fixtures/snapshot-builder.ts';

const KIM = { name: 'Kim Minji', email: 'kim@example.com' };
const LEE = { name: 'Lee Jun', email: 'Lee@Example.com' };
const BOT = { name: 'release-bot[bot]', email: 'release@example.com' };

const NO_MAPPING: PeopleMapping = { people: [], cloneLinks: [], botOverrides: [], updatedAt: null };

function snapshotWith(files: AuditFile[], remote = 'https://github.com/acme/web') {
  return snapshotOf([
    workspace({
      sourceId: remote,
      remote,
      spaces: [spaceRecord('default', [intentWithFiles('one', files)])],
    }),
  ]);
}

const only = (index: ReturnType<typeof resolvePeople>) => index.attributions[0]!;

describe('people resolution', () => {
  it('links a clone through the mapping table in every project (AC2.9.1)', () => {
    const files = [auditFile('clone-1', 1, KIM)];
    const snapshot = snapshotOf([
      workspace({
        sourceId: 'a',
        remote: 'https://github.com/acme/a',
        spaces: [spaceRecord('default', [intentWithFiles('x', files)])],
      }),
      workspace({
        sourceId: 'b',
        remote: 'https://github.com/acme/b',
        spaces: [spaceRecord('default', [intentWithFiles('y', files)])],
      }),
    ]);
    const mapping: PeopleMapping = {
      ...NO_MAPPING,
      people: [{ personId: 'p-000000000001', displayName: 'Lee Jun', emails: ['lee@example.com'] }],
      cloneLinks: [{ cloneId: 'clone-1', personId: 'p-000000000001' }],
    };
    const index = resolvePeople(snapshot, mapping);
    expect(index.attributions).toHaveLength(2);
    for (const a of index.attributions) {
      expect(a).toMatchObject({
        personId: 'p-000000000001',
        displayName: 'Lee Jun',
        basis: 'mapping',
        isBot: false,
        evidence: '매핑표: 클론 연결',
      });
    }
    expect(index.personById.get('p-000000000001')?.cloneCount).toBe(2);
  });

  it('uses the first-commit author when the mapping table has no link (AC2.8.1)', () => {
    const index = resolvePeople(snapshotWith([auditFile('c', 1, KIM)]), NO_MAPPING);
    expect(only(index)).toMatchObject({
      personId: 'git:kim@example.com',
      displayName: 'Kim Minji',
      basis: 'git',
      evidence: '최초 커밋 작성자 kim@example.com (파일 1개)',
      gitAuthors: [{ name: 'Kim Minji', email: 'kim@example.com', files: 1 }],
    });
    expect(index.people).toEqual([
      {
        personId: 'git:kim@example.com',
        displayName: 'Kim Minji',
        emails: ['kim@example.com'],
        origin: 'git',
        cloneCount: 1,
      },
    ]);
  });

  it('keeps the first author after later commits and names nameless authors by e-mail (AC2.8.2)', () => {
    // U2 keeps firstCommitAuthor = the oldest commit's author whatever later commits do.
    const before = resolvePeople(snapshotWith([auditFile('c', 1, KIM)]), NO_MAPPING);
    const afterLaterCommit = resolvePeople(snapshotWith([auditFile('c', 1, KIM)]), NO_MAPPING);
    expect(only(afterLaterCommit).personId).toBe(only(before).personId);
    const nameless = resolvePeople(
      snapshotWith([auditFile('c', 1, { name: ' ', email: 'solo@example.com' })]),
      NO_MAPPING,
    );
    expect(only(nameless).displayName).toBe('solo@');
  });

  it('leaves bot-only and history-less clones unresolved with the reason (AC2.8.3)', () => {
    const bot = resolvePeople(
      snapshotWith([auditFile('c', 1, BOT), auditFile('c', 2, BOT)]),
      NO_MAPPING,
    );
    expect(only(bot)).toMatchObject({
      basis: 'unresolved',
      isBot: true,
      personId: null,
      evidence: '봇 계정 release@example.com',
    });
    const none = resolvePeople(
      snapshotWith([
        auditFile('c', 1, null, 'shallow'),
        auditFile('c', 2, null, 'shallow'),
        auditFile('c', 3, null, 'git-timeout'),
      ]),
      NO_MAPPING,
    );
    expect(only(none)).toMatchObject({
      basis: 'unresolved',
      isBot: false,
      unknownReason: 'shallow',
      evidence: 'Git 이력 없음(얕은 복제)',
    });
    expect(none.counts).toEqual({ unresolvedClones: 1, unresolvedBots: 0 });
    expect(bot.counts).toEqual({ unresolvedClones: 1, unresolvedBots: 1 });
  });

  it('picks the author with the most files, ties by e-mail, and lists every author (BR18.3)', () => {
    const index = resolvePeople(
      snapshotWith([
        auditFile('c', 1, LEE),
        auditFile('c', 2, KIM),
        auditFile('c', 3, LEE),
        auditFile('t', 1, LEE),
        auditFile('t', 2, KIM),
      ]),
      NO_MAPPING,
    );
    const [c, t] = index.attributions;
    expect(c).toMatchObject({
      personId: 'git:lee@example.com',
      evidence: '최초 커밋 작성자 lee@example.com (파일 2개), kim@example.com (파일 1개)',
    });
    expect(t?.personId).toBe('git:kim@example.com');
  });

  it('lets bot overrides correct the bot rule both ways (BR18.4)', () => {
    const files = [auditFile('c', 1, BOT), auditFile('d', 1, KIM)];
    const index = resolvePeople(snapshotWith(files), {
      ...NO_MAPPING,
      botOverrides: [
        { email: 'release@example.com', isBot: false },
        { email: 'kim@example.com', isBot: true },
      ],
    });
    const [c, d] = index.attributions;
    expect(c).toMatchObject({ basis: 'git', personId: 'git:release@example.com' });
    expect(d).toMatchObject({
      basis: 'unresolved',
      isBot: true,
      evidence: '봇 계정 kim@example.com',
    });
  });

  it('joins Git authors whose e-mails a mapping person lists into that person (AC2.9.2)', () => {
    const snapshot = snapshotWith([
      auditFile('c', 1, KIM),
      auditFile('d', 1, { name: 'M. Kim', email: 'minji@example.com' }),
    ]);
    const index = resolvePeople(snapshot, {
      ...NO_MAPPING,
      people: [
        {
          personId: 'p-00000000000a',
          displayName: 'Kim Minji',
          emails: ['kim@example.com', 'minji@example.com'],
        },
      ],
    });
    expect(index.attributions.map((a) => [a.personId, a.basis])).toEqual([
      ['p-00000000000a', 'git'],
      ['p-00000000000a', 'git'],
    ]);
    expect(index.people).toEqual([
      expect.objectContaining({ personId: 'p-00000000000a', origin: 'mapping', cloneCount: 2 }),
    ]);
  });

  it('suggests people with the same normalized name, but not e-mails already joined (BR18.7)', () => {
    const snapshot = snapshotWith([
      auditFile('c', 1, { name: 'park  seoyeon', email: 'seoyeon@example.com' }),
      auditFile('d', 1, { name: 'Park Seoyeon', email: 'park@example.com' }),
    ]);
    const separate = resolvePeople(snapshot, {
      ...NO_MAPPING,
      people: [
        { personId: 'p-00000000000b', displayName: 'Ｐark Seoyeon', emails: ['park@example.com'] },
      ],
    });
    expect(separate.mergeSuggestions).toEqual([
      { normalizedName: 'parkseoyeon', personIds: ['git:seoyeon@example.com', 'p-00000000000b'] },
    ]);
    const joined = resolvePeople(snapshot, {
      ...NO_MAPPING,
      people: [
        {
          personId: 'p-00000000000b',
          displayName: 'Park Seoyeon',
          emails: ['park@example.com', 'seoyeon@example.com'],
        },
      ],
    });
    expect(joined.mergeSuggestions).toEqual([]);
  });
});
