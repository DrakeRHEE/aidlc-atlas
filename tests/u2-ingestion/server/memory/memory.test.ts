// Memory (NFR1.16, NFR6.22). Runs in the `memory` project: forks with --expose-gc, and the
// test CA trusted for the fake HTTPS Git server. A missing global.gc fails, never skips.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readSources, type SourceInput } from '../../../../src/server/record-reader/index.ts';
import { createGitSync } from '../../../../src/server/source-registry/git/sync.ts';
import { memoryLogger } from '../../../u1-walking-skeleton/server/helpers/log.ts';
import { startFakeGitServer, type FakeGitServer } from '../../fixtures/fake-git-server.ts';
import { smallRepo, synthGitRepo, synthWorkspaces } from '../../fixtures/synth.ts';
import { makeTmpDataDir } from '../../fixtures/tmp-data-dir.ts';
import { makeTmpDir, removeDir } from '../../fixtures/workspace-builder.ts';

const MB = 1024 * 1024;
const gc = (): void => {
  const collect = (globalThis as { gc?: () => void }).gc;
  if (!collect)
    throw new Error('global.gc is missing: the memory project must run with --expose-gc');
  collect();
  collect();
};
const rss = (): number => process.memoryUsage().rss;

let tmp: string;
beforeAll(() => {
  tmp = makeTmpDir();
});
// Removing the synthetic workspaces can exceed the 10 s default hook timeout on a loaded machine.
afterAll(() => removeDir(tmp), 60_000);

describe('memory', () => {
  it('runs with global.gc available (setting check)', () => {
    expect(typeof (globalThis as { gc?: unknown }).gc).toBe('function');
  });

  it('stays at or below 500 MB rss after reading 20,000 entries and Git history (NFR1.16)', async () => {
    const workspaces = synthWorkspaces(tmp);
    const repos = [];
    for (let i = 0; i < 5; i += 1) repos.push(await synthGitRepo(tmp, `mem-git-${i}`));
    const sources: SourceInput[] = [
      ...workspaces.map((w, i) => ({
        sourceId: `local-${String(i).padStart(12, '0')}`,
        kind: 'local' as const,
        location: w.root,
      })),
      ...repos.map((r, i) => ({
        sourceId: `local-0000000g000${i}`,
        kind: 'local' as const,
        location: r.dir,
      })),
    ];
    const outcome = await readSources(sources, { claudeHome: join(tmp, 'none') });
    expect(outcome.results.every((r) => r.status === 'ok')).toBe(true);
    gc();
    const after = rss();
    expect(after / MB).toBeLessThanOrEqual(500);
    // Keep the outcome alive until measured.
    expect(outcome.state?.cursors.size).toBeGreaterThan(0);
  }, 300_000);

  it('peaks at no more than baseline + 8x the received bytes while syncing a 50 MB pack (NFR6.22)', async () => {
    const repo = await smallRepo(tmp, 'big-served', { bigFileBytes: 50 * MB });
    const server: FakeGitServer = await startFakeGitServer({ repoDir: repo.dir });
    try {
      // Warm-up: the fake server writes its pack file once; that work is not the app's.
      const warm = makeTmpDataDir();
      mkdirSync(warm.dataDir, { mode: 0o700 });
      const warmSync = createGitSync({ dataDir: warm.dataDir, logger: memoryLogger().logger });
      expect(
        (
          await warmSync.sync({
            sourceId: 'git-0000000000aa',
            location: server.url,
            tokenEnvVar: null,
          })
        ).result,
      ).toBe('clone');
      warm.cleanup();
      gc();
      const baseline = rss();
      let peak = baseline;
      const sampler = setInterval(() => {
        peak = Math.max(peak, rss());
      }, 10);
      const data = makeTmpDataDir();
      mkdirSync(data.dataDir, { mode: 0o700 });
      try {
        const result = await createGitSync({
          dataDir: data.dataDir,
          logger: memoryLogger().logger,
        }).sync({
          sourceId: 'git-0000000000bb',
          location: server.url,
          tokenEnvVar: null,
        });
        expect(result.result).toBe('clone');
        expect(result.bytes).toBeGreaterThan(50 * MB);
      } finally {
        clearInterval(sampler);
        peak = Math.max(peak, rss());
        data.cleanup();
      }
      // Revised in the CI Pipeline stage: Linux CI measured 272-300 MB for 50 MB (about 6x);
      // the budget is 8x.
      expect((peak - baseline) / MB).toBeLessThanOrEqual(400);
    } finally {
      await server.close();
    }
  }, 300_000);
});
