// Source registry (BR8.1-BR8.3, BR8.5, BR8.6, AC1.6.1, AC1.6.2, NFR1.17, NFR2.12).
import { mkdirSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openAppSettings } from '../../../src/server/app-settings/index.ts';
import { readSources, type SourceInput } from '../../../src/server/record-reader/index.ts';
import { RereadManager } from '../../../src/server/reread/manager.ts';
import { snapshotFromOutcome } from '../../../src/server/snapshot/load.ts';
import {
  activeSources,
  assignRoles,
  sourceIdFor,
  validateRegistration,
} from '../../../src/server/source-registry/register.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../fixtures/tmp-data-dir.ts';
import { buildWorkspace } from '../fixtures/workspace-builder.ts';

let tmp: TmpDataDir;
beforeEach(() => {
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
});
afterEach(() => tmp.cleanup());

const marker = (remote: string) => JSON.stringify({ schemaVersion: 1, remote });
const workspace = (name: string, remote: string) =>
  buildWorkspace(tmp.base, name, [{ slug: 'one', dirName: '261001-one' }], {
    marker: marker(remote),
  });

describe('source registry', () => {
  it('rejects each invalid registration with its reason (NFR2.12)', async () => {
    const plain = join(tmp.base, 'plain');
    mkdirSync(plain);
    const cases: Array<[Parameters<typeof validateRegistration>[0], string]> = [
      [{ kind: 'local', location: 'relative/path' }, 'invalid-path'],
      [{ kind: 'local', location: `/${'a'.repeat(2049)}` }, 'invalid-path'],
      [{ kind: 'local', location: join(tmp.base, 'missing') }, 'not-found'],
      [{ kind: 'local', location: plain }, 'no-aidlc-records'],
      [{ kind: 'git-hosting', location: 'http://git.example.com/a/b' }, 'invalid-url'],
      [{ kind: 'git-hosting', location: 'ssh://git.example.com/a/b' }, 'invalid-url'],
      [{ kind: 'git-hosting', location: 'file:///tmp/repo' }, 'invalid-url'],
      [{ kind: 'git-hosting', location: 'https://user:pw@git.example.com/a/b' }, 'invalid-url'],
      [{ kind: 'git-hosting', location: 'https://git.example.com/a/b?x=1' }, 'invalid-url'],
      [{ kind: 'git-hosting', location: 'https://git.example.com/a/b#top' }, 'invalid-url'],
      [
        {
          kind: 'git-hosting',
          location: 'https://git.example.com/a/b',
          tokenEnvVar: 'GITHUB_TOKEN',
        },
        'invalid-token-var',
      ],
    ];
    for (const [input, reason] of cases) {
      const result = await validateRegistration(input);
      expect(result, JSON.stringify(input).slice(0, 80)).toMatchObject({ ok: false, reason });
    }
  });

  it('gives the same registration the same source; adding it twice keeps one (BR8.3)', async () => {
    const root = workspace('ws', 'https://github.com/demo-team/one');
    const a = await validateRegistration({ kind: 'local', location: root });
    const b = await validateRegistration({ kind: 'local', location: `${root}/` });
    if (!a.ok || !b.ok) throw new Error('expected valid');
    expect(a.registration.sourceId).toBe(b.registration.sourceId);
    const settings = await openAppSettings({ dataDir: tmp.dataDir, logger: memoryLogger().logger });
    const reg = { ...a.registration, registeredAt: '2026-11-01T00:00:00.000Z' };
    expect((await settings.addSource(reg)).created).toBe(true);
    expect((await settings.addSource(reg)).created).toBe(false);
    expect(settings.listSources()).toHaveLength(1);
  });

  it('forms source ids from the kind and a 12-digit hash; resolves local paths', async () => {
    const root = workspace('ws', 'https://github.com/demo-team/one');
    const local = await validateRegistration({ kind: 'local', location: root });
    const git = await validateRegistration({
      kind: 'git-hosting',
      location: 'https://Git.Example.com/demo/r/',
      tokenEnvVar: 'AIDLC_ATLAS_X',
    });
    expect(local).toMatchObject({ ok: true, registration: { location: realpathSync(root) } });
    expect(git).toMatchObject({
      ok: true,
      registration: { location: 'https://git.example.com/demo/r', tokenEnvVar: 'AIDLC_ATLAS_X' },
    });
    if (!local.ok || !git.ok) throw new Error('expected valid');
    expect(local.registration.sourceId).toMatch(/^local-[0-9a-f]{12}$/);
    expect(git.registration.sourceId).toBe(
      sourceIdFor('git-hosting', 'https://git.example.com/demo/r'),
    );
    expect(git.registration.sourceId).toMatch(/^git-[0-9a-f]{12}$/);
  });

  it('reads demo sources in demo mode and registered ones in real mode (BR8.5)', () => {
    const demo: SourceInput[] = [
      { sourceId: 'demo:orders', kind: 'demo-fixture', location: '/demo/orders' },
    ];
    const regs = [
      {
        sourceId: 'local-000000000001',
        kind: 'local' as const,
        location: '/work/a',
        registeredAt: 'x',
      },
      {
        sourceId: 'git-000000000002',
        kind: 'git-hosting' as const,
        location: 'https://g.example.com/a',
        registeredAt: 'y',
      },
    ];
    expect(activeSources('demo', demo, regs, (id) => `/data/repos/${id}`)).toEqual(demo);
    expect(
      activeSources('real', demo, regs, (id) => `/data/repos/${id}`).map((s) => s.location),
    ).toEqual(['/work/a', '/data/repos/git-000000000002']);
  });

  it('reads one project once: primary local first, others standby (AC1.6.1, BR8.6)', async () => {
    const remote = 'https://github.com/demo-team/shared';
    const sources: SourceInput[] = [
      {
        sourceId: 'git-0000000000a3',
        kind: 'git-hosting',
        location: workspace('clone', remote),
        registeredAt: '2026-01-01',
      },
      {
        sourceId: 'local-0000000000a2',
        kind: 'local',
        location: workspace('second', remote),
        registeredAt: '2026-03-01',
      },
      {
        sourceId: 'local-0000000000a1',
        kind: 'local',
        location: workspace('first', remote),
        registeredAt: '2026-02-01',
      },
    ];
    const outcome = await readSources(sources, { claudeHome: join(tmp.base, 'none') });
    const { snapshot, roles } = snapshotFromOutcome(outcome, { dataMode: 'real' });
    expect(Object.fromEntries(roles)).toEqual({
      'local-0000000000a1': 'primary',
      'local-0000000000a2': 'standby',
      'git-0000000000a3': 'standby',
    });
    expect(snapshot.projects).toHaveLength(1);
    expect(snapshot.intents).toHaveLength(1);
    expect(snapshot.issues.filter((i) => i.reason === 'duplicate-project')).toEqual([]);
  });

  it('promotes the next source when the primary fails (AC1.6.2)', () => {
    const roles = assignRoles([
      { sourceId: 'local-1', kind: 'local', registeredAt: '1', projectKey: null, ok: false },
      {
        sourceId: 'local-2',
        kind: 'local',
        registeredAt: '2',
        projectKey: 'github.com/x/y',
        ok: true,
      },
      {
        sourceId: 'git-3',
        kind: 'git-hosting',
        registeredAt: '0',
        projectKey: 'github.com/x/y',
        ok: true,
      },
    ]);
    expect(Object.fromEntries(roles)).toEqual({
      'local-1': null,
      'local-2': 'primary',
      'git-3': 'standby',
    });
  });

  it('accepts a 21st source and logs one warn line per read (NFR1.17, NFR6.20)', async () => {
    const log = memoryLogger();
    const settings = await openAppSettings({ dataDir: tmp.dataDir, logger: log.logger });
    await settings.updateSettings({ dataMode: 'real' });
    for (let i = 0; i < 21; i += 1) {
      await settings.addSource({
        sourceId: `git-${String(i).padStart(12, '0')}`,
        kind: 'git-hosting',
        location: `https://git.example.com/demo/r${i}`,
        tokenEnvVar: null,
        registeredAt: new Date(i).toISOString(),
      });
    }
    expect(settings.listSources()).toHaveLength(21);
    const manager = new RereadManager({
      settings,
      demoSources: async () => [],
      git: {
        sync: async () => {
          throw new Error('not used at startup');
        },
        cloneDir: (id) => join(tmp.dataDir, 'repos', id),
        isUsable: async () => false,
        abort: () => undefined,
        removeClone: async () => undefined,
      },
      logger: log.logger,
    });
    manager.request('startup');
    await manager.idle();
    manager.close();
    expect(log.lines().filter((l) => l.event === 'too-many-sources')).toEqual([
      expect.objectContaining({ level: 40, count: 21 }),
    ]);
  });
});
