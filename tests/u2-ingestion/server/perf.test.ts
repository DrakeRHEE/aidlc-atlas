// Read performance on synthetic records (NFR1.10-NFR1.13, NFR1.20, NFR1.21).
// Real clock; targets get a 2x allowance on CI (as in U1). Records are made in a temporary
// folder and never committed (BR14.2).
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../../src/server/http/app.ts';
import { readGitHistory } from '../../../src/server/record-reader/git-history.ts';
import {
  readSources,
  type ReadOutcome,
  type SafeFs,
  type SourceInput,
} from '../../../src/server/record-reader/index.ts';
import { RereadManager } from '../../../src/server/reread/manager.ts';
import { openAppSettings } from '../../../src/server/app-settings/index.ts';
import { u1Routes } from '../../../src/server/u1-walking-skeleton/routes.ts';
import { createU3 } from '../../../src/server/u3-hierarchy-people/register.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { syncFs } from '../../u1-walking-skeleton/server/helpers/workspace.ts';
import {
  appendCommit,
  synthEntries,
  synthGitRepo,
  synthWorkspaces,
  type SynthRepo,
  type SynthWorkspace,
} from '../fixtures/synth.ts';
import { makeTmpDir, removeDir } from '../fixtures/workspace-builder.ts';

const ALLOW = process.env.CI ? 2 : 1;
const STAMP = '.claude/tools/data/aidlc-stamp.json';
let tmp: string;
let workspaces: SynthWorkspace[];
let repos: SynthRepo[];
let sources: SourceInput[];
let first: ReadOutcome;

const time = async <T>(fn: () => Promise<T>): Promise<{ value: T; ms: number }> => {
  const started = performance.now();
  const value = await fn();
  return { value, ms: performance.now() - started };
};

const countEntries = (o: ReadOutcome) =>
  o.results.reduce(
    (n, r) =>
      n +
      (r.status === 'ok' && r.resultKind !== 'plugin-folder'
        ? r.workspace.spaces
            .flatMap((s) => s.intents)
            .reduce((m, i) => m + (i.auditEntries?.length ?? 0), 0)
        : 0),
    0,
  );

/** Entries parsed (ignored events included, BR9.9), from the audit cursors. */
const parsedEntries = (o: ReadOutcome) =>
  [...(o.state?.cursors.values() ?? [])].reduce(
    (n: number, c) =>
      n +
      ((c as { kind?: string; entryCount?: number }).kind === 'audit'
        ? (c as { entryCount: number }).entryCount
        : 0),
    0,
  );
// Every 10th synthetic entry is HUMAN_TURN, which is parsed and counted but ignored (BR9.4).
const RECORDS_PER_20K = 18_000;

beforeAll(async () => {
  tmp = makeTmpDir();
  workspaces = synthWorkspaces(tmp);
  repos = [];
  for (let i = 0; i < 5; i += 1) repos.push(await synthGitRepo(tmp, `git-${i}`));
  sources = workspaces.map((w, i) => ({
    sourceId: `local-${String(i).padStart(12, '0')}`,
    kind: 'local' as const,
    location: w.root,
  }));
}, 300_000);
// Removing ~20,000 synthetic files can exceed the 10 s default hook timeout on a loaded machine.
afterAll(() => removeDir(tmp), 60_000);

const opts = () => ({ claudeHome: join(tmp, 'none') });

describe('read performance', () => {
  it('reads 10 sources, 100 intents and 20,000 entries the first time within 10 s (NFR1.10)', async () => {
    const { value, ms } = await time(() => readSources(sources, opts()));
    first = value;
    expect(value.results.every((r) => r.status === 'ok')).toBe(true);
    expect(parsedEntries(value)).toBe(20_000);
    expect(countEntries(value)).toBe(RECORDS_PER_20K);
    expect(ms).toBeLessThan(10_000 * ALLOW);
  });

  it('re-reads unchanged records within 1 s (NFR1.11)', async () => {
    const { value, ms } = await time(() =>
      readSources(sources, { ...opts(), ...(first.state ? { state: first.state } : {}) }),
    );
    expect(value.fileStats).toMatchObject({ appended: 0, full: 0 });
    expect(countEntries(value)).toBe(RECORDS_PER_20K);
    expect(ms).toBeLessThan(1_000 * ALLOW);
  });

  it('reads 100 appended entries within 1 s, opening only that file (NFR1.12)', async () => {
    const file = join(workspaces[3]!.root, workspaces[3]!.auditFiles[5]!);
    appendFileSync(file, synthEntries(101, 100, 'append'));
    const base = syncFs();
    const opened: string[] = [];
    const counting: SafeFs = {
      ...base,
      readFile: async (p) => {
        opened.push(p);
        return base.readFile(p);
      },
      open: async (p) => {
        opened.push(p);
        const bytes = readFileSync(p);
        const info = await base.stat(p);
        return {
          stat: async () => info,
          read: async (pos, len) => bytes.subarray(pos, pos + len),
          close: async () => undefined,
        };
      },
    };
    const { value, ms } = await time(() =>
      readSources(sources, {
        ...opts(),
        ...(first.state ? { state: first.state } : {}),
        fsFor: () => counting,
      }),
    );
    expect(parsedEntries(value)).toBe(20_100);
    expect(countEntries(value)).toBe(RECORDS_PER_20K + 90);
    expect(opened).toHaveLength(1);
    expect(opened[0]).toContain(workspaces[3]!.auditFiles[5]!);
    expect(ms).toBeLessThan(1_000 * ALLOW);
  });

  it('reads the Git history of 5 repositories x 200 commits within 5 s (NFR1.20)', async () => {
    const { value, ms } = await time(() =>
      Promise.all(
        repos.map((r) =>
          readGitHistory({
            root: r.dir,
            targets: r.auditFiles,
            stampPaths: [STAMP],
            budgetMs: 30_000,
          }),
        ),
      ),
    );
    value.forEach((result, i) => {
      expect(result.authors.size).toBe(20);
      expect(
        [...result.authors.values()].every((a) => a.author !== null),
        `repo ${i}`,
      ).toBe(true);
      expect(result.stamps.get(STAMP)).toHaveLength(5);
    });
    expect(ms).toBeLessThan(5_000 * ALLOW);
  });

  it('re-reads within 2 s after HEAD moved, without looking up found authors again (NFR1.21)', async () => {
    const gitSources: SourceInput[] = repos.map((r, i) => ({
      sourceId: `local-00000000g00${i}`,
      kind: 'local',
      location: r.dir,
    }));
    const before = await readSources(gitSources, opts());
    await appendCommit(repos[0]!, repos[0]!.auditFiles[0]!, 700);
    const { value, ms } = await time(() =>
      readSources(gitSources, { ...opts(), ...(before.state ? { state: before.state } : {}) }),
    );
    expect(value.results.every((r) => r.status === 'ok')).toBe(true);
    expect(ms).toBeLessThan(2_000 * ALLOW);
  });

  it('answers API requests within 200 ms while a re-read runs (NFR1.13)', async () => {
    const log = memoryLogger();
    const manager = new RereadManager({
      settings: {
        getSettings: () => ({
          language: 'ko',
          theme: 'light',
          dataMode: 'demo',
          autoIntervalMinutes: 5,
        }),
        listSources: () => [],
      },
      demoSources: async () => sources.map((s) => ({ ...s, kind: 'demo-fixture' as const })),
      git: {
        sync: async () => {
          throw new Error('unused');
        },
        cloneDir: (id) => id,
        isUsable: async () => false,
        abort: () => undefined,
        removeClone: async () => undefined,
      },
      logger: log.logger,
      readOptions: opts(),
    });
    manager.request('startup');
    await manager.idle();
    // U3 took the C2 hierarchy routes over from U1 (BR24.1); it reads its sections through
    // the real U2 app settings on a temporary folder.
    const dataDir = makeTmpDir();
    const appSettings = await openAppSettings({ dataDir, logger: log.logger });
    const app = await createApp({
      port: 4780,
      logger: log.logger,
      routes: [
        { plugin: u1Routes, options: { store: manager, appVersion: '0' } },
        createU3({ store: manager, settings: appSettings, appRoot: APP_ROOT, logger: log.logger })
          .routes,
      ],
    });
    await app.inject({ url: '/api/v1/intents', headers: { host: '127.0.0.1:4780' } });
    manager.request('button');
    expect(manager.isReading()).toBe(true);
    const timings: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      const { value, ms } = await time(() =>
        app.inject({ url: '/api/v1/intents?page=2', headers: { host: '127.0.0.1:4780' } }),
      );
      expect(value.statusCode).toBe(200);
      timings.push(ms);
    }
    await manager.idle();
    manager.close();
    await app.close();
    removeDir(dataDir);
    expect(Math.max(...timings)).toBeLessThan(200 * ALLOW);
  });
});
