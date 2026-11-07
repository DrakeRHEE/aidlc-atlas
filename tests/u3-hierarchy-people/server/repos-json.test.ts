// repos.json bundles (BR17.1, BR17.2, NFR2.21, NFR5.5, NFR11.4). Real files in a temporary
// workspace; Git never runs.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  readSources,
  stripJsonComments,
  type ReadIssue,
  type WorkspaceRecord,
} from '../../../src/server/record-reader/index.ts';
import { listFiles } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import {
  gitConfigWithOrigin,
  makeTmpDir,
  makeWorkspace,
  removeDir,
  writeFiles,
} from '../../u1-walking-skeleton/server/helpers/workspace.ts';

// Timing targets get the 2x GitHub Actions allowance (U3 performance-requirements.md, as U1).
const ALLOW = process.env.CI ? 2 : 1;

let tmp: string;
beforeEach(() => {
  tmp = makeTmpDir('atlas-repos-');
});
afterEach(() => removeDir(tmp));

async function readBundle(
  files: Record<string, string>,
): Promise<{ workspace: WorkspaceRecord; issues: readonly ReadIssue[]; root: string }> {
  const root = makeWorkspace(tmp, 'bundle', {
    marker: JSON.stringify({ schemaVersion: 1, remote: 'https://github.com/demo-team/bundle' }),
  });
  writeFiles(root, files);
  const outcome = await readSources([{ sourceId: 'local-bundle', kind: 'local', location: root }]);
  const result = outcome.results[0];
  if (result?.status !== 'ok' || result.resultKind === 'plugin-folder')
    throw new Error('the bundle workspace was not read');
  return { workspace: result.workspace, issues: result.issues, root };
}

const reasons = (issues: readonly ReadIssue[]) =>
  issues.filter((i) => i.filePath.startsWith('repos.json')).map((i) => i.reason);

describe('repos.json bundles', () => {
  it('reads url entries in file order with the user info removed', async () => {
    const { workspace, issues } = await readBundle({
      'repos.json': JSON.stringify({
        org: 'demo-team',
        repos: [
          { name: 'web', url: 'https://someone:tok_SECRET@github.com/demo-team/web.git' },
          { name: 'api', url: 'git@github.com:demo-team/api.git', branch: 'main' },
        ],
      }),
    });
    expect(workspace.repositories).toEqual([
      'https://github.com/demo-team/web.git',
      'github.com:demo-team/api.git',
    ]);
    expect(JSON.stringify(workspace)).not.toContain('tok_SECRET');
    expect(reasons(issues)).toEqual([]);
  });

  it('reads the origin of <root>/<name>/.git/config for entries without a url', async () => {
    const { workspace } = await readBundle({
      'repos.json': JSON.stringify({ org: 'x', repos: [{ name: 'svc' }] }),
      'svc/.git/config': gitConfigWithOrigin('https://github.com/demo-team/svc'),
    });
    expect(workspace.repositories).toEqual(['https://github.com/demo-team/svc']);
  });

  it('leaves out entries without an address, and is empty without repos.json', async () => {
    const { workspace } = await readBundle({
      'repos.json': JSON.stringify({
        org: 'x',
        repos: [{ name: 'no-git-here' }, { name: 'web', url: 'https://github.com/demo-team/web' }],
      }),
    });
    expect(workspace.repositories).toEqual(['https://github.com/demo-team/web']);
    removeDir(tmp);
    tmp = makeTmpDir('atlas-repos-');
    const plain = await readBundle({});
    expect(plain.workspace.repositories).toEqual([]);
    expect(reasons(plain.issues)).toEqual([]);
  });

  it('accepts // and /* */ comments but keeps // inside strings', async () => {
    const { workspace, issues } = await readBundle({
      'repos.json': [
        '// bundle of the demo team',
        '{',
        '  "org": "demo-team", /* the owner */',
        '  "repos": [',
        '    { "name": "web", "url": "https://github.com/demo-team/web" } // first',
        '  ]',
        '}',
      ].join('\n'),
    });
    expect(workspace.repositories).toEqual(['https://github.com/demo-team/web']);
    expect(reasons(issues)).toEqual([]);
  });

  it('counts broken JSON, an unclosed comment, over 1 MB and 1,001 entries as unreadable-file', async () => {
    const cases: Record<string, string> = {
      broken: '{ "repos": [ { "name": "web", } ',
      unclosed: '{ "repos": [] } /* never closed',
      big: JSON.stringify({ repos: [] }) + ' '.repeat(1024 * 1024 + 1),
      many: JSON.stringify({ repos: Array.from({ length: 1001 }, (_, i) => ({ name: `r${i}` })) }),
      shape: JSON.stringify({ repos: [{ name: 7 }] }),
    };
    for (const [label, text] of Object.entries(cases)) {
      removeDir(tmp);
      tmp = makeTmpDir('atlas-repos-');
      const { workspace, issues } = await readBundle({ 'repos.json': text });
      expect(workspace.repositories, label).toEqual([]);
      expect(reasons(issues), label).toEqual(['unreadable-file']);
    }
  });

  it('skips an entry whose name is not one path segment with unsafe-path', async () => {
    const { workspace, issues } = await readBundle({
      'repos.json': JSON.stringify({
        org: 'x',
        repos: [{ name: '../x' }, { name: 'ok', url: 'https://github.com/demo-team/ok' }],
      }),
      '../x/.git/config': gitConfigWithOrigin('https://github.com/outside/x'),
    });
    expect(workspace.repositories).toEqual(['https://github.com/demo-team/ok']);
    expect(reasons(issues)).toEqual(['unsafe-path']);
  });

  it('never runs core.fsmonitor and leaves every file unchanged (NFR5.5)', async () => {
    const marker = join(tmp, 'fsmonitor-ran');
    const files = {
      'repos.json': JSON.stringify({ org: 'x', repos: [{ name: 'svc' }] }),
      'svc/.git/config': gitConfigWithOrigin(
        'https://github.com/demo-team/svc',
        `\tfsmonitor = touch ${marker}`,
      ),
    };
    const root = makeWorkspace(tmp, 'bundle', {});
    writeFiles(root, files);
    const hashAll = () =>
      listFiles(root).map((f) => [
        f,
        createHash('sha256')
          .update(readFileSync(join(root, f)))
          .digest('hex'),
      ]);
    const before = hashAll();
    const outcome = await readSources([{ sourceId: 'local-b', kind: 'local', location: root }]);
    const result = outcome.results[0];
    expect(result?.status).toBe('ok');
    if (result?.status === 'ok' && result.resultKind !== 'plugin-folder') {
      expect(result.workspace.repositories).toEqual(['https://github.com/demo-team/svc']);
    }
    expect(existsSync(marker)).toBe(false);
    expect(hashAll()).toEqual(before);
  });

  it('decides a 5 MB comment within 100 ms, linearly and without regular expressions', async () => {
    const huge = `/*${'x'.repeat(5 * 1024 * 1024)}*/ { "repos": [] }`;
    const started = performance.now();
    const stripped = stripJsonComments(huge);
    expect(performance.now() - started).toBeLessThan(100 * ALLOW);
    expect(JSON.parse(stripped ?? 'null')).toEqual({ repos: [] });
    expect(stripJsonComments(`/*${'x'.repeat(5 * 1024 * 1024)}`)).toBeNull();
    const fileStarted = performance.now();
    const { workspace, issues } = await readBundle({ 'repos.json': huge });
    expect(performance.now() - fileStarted).toBeLessThan(1000 * ALLOW);
    expect(workspace.repositories).toEqual([]);
    expect(reasons(issues)).toEqual(['unreadable-file']);
  });
});
