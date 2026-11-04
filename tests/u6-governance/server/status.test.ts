// BR46.1-BR46.3 and BR51.1 (AC4.2.1-AC4.2.3, AC2.4.1's plugin part): the plugin state of each
// harness line, its reason when unknown, this computer's install note and the row count.
import { describe, expect, it } from 'vitest';
import { HARNESSES, type KnownHarness } from '../../../src/shared/contracts/index.ts';
import {
  chooseRepresentatives,
  type CloneRecord,
} from '../../../src/server/u6-governance/rules/representative.ts';
import {
  harnessLines,
  judgeCell,
  summarizeRow,
  type StatusEntry,
} from '../../../src/server/u6-governance/rules/status.ts';
import { harness } from '../fixtures/governance-builder.ts';

const entry = (
  name: string,
  offered: readonly KnownHarness[] = ['claude'],
  pluginIds: Partial<Record<KnownHarness, string>> = {},
): StatusEntry => ({
  catalogId: `cat-${name.padEnd(12, 'x').slice(0, 12)}`,
  name,
  harnessAvailability: Object.fromEntries(HARNESSES.map((h) => [h, offered.includes(h)])) as Record<
    KnownHarness,
    boolean
  >,
  pluginIds,
});

const linesOf = (clones: CloneRecord[], unreadable: string[] = []) =>
  harnessLines(chooseRepresentatives(clones), (sourceId, file) =>
    unreadable.includes(`${sourceId}:${file}`),
  );
const orders = (overrides = {}, kind: CloneRecord['kind'] = 'local') => ({
  sourceId: 'local-orders',
  kind,
  harnesses: [
    harness('.claude', {
      enabledPlugins: ['jira-sync@demo-market'],
      disabledPlugins: ['figma-handoff@demo-market'],
      ...overrides,
    }),
  ],
});

describe('plugin status (BR46.1)', () => {
  it('is enabled for a key set to true in the committed settings (AC4.2.1)', () => {
    const [line] = linesOf([orders()]);
    expect(judgeCell(entry('jira-sync'), line!)).toMatchObject({
      state: 'enabled',
      match: { matchedBy: 'name', pluginKey: 'jira-sync@demo-market' },
      reason: null,
    });
    expect(
      judgeCell(entry('jira', ['claude'], { claude: 'jira-sync@demo-market' }), line!).match,
    ).toEqual({ matchedBy: 'id', pluginKey: 'jira-sync@demo-market' });
  });

  it('is installed-disabled for a false key and not-applied without one (AC4.2.2)', () => {
    const [line] = linesOf([orders()]);
    expect(judgeCell(entry('figma-handoff'), line!).state).toBe('installed-disabled');
    expect(judgeCell(entry('confluence-publish'), line!)).toMatchObject({
      state: 'not-applied',
      match: null,
    });
    // A missing settings file is not unreadable: nothing is applied.
    const [empty] = linesOf([
      { sourceId: 'local-x', kind: 'local', harnesses: [harness('.claude')] },
    ]);
    expect(judgeCell(entry('jira-sync'), empty!).state).toBe('not-applied');
  });

  it('is unknown with its reason: no harness folder, or an unreadable settings file (AC4.2.3)', () => {
    const none = linesOf([{ sourceId: 'local-n', kind: 'local', harnesses: [] }]);
    expect(none.map((l) => l.harness)).toEqual(['unknown']);
    expect(judgeCell(entry('jira-sync'), none[0]!)).toMatchObject({
      state: 'unknown',
      reason: 'no-harness-folder',
      reasonFile: null,
    });
    const [broken] = linesOf([orders()], ['local-orders:.claude/settings.json']);
    expect(judgeCell(entry('jira-sync'), broken!)).toMatchObject({
      state: 'unknown',
      reason: 'settings-unreadable',
      reasonFile: '.claude/settings.json',
    });
    // An issue of another source does not count for this representative.
    const [other] = linesOf([orders()], ['git-orders:.claude/settings.json']);
    expect(judgeCell(entry('jira-sync'), other!).state).toBe('enabled');
  });

  it('says unknown for Kiro when offered, not-offered when the catalog does not offer it', () => {
    const lines = linesOf([
      { sourceId: 'local-k', kind: 'local', harnesses: [harness('.claude'), harness('.kiro')] },
    ]);
    const kiro = lines[1]!;
    expect(kiro.harness).toBe('kiro');
    expect(judgeCell(entry('jira-sync', ['claude', 'kiro']), kiro)).toMatchObject({
      state: 'unknown',
      reason: 'harness-unsupported',
    });
    expect(judgeCell(entry('jira-sync', ['claude']), kiro).state).toBe('not-offered');
    // not-offered comes first, even for a line that cannot be judged.
    const [broken] = linesOf([orders()], ['local-orders:.claude/settings.json']);
    expect(judgeCell(entry('jira-sync', ['kiro']), broken!).state).toBe('not-offered');
    const odd = linesOf([
      { sourceId: 'local-o', kind: 'local', harnesses: [harness('.zed', { harness: 'zed' })] },
    ]);
    expect(judgeCell(entry('jira-sync'), odd[0]!)).toMatchObject({
      state: 'unknown',
      reason: 'unknown-harness',
    });
  });

  it("adds this computer's install note for local sources only (BR46.3)", () => {
    const [local] = linesOf([
      orders({ installedHere: ['confluence-publish@demo-market', 'figma-handoff@demo-market'] }),
    ]);
    expect(judgeCell(entry('confluence-publish'), local!)).toMatchObject({
      state: 'not-applied',
      installedHere: true,
    });
    expect(judgeCell(entry('jira-sync'), local!)).toMatchObject({
      state: 'enabled',
      installedHere: false,
    });
    const [git] = linesOf([orders({ installedHere: null }, 'git-hosting')]);
    expect(judgeCell(entry('jira-sync'), git!).installedHere).toBeNull();
  });

  it('counts plugins enabled out of those offered: 1/4 for the demo orders (BR51.1)', () => {
    const lines = linesOf([orders()]);
    const entries = [
      entry('jira-sync', ['claude', 'kiro']),
      entry('confluence-publish'),
      entry('figma-handoff'),
      entry('slack-digest'),
      entry('kiro-only', ['kiro']),
    ];
    const states = entries.map((e) => lines.map((l) => judgeCell(e, l).state));
    expect(summarizeRow(entries, lines, (e, l) => states[e]![l]!)).toEqual({
      enabled: 1,
      offered: 4,
      unknownReason: null,
    });
  });

  it('gives 0/0 for an empty catalog and the reason when no line can be judged', () => {
    const lines = linesOf([orders()]);
    expect(summarizeRow([], lines, () => 'not-applied')).toEqual({
      enabled: 0,
      offered: 0,
      unknownReason: null,
    });
    const none = linesOf([{ sourceId: 'local-n', kind: 'local', harnesses: [] }]);
    expect(summarizeRow([entry('a')], none, () => 'unknown')).toEqual({
      enabled: 0,
      offered: 0,
      unknownReason: 'no-harness-folder',
    });
    const kiroOnly = linesOf([
      { sourceId: 'local-k', kind: 'local', harnesses: [harness('.kiro')] },
    ]);
    expect(summarizeRow([entry('a')], kiroOnly, () => 'unknown').unknownReason).toBe(
      'harness-unsupported',
    );
  });

  it('never uses the harness data selectedPlugins, and keeps clonesDiffer on the line', () => {
    const lines = linesOf([
      {
        sourceId: 'local-a',
        kind: 'local',
        harnesses: [harness('.claude', { selectedPlugins: ['jira-sync'], enabledPlugins: [] })],
      },
      {
        sourceId: 'git-b',
        kind: 'git-hosting',
        harnesses: [harness('.claude', { enabledPlugins: ['jira-sync@m'] })],
      },
    ]);
    expect(judgeCell(entry('jira-sync'), lines[0]!)).toMatchObject({
      state: 'not-applied',
      clonesDiffer: true,
    });
  });
});
