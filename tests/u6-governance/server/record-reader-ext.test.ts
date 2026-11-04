// Record reader addition of U6 (BR52.1, NFR6.53, NFR5.8): false entries of enabledPlugins are
// kept as disabledPlugins, a wrongly shaped enabledPlugins makes the settings file unreadable,
// and the fields U2 already read stay as they were. Real files in a temporary workspace, read
// through the real readSources.
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  hashTree,
  makeTmpDir,
  readWorkspace,
  removeDir,
  writeInstalledPlugins,
  writeWorkspace,
} from '../fixtures/workspaces.ts';

let tmp: string;
let claudeHome: string;
beforeEach(() => {
  tmp = makeTmpDir('atlas-u6-rr-');
  claudeHome = join(tmp, 'claude-home');
});
afterEach(() => removeDir(tmp));

const read = (root: string) => readWorkspace(root, { claudeHome });
const claudeOf = async (root: string) => {
  const result = await read(root);
  const harness = result.workspace.harnesses?.find((h) => h.harnessDir === '.claude');
  if (!harness) throw new Error('expected a .claude harness record');
  return { harness, issues: result.issues };
};

describe('record reader: disabled plugins (BR52.1)', () => {
  it('keeps keys written as false in disabledPlugins and true ones in enabledPlugins', async () => {
    const root = writeWorkspace(tmp, 'ws', {
      harnesses: {
        '.claude': {
          settings: {
            enabledPlugins: { 'jira-sync@demo-market': true, 'figma-handoff@demo-market': false },
          },
        },
      },
    });
    const { harness, issues } = await claudeOf(root);
    expect(harness.enabledPlugins).toEqual(['jira-sync@demo-market']);
    expect(harness.disabledPlugins).toEqual(['figma-handoff@demo-market']);
    expect(issues).toEqual([]);
  });

  it('reads a list as enabled plugins with no disabled ones', async () => {
    const root = writeWorkspace(tmp, 'ws', {
      harnesses: { '.claude': { settings: { enabledPlugins: ['a@m', 'b@m', 3] } } },
    });
    const { harness, issues } = await claudeOf(root);
    expect(harness.enabledPlugins).toEqual(['a@m', 'b@m']);
    expect(harness.disabledPlugins).toEqual([]);
    expect(issues).toEqual([]);
  });

  it('counts an enabledPlugins that is a string or null as an unreadable settings file', async () => {
    for (const value of ['jira-sync', null, 7]) {
      const root = writeWorkspace(tmp, `ws-${String(value)}`, {
        harnesses: { '.claude': { settings: { enabledPlugins: value } } },
      });
      const { harness, issues } = await claudeOf(root);
      expect(harness.enabledPlugins).toEqual([]);
      expect(harness.disabledPlugins).toEqual([]);
      expect(issues).toEqual([
        expect.objectContaining({ filePath: '.claude/settings.json', reason: 'unreadable-file' }),
      ]);
    }
  });

  it('still counts broken JSON once, and a missing settings file not at all', async () => {
    const broken = writeWorkspace(tmp, 'broken', {
      harnesses: { '.claude': { settings: '{ "enabledPlugins": ' } },
    });
    expect((await claudeOf(broken)).issues).toEqual([
      expect.objectContaining({ filePath: '.claude/settings.json', reason: 'unreadable-file' }),
    ]);
    const missing = writeWorkspace(tmp, 'missing', { harnesses: { '.claude': {} } });
    const found = await claudeOf(missing);
    expect(found.issues).toEqual([]);
    expect(found.harness.disabledPlugins).toEqual([]);
  });

  it('leaves enabledPlugins, selectedPlugins, installedHere and the stamp as U2 read them', async () => {
    writeInstalledPlugins(claudeHome, ['jira-sync@demo-market', 'other@demo-market']);
    const root = writeWorkspace(tmp, 'ws', {
      harnesses: {
        '.claude': {
          settings: { enabledPlugins: { 'jira-sync@demo-market': true, 'x@m': false } },
          harnessPlugins: { 'aidlc-figma': true },
          stamp: '2.11.2',
        },
        '.kiro': {},
      },
    });
    const result = await read(root);
    const [claude, kiro] = result.workspace.harnesses ?? [];
    expect(claude).toMatchObject({
      harness: 'claude',
      harnessDir: '.claude',
      stamp: { frameworkVersion: '2.11.2', distribution: 'claude' },
      enabledPlugins: ['jira-sync@demo-market'],
      selectedPlugins: ['aidlc-figma'],
      installedHere: ['jira-sync@demo-market', 'other@demo-market'],
    });
    expect(kiro).toMatchObject({
      harness: 'kiro',
      enabledPlugins: [],
      disabledPlugins: [],
      installedHere: null,
    });
  });

  it('never changes a workspace file while reading (NFR5.8)', async () => {
    const root = writeWorkspace(tmp, 'ws', {
      harnesses: {
        '.claude': { settings: { enabledPlugins: { 'a@m': false } }, stamp: '2.10.0' },
      },
    });
    const before = hashTree(root);
    await read(root);
    await read(root);
    expect(hashTree(root)).toBe(before);
  });
});
