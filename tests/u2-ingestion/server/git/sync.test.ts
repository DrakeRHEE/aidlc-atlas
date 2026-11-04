// Git hosting sync (BR12.2-BR12.4, AC1.2.1-AC1.2.4, NFR1.18, NFR2.9, NFR5.3, NFR6.21).
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createGitSync,
  MARKER,
  type GitSource,
} from '../../../../src/server/source-registry/git/sync.ts';
import { listFiles } from '../../../u1-walking-skeleton/server/helpers/demo.ts';
import { memoryLogger } from '../../../u1-walking-skeleton/server/helpers/log.ts';
import { startFakeGitServer, type FakeGitServer } from '../../fixtures/fake-git-server.ts';
import { appendCommit, smallRepo, type SynthRepo } from '../../fixtures/synth.ts';
import {
  makeTestToken,
  makeTmpDataDir,
  TEST_TOKEN_VAR,
  type TmpDataDir,
} from '../../fixtures/tmp-data-dir.ts';
import { makeTmpDir, removeDir } from '../../fixtures/workspace-builder.ts';

let repoTmp: string;
let repo: SynthRepo;
let data: TmpDataDir;
const servers: FakeGitServer[] = [];

beforeAll(async () => {
  repoTmp = makeTmpDir();
  repo = await smallRepo(repoTmp, 'served');
}, 60_000);
afterAll(() => removeDir(repoTmp));
beforeEach(() => {
  data = makeTmpDataDir();
  mkdirSync(data.dataDir, { mode: 0o700 });
});
afterEach(async () => {
  for (const s of servers.splice(0)) await s.close();
  data.cleanup();
});

async function server(options: Partial<Parameters<typeof startFakeGitServer>[0]> = {}) {
  const s = await startFakeGitServer({ repoDir: repo.dir, ...options });
  servers.push(s);
  return s;
}

const SOURCE_ID = 'git-00000000abcd';
const source = (
  s: FakeGitServer,
  tokenEnvVar: string | null = null,
  sourceId = SOURCE_ID,
): GitSource => ({
  sourceId,
  location: s.url,
  tokenEnvVar,
});

function makeSync(extra: Partial<Parameters<typeof createGitSync>[0]> = {}) {
  const log = memoryLogger();
  return { log, git: createGitSync({ dataDir: data.dataDir, logger: log.logger, ...extra }) };
}

const repos = () => join(data.dataDir, 'repos');
const tmpFolders = () => readdirSync(repos()).filter((n) => n.startsWith('.tmp-'));

describe('Git hosting sync', () => {
  it('clones into repos/<sourceId>/ with the completion marker (BR12.2, AC1.2.1)', async () => {
    const s = await server();
    const { git, log } = makeSync();
    const result = await git.sync(source(s));
    expect(result).toMatchObject({ result: 'clone', usable: true });
    expect(existsSync(join(repos(), SOURCE_ID, MARKER))).toBe(true);
    expect(existsSync(join(repos(), SOURCE_ID, repo.auditFiles[0]!))).toBe(true);
    expect(tmpFolders()).toEqual([]);
    expect(log.lines().find((l) => l.event === 'git-sync')).toMatchObject({
      result: 'clone',
      host: new URL(s.url).host,
    });
  });

  it('fetches new commits into an existing clone and checks them out', async () => {
    const s = await server();
    const { git } = makeSync();
    await git.sync(source(s));
    await appendCommit(repo, repo.auditFiles[0]!, 40);
    const result = await git.sync(source(s));
    expect(result).toMatchObject({ result: 'fetch', usable: true });
    const cloned = readFileSync(join(repos(), SOURCE_ID, repo.auditFiles[0]!), 'utf8');
    expect(cloned).toBe(readFileSync(join(repo.dir, repo.auditFiles[0]!), 'utf8'));
  });

  it('reports auth-failed on 401 without retrying (AC1.2.2)', async () => {
    const s = await server({ behaviour: { requirePassword: 'right-token-value' } });
    const { git } = makeSync({ env: { [TEST_TOKEN_VAR]: 'wrong-token-value' } });
    const result = await git.sync(source(s, TEST_TOKEN_VAR));
    expect(result).toMatchObject({ result: 'failed', reason: 'auth-failed', usable: false });
    expect(s.requests.length).toBeLessThanOrEqual(2);
  });

  it('keeps the previous clone when a fetch fails in the network phase (NFR6.21 b)', async () => {
    const s = await server();
    const { git } = makeSync();
    await git.sync(source(s));
    s.setBehaviour({ requirePassword: 'needed-now' });
    const result = await git.sync(source(s));
    expect(result).toMatchObject({ result: 'failed', reason: 'auth-failed', usable: true });
    expect(existsSync(join(repos(), SOURCE_ID, MARKER))).toBe(true);
  });

  it('marks a clone unusable when local writing is stopped, then clones anew (NFR6.21 c)', async () => {
    const s = await server();
    await makeSync().git.sync(source(s));
    await appendCommit(repo, repo.auditFiles[1]!, 60);
    const stopped = await makeSync({ localMs: 0 }).git.sync(source(s));
    expect(stopped).toMatchObject({ result: 'failed', reason: 'timeout', usable: false });
    expect(existsSync(join(repos(), SOURCE_ID, MARKER))).toBe(false);
    const again = await makeSync().git.sync(source(s));
    expect(again).toMatchObject({ result: 'clone', usable: true });
  });

  it('removes the temporary folder of an interrupted clone at once (NFR6.21 a)', async () => {
    const s = await server({ behaviour: { stallAfterBytes: 50 } });
    const result = await makeSync({ idleMs: 300 }).git.sync(source(s));
    expect(result).toMatchObject({ result: 'failed', reason: 'timeout', usable: false });
    expect(tmpFolders()).toEqual([]);
    expect(existsSync(join(repos(), SOURCE_ID))).toBe(false);
    s.setBehaviour({});
    expect(await makeSync().git.sync(source(s))).toMatchObject({ result: 'clone', usable: true });
  });

  it('runs at most 3 syncs at once (NFR1.18)', async () => {
    const s = await server({ behaviour: { latencyMs: 150 } });
    const { git } = makeSync();
    const ids = [
      'git-000000000001',
      'git-000000000002',
      'git-000000000003',
      'git-000000000004',
      'git-000000000005',
    ];
    const results = await Promise.all(ids.map((id) => git.sync(source(s, null, id))));
    expect(results.every((r) => r.result === 'clone')).toBe(true);
    expect(s.maxConcurrent()).toBe(3);
  });

  it('keeps the token out of the data folder, logs and results (NFR2.9, AC1.2.4)', async () => {
    const token = makeTestToken();
    const s = await server({ behaviour: { requirePassword: token } });
    const { git, log } = makeSync({ env: { [TEST_TOKEN_VAR]: token } });
    const ok = await git.sync(source(s, TEST_TOKEN_VAR));
    expect(ok.result).toBe('clone');
    expect(s.requests.some((r) => r.authorization?.startsWith('Basic '))).toBe(true);
    s.setBehaviour({ requirePassword: 'other' });
    const failed = await git.sync(source(s, TEST_TOKEN_VAR));
    expect(failed.result).toBe('failed');
    for (const rel of listFiles(data.dataDir)) {
      expect(readFileSync(join(data.dataDir, rel)).includes(token), rel).toBe(false);
    }
    expect(log.text()).not.toContain(token);
    expect(JSON.stringify([ok, failed])).not.toContain(token);
  });

  it('removes only the clone folder, leaving files its links point to (NFR5.3)', async () => {
    const s = await server();
    const { git } = makeSync();
    await git.sync(source(s));
    const outside = join(data.base, 'outside');
    mkdirSync(outside);
    writeFileSync(join(outside, 'keep.txt'), 'keep');
    symlinkSync(outside, join(repos(), SOURCE_ID, 'link-out'));
    await git.removeClone(SOURCE_ID);
    expect(existsSync(join(repos(), SOURCE_ID))).toBe(false);
    expect(readFileSync(join(outside, 'keep.txt'), 'utf8')).toBe('keep');
    await git.removeClone('../../etc');
    expect(existsSync(repos())).toBe(true);
  });
});
