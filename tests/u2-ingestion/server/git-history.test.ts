// Git history of a local workspace (BR12.5, BR12.6, NFR1.21, NFR2.14, NFR2.15, NFR5.2).
import { createHash } from 'node:crypto';
import * as nodeFs from 'node:fs';
import { chmodSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import git from 'isomorphic-git';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  createReadOnlyGitFs,
  readSources,
  ReadOnlyFsError,
} from '../../../src/server/record-reader/index.ts';
import { readGitHistory } from '../../../src/server/record-reader/git-history.ts';
import { listFiles } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { appendCommit, synthGitRepo, type SynthRepo } from '../fixtures/synth.ts';
import { makeTmpDir, removeDir, writeFiles } from '../fixtures/workspace-builder.ts';

const STAMP = '.claude/tools/data/aidlc-stamp.json';
let tmp: string;
let repo: SynthRepo;

beforeAll(async () => {
  tmp = makeTmpDir();
  repo = await synthGitRepo(tmp, 'repo', { commits: 30, files: 6, stampChanges: 3, intents: 3 });
}, 60_000);
afterAll(() => removeDir(tmp));
afterEach(() => vi.useRealTimers());

const history = (root: string, extra: Partial<Parameters<typeof readGitHistory>[0]> = {}) =>
  readGitHistory({ root, targets: repo.auditFiles, stampPaths: [STAMP], ...extra });

function treeHash(dir: string): string {
  const hash = createHash('sha256');
  for (const rel of listFiles(dir)) {
    const full = join(dir, rel);
    hash.update(`${rel}:${statSync(full).mtimeMs}:`).update(readFileSync(full));
  }
  return hash.digest('hex');
}

describe('Git history', () => {
  it('finds the first-commit author of every audit file (BR12.5)', async () => {
    const result = await history(repo.dir);
    for (const file of repo.auditFiles) {
      expect(result.authors.get(file), file).toEqual({ author: repo.firstAuthors.get(file) });
    }
  });

  it('collects the version stamp history (BR12.6)', async () => {
    const result = await history(repo.dir);
    expect(result.stamps.get(STAMP)?.map((s) => s.frameworkVersion)).toEqual(repo.stampVersions);
    expect(result.stamps.get(STAMP)?.[0]?.commit).toMatch(/^[0-9a-f]{40}$/);
  });

  it('gives null with a reason for shallow clones, uncommitted files and plain folders', async () => {
    const shallow = await synthGitRepo(tmp, 'shallow', {
      commits: 3,
      files: 1,
      stampChanges: 1,
      intents: 1,
    });
    writeFileSync(join(shallow.dir, '.git', 'shallow'), `${'0'.repeat(40)}\n`);
    expect(
      (
        await readGitHistory({ root: shallow.dir, targets: shallow.auditFiles, stampPaths: [] })
      ).authors.get(shallow.auditFiles[0]!),
    ).toEqual({ author: null, reason: 'shallow' });
    const fresh = 'aidlc/spaces/default/intents/new/audit/x.md';
    writeFiles(repo.dir, { [fresh]: '# AI-DLC Audit Log\n' });
    const result = await history(repo.dir, { targets: [fresh] });
    expect(result.authors.get(fresh)).toEqual({ author: null, reason: 'not-committed' });
    const plain = makeTmpDir();
    try {
      expect(
        (await readGitHistory({ root: plain, targets: ['a.md'], stampPaths: [] })).authors.get(
          'a.md',
        ),
      ).toEqual({ author: null, reason: 'no-git' });
    } finally {
      removeDir(plain);
    }
  });

  it('keeps found authors and only looks at new commits after HEAD moves (NFR1.21)', async () => {
    const cached = await history(repo.dir);
    const reads: string[] = [];
    const same = await history(repo.dir, {
      cache: cached,
      fs: { onCall: (_op, p) => reads.push(String(p)) },
    });
    expect(reads.filter((p) => p.includes('/objects/'))).toEqual([]);
    expect(same.authors).toEqual(cached.authors);
    await appendCommit(repo, repo.auditFiles[0]!, 900);
    const moved = await history(repo.dir, { cache: same });
    expect(moved.head).not.toBe(same.head);
    expect(moved.authors.get(repo.auditFiles[0]!)).toEqual(cached.authors.get(repo.auditFiles[0]!));
  });

  it('never runs core.fsmonitor or hooks of the repository (NFR2.14)', async () => {
    const marker = join(tmp, 'executed-marker');
    const config = readFileSync(join(repo.dir, '.git', 'config'), 'utf8');
    writeFileSync(
      join(repo.dir, '.git', 'config'),
      `${config}\n[core]\n\tfsmonitor = touch ${marker}\n`,
    );
    writeFileSync(join(repo.dir, '.git', 'hooks', 'post-checkout'), `#!/bin/sh\ntouch ${marker}\n`);
    chmodSync(join(repo.dir, '.git', 'hooks', 'post-checkout'), 0o755);
    await readSources([{ sourceId: 'local-0000000000f1', kind: 'local', location: repo.dir }], {
      claudeHome: join(tmp, 'none'),
    });
    await history(repo.dir);
    expect(existsSync(marker)).toBe(false);
  });

  it('stops after the 5 s budget with git-timeout and makes no calls afterwards (NFR2.15)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    let calls = 0;
    const slow =
      <A extends unknown[], R>(fn: (...a: A) => Promise<R>) =>
      async (...args: A): Promise<R> => {
        await new Promise((r) => setTimeout(r, 500));
        return fn(...args);
      };
    const promise = history(repo.dir, {
      fs: {
        onCall: () => {
          calls += 1;
        },
        ops: {
          readFile: slow((p: string, o?: unknown) =>
            nodeFs.promises.readFile(p, o as { encoding?: BufferEncoding }),
          ) as never,
          stat: slow((p: string) => nodeFs.promises.stat(p)),
          lstat: slow((p: string) => nodeFs.promises.lstat(p)),
        },
      },
    });
    await vi.advanceTimersByTimeAsync(5_000);
    await vi.advanceTimersByTimeAsync(500);
    const result = await promise;
    expect(result.authors.get(repo.auditFiles[0]!)).toEqual({
      author: null,
      reason: 'git-timeout',
    });
    const callsAtEnd = calls;
    await vi.advanceTimersByTimeAsync(20_000);
    expect(calls).toBe(callsAtEnd);
  });

  it('refuses every write and leaves .git unchanged while reading (NFR5.2)', async () => {
    const fs = createReadOnlyGitFs(new AbortController().signal);
    await expect(fs.promises.writeFile()).rejects.toBeInstanceOf(ReadOnlyFsError);
    await expect(fs.promises.unlink()).rejects.toBeInstanceOf(ReadOnlyFsError);
    await expect(git.checkout({ fs, dir: repo.dir, ref: 'main', force: true })).rejects.toThrow();
    const before = treeHash(join(repo.dir, '.git'));
    await readSources([{ sourceId: 'local-0000000000f2', kind: 'local', location: repo.dir }], {
      claudeHome: join(tmp, 'none'),
    });
    expect(treeHash(join(repo.dir, '.git'))).toBe(before);
  });
});
