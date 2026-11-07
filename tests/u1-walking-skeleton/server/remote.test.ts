// Remote address reading (BR2.1, BR2.2, BR2.8, NFR2.4, NFR2.8).
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readSources, type WorkspaceRecord } from '../../../src/server/record-reader/index.ts';
import {
  gitConfigWithOrigin,
  makeTmpDir,
  makeWorkspace,
  removeDir,
  writeFiles,
} from './helpers/workspace.ts';

let tmp: string;
beforeEach(() => {
  tmp = makeTmpDir();
});
afterEach(() => {
  removeDir(tmp);
});

async function readWorkspace(root: string) {
  const outcome = await readSources([{ sourceId: 'demo:t', kind: 'demo-fixture', location: root }]);
  const result = outcome.results[0];
  if (result?.status !== 'ok' || result.resultKind === 'plugin-folder')
    throw new Error(`expected ok: ${JSON.stringify(result)}`);
  return { workspace: result.workspace as WorkspaceRecord, issues: result.issues };
}

const marker = (remote: string, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ schemaVersion: 1, remote, ...extra });

describe('remote reading', () => {
  it('prefers the marker file over the Git origin', async () => {
    const root = makeWorkspace(tmp, 'ws', {
      marker: marker('https://github.com/demo-team/app', { displayName: 'Demo App' }),
      gitConfig: gitConfigWithOrigin('https://github.com/other/repo.git'),
    });
    const { workspace, issues } = await readWorkspace(root);
    expect(workspace).toMatchObject({
      remote: 'https://github.com/demo-team/app',
      remoteSource: 'marker',
      markerDisplayName: 'Demo App',
    });
    expect(issues).toEqual([]);
  });

  it('ignores a broken marker, reports invalid-marker and falls back to Git (BR2.2)', async () => {
    for (const bad of [
      '{ broken',
      marker('file:///tmp/local'),
      JSON.stringify({ schemaVersion: 2, remote: 'https://github.com/a/b' }),
      marker(`https://github.com/a/${'x'.repeat(2050)}`),
    ]) {
      const root = makeWorkspace(makeTmpDir(), 'ws', {
        marker: bad,
        gitConfig: gitConfigWithOrigin('git@github.com:fallback/repo.git'),
      });
      const { workspace, issues } = await readWorkspace(root);
      expect(workspace.remoteSource).toBe('git');
      expect(workspace.remote).toBe('github.com:fallback/repo.git');
      expect(issues).toEqual([
        {
          sourceId: 'demo:t',
          filePath: 'atlas-workspace.json',
          line: null,
          reason: 'invalid-marker',
        },
      ]);
      removeDir(join(root, '..'));
    }
  });

  it('reads the origin url from the root .git/config as text', async () => {
    const root = makeWorkspace(tmp, 'ws', {
      gitConfig: [
        '[remote "upstream"]',
        '\turl = https://github.com/upstream/repo.git',
        gitConfigWithOrigin('ssh://git@example.test:2222/team/repo.git'),
      ].join('\n'),
    });
    const { workspace } = await readWorkspace(root);
    expect(workspace).toMatchObject({
      remoteSource: 'git',
      remote: 'ssh://example.test:2222/team/repo.git',
    });
  });

  it('follows a worktree .git file through gitdir and commondir to the main .git/config', async () => {
    const main = makeWorkspace(tmp, 'main', {
      gitConfig: gitConfigWithOrigin('https://github.com/demo-team/main.git'),
    });
    writeFiles(main, { '.git/worktrees/feature/commondir': '../..\n' });
    const worktree = makeWorkspace(tmp, 'feature');
    writeFiles(worktree, { '.git': 'gitdir: ../main/.git/worktrees/feature\n' });
    expect((await readWorkspace(worktree)).workspace).toMatchObject({
      remoteSource: 'git',
      remote: 'https://github.com/demo-team/main.git',
    });

    // A submodule's .git file points at .git/modules/<name>: not a folder named .git.
    writeFiles(main, {
      '.git/modules/sub/config': gitConfigWithOrigin('https://github.com/x/sub.git'),
    });
    const sub = makeWorkspace(tmp, 'sub');
    writeFiles(sub, { '.git': 'gitdir: ../main/.git/modules/sub\n' });
    expect((await readWorkspace(sub)).workspace.remoteSource).toBe('none');
  });

  it('never runs commands from the repository config such as core.fsmonitor (NFR2.8)', async () => {
    const proof = join(tmp, 'fsmonitor-ran');
    const root = makeWorkspace(tmp, 'ws', {
      gitConfig: gitConfigWithOrigin(
        'https://github.com/demo-team/app.git',
        `\tfsmonitor = touch ${proof}\n\thooksPath = ${tmp}`,
      ),
    });
    writeFiles(root, { '.git/hooks/post-checkout': `#!/bin/sh\ntouch ${proof}\n` });
    const { workspace } = await readWorkspace(root);
    expect(workspace.remote).toBe('https://github.com/demo-team/app.git');
    expect(existsSync(proof)).toBe(false);
  });

  it('removes user names, passwords and tokens from remote addresses (BR2.8, NFR2.4)', async () => {
    const tokenRoot = makeWorkspace(tmp, 'token', {
      gitConfig: gitConfigWithOrigin('https://user:secret-token-123@github.com/demo-team/app.git'),
    });
    const scpRoot = makeWorkspace(tmp, 'scp', {
      marker: marker('deploy@example.test:team/repo.git'),
    });
    const token = await readWorkspace(tokenRoot);
    const scp = await readWorkspace(scpRoot);
    expect(token.workspace.remote).toBe('https://github.com/demo-team/app.git');
    expect(JSON.stringify(token)).not.toContain('secret-token-123');
    expect(scp.workspace.remote).toBe('example.test:team/repo.git');
  });

  it('does not inherit a Git repository from a parent folder', async () => {
    writeFiles(tmp, { '.git/config': gitConfigWithOrigin('https://github.com/parent/repo.git') });
    const child = join(tmp, 'nested', 'child');
    mkdirSync(join(child, 'aidlc', 'spaces'), { recursive: true });
    const { workspace } = await readWorkspace(child);
    expect(workspace).toMatchObject({ remote: null, remoteSource: 'none' });
  });
});
