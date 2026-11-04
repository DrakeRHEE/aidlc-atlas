// Result cache and the C11 door (NFR6.23, NFR1.24, NFR1.27, BR18.9, BR25.1).
import { afterEach, describe, expect, it } from 'vitest';
import type { AppSettings } from '../../../src/server/app-settings/index.ts';
import { nodeWriteOps } from '../../../src/server/app-settings/sections.ts';
import { U3Cache } from '../../../src/server/u3-hierarchy-people/cache.ts';
import { AssignmentStore } from '../../../src/server/u3-hierarchy-people/directory/assignments.ts';
import { createDirectoryQuery } from '../../../src/server/u3-hierarchy-people/directory.ts';
import { MappingStore } from '../../../src/server/u3-hierarchy-people/people/mapping-store.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { openSettingsDouble, type SettingsDouble } from '../fixtures/settings-double.ts';
import {
  auditFile,
  intentWithFiles,
  mutableStore,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../fixtures/snapshot-builder.ts';

const doubles: SettingsDouble[] = [];
afterEach(() => {
  for (const d of doubles.splice(0)) d.cleanup();
});

const KIM = { name: 'Kim Minji', email: 'kim@example.com' };

function demoSnapshot(id: string, extraProject = false) {
  return snapshotOf(
    [
      workspace({
        sourceId: 'a',
        remote: 'https://github.com/acme/web',
        spaces: [spaceRecord('default', [intentWithFiles('one', [auditFile('clone-1', 1, KIM)])])],
      }),
      ...(extraProject ? [workspace({ sourceId: 'b', folderName: 'loose' })] : []),
    ],
    { snapshotId: id, dataMode: 'real' },
  );
}

async function setup(
  options: { ops?: typeof nodeWriteOps; delayReads?: () => Promise<void> } = {},
) {
  const double = await openSettingsDouble({
    dataMode: 'real',
    ...(options.ops ? { ops: options.ops } : {}),
  });
  doubles.push(double);
  const real = double.settings;
  const settings: AppSettings = options.delayReads
    ? {
        ...real,
        readParsedSection: async (name, parse, defaults) => {
          await options.delayReads!();
          return real.readParsedSection(name, parse, defaults);
        },
      }
    : real;
  const store = mutableStore(demoSnapshot('s1'));
  const assignments = new AssignmentStore({ settings, logger: double.log.logger });
  const mapping = new MappingStore({ settings, logger: double.log.logger, appRoot: APP_ROOT });
  const cache = new U3Cache({ store, assignments, mapping, logger: double.log.logger });
  return { store, assignments, mapping, cache, double };
}

describe('U3 result cache', () => {
  it('builds once and serves the second call from the cache (NFR1.24, NFR1.27)', async () => {
    const { cache } = await setup();
    const first = await cache.full();
    const second = await cache.full();
    expect(second.dir).toBe(first.dir);
    expect(second.people).toBe(first.people);
    expect(cache.builds).toEqual({ directory: 1, people: 1 });
  });

  it('rebuilds after a new snapshot, an assignment save or a mapping save (NFR6.23, BR18.9)', async () => {
    const { cache, store, assignments, mapping } = await setup();
    const first = await cache.full();
    store.set(demoSnapshot('s2', true));
    const swapped = await cache.full();
    expect(swapped.dir.projects).toHaveLength(2);
    expect(cache.builds).toEqual({ directory: 2, people: 2 });
    await assignments.assign(
      'real',
      { projectKey: 'github.com/acme/web', orgName: 'Platform' },
      swapped.dir.orgs,
    );
    expect((await cache.directory()).dir.projectByKey.get('github.com/acme/web')?.orgKey).toBe(
      'admin/platform',
    );
    await mapping.save(
      'real',
      {
        people: [
          { personId: 'p-000000000001', displayName: 'Lee Jun', emails: ['lee@example.com'] },
        ],
        cloneLinks: [{ cloneId: 'clone-1', personId: 'p-000000000001' }],
        botOverrides: [],
      },
      null,
    );
    expect((await cache.people()).people.attributions[0]).toMatchObject({
      basis: 'mapping',
      displayName: 'Lee Jun',
    });
    expect(cache.builds).toEqual({ directory: 3, people: 3 });
    expect(first.dir.snapshotId).toBe('s1');
  });

  it('shows the new value on the next GET when a PUT finishes during a GET (NFR6.23)', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { cache, assignments, store } = await setup({ delayReads: () => gate });
    const orgs = [
      {
        orgKey: 'github.com/acme',
        name: 'acme',
        host: 'github.com',
        isUnassigned: false,
        projectCount: 1,
        intentCount: 1,
        displayName: 'acme',
        kind: 'auto' as const,
      },
    ];
    const slowGet = cache.directory();
    const put = assignments.assign(
      'real',
      { projectKey: 'github.com/acme/web', orgName: 'Moved' },
      orgs,
    );
    release();
    const during = await slowGet;
    await put;
    const after = await cache.directory();
    // The GET took its inputs before the save finished: old value under the old version.
    expect(during.assignments.version).toBe(0);
    expect(during.dir.projectByKey.get('github.com/acme/web')?.orgKey).toBe('github.com/acme');
    expect(after.assignments.version).toBe(1);
    expect(after.dir.projectByKey.get('github.com/acme/web')?.orgKey).toBe('admin/moved');
    expect(after.snapshot).toBe(store.get());
  });

  it('keeps the version and the cached result when a save fails', async () => {
    let fail = false;
    const ops = {
      ...nodeWriteOps,
      rename: async (from: string, to: string) => {
        if (fail) throw new Error('disk full (simulated)');
        return nodeWriteOps.rename(from, to);
      },
    };
    const { cache, assignments } = await setup({ ops });
    const before = await cache.directory();
    fail = true;
    await expect(
      assignments.assign(
        'real',
        { projectKey: 'github.com/acme/web', orgName: 'X' },
        before.dir.orgs,
      ),
    ).rejects.toThrow('disk full');
    const after = await cache.directory();
    expect(after.dir).toBe(before.dir);
    expect(after.assignments.version).toBe(before.assignments.version);
    expect(cache.builds.directory).toBe(1);
  });

  it('answers C11 calls from the same results (resolveClone, intentContext, listIntents, person)', async () => {
    const { cache } = await setup();
    const query = createDirectoryQuery(cache);
    const { people } = await cache.people();
    const resolved = await query.resolveClone('github.com/acme/web', 'clone-1');
    const attribution = people.attributions[0]!;
    expect(resolved).toEqual({
      personId: attribution.personId,
      displayName: attribution.displayName,
      basis: attribution.basis,
      isBot: attribution.isBot,
    });
    expect(resolved).toMatchObject({ displayName: 'Kim Minji', basis: 'git' });
    expect(await query.resolveClone('github.com/acme/web', 'unknown')).toEqual({
      personId: null,
      displayName: null,
      basis: 'unresolved',
      isBot: false,
    });
    const intentKey = 'github.com/acme/web/default/261001-one';
    expect(await query.intentContext(intentKey)).toEqual({
      intentKey,
      spaceKey: 'github.com/acme/web/default',
      projectKey: 'github.com/acme/web',
      orgKey: 'github.com/acme',
    });
    expect(await query.intentContext('nope')).toBeNull();
    expect((await query.listIntents({ orgKey: 'github.com/acme' })).map((i) => i.label)).toEqual([
      'one',
    ]);
    expect(await query.person('git:kim@example.com')).toEqual({
      personId: 'git:kim@example.com',
      displayName: 'Kim Minji',
      emails: ['kim@example.com'],
      origin: 'git',
    });
    expect(await query.person('p-ffffffffffff')).toBeNull();
  });

  it('U4: peopleView gives the key and a synchronous resolver of the same people state (NFR6.35)', async () => {
    const { cache, mapping } = await setup();
    const query = createDirectoryQuery(cache);
    const view = await query.peopleView();
    const state = await cache.people();
    expect(view.snapshotId).toBe(state.snapshot.snapshotId);
    expect(view.mappingVersion).toBe(state.mapping.version);
    expect(view.mappingVersion).toBe(mapping.peek('real')?.version);
    expect(view.resolve('github.com/acme/web', 'clone-1')).toEqual(
      await query.resolveClone('github.com/acme/web', 'clone-1'),
    );
    expect(view.resolve('github.com/acme/web', 'unknown')).toMatchObject({ basis: 'unresolved' });
    expect(cache.builds.people).toBe(1);
  });

  it('U4: a view taken before a mapping save keeps its answers; the next view has the new key and names', async () => {
    const { cache, mapping } = await setup();
    const query = createDirectoryQuery(cache);
    const before = await query.peopleView();
    await mapping.save(
      'real',
      {
        people: [
          { personId: 'p-000000000001', displayName: 'Lee Jun', emails: ['lee@example.com'] },
        ],
        cloneLinks: [{ cloneId: 'clone-1', personId: 'p-000000000001' }],
        botOverrides: [],
      },
      null,
    );
    const after = await query.peopleView();
    expect(after.mappingVersion).toBeGreaterThan(before.mappingVersion);
    expect(before.resolve('github.com/acme/web', 'clone-1')).toMatchObject({
      displayName: 'Kim Minji',
      basis: 'git',
    });
    expect(after.resolve('github.com/acme/web', 'clone-1')).toMatchObject({
      displayName: 'Lee Jun',
      basis: 'mapping',
    });
  });
});
