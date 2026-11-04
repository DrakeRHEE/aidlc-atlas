// C11 listProjects() added by U6 to U3's directory.ts (BR46.0, W27, NFR6.53): every project of
// the snapshot with its U3 name, organization (assignments applied, BR16.6 suffix) and the
// sources it was read from. The real createU3 on the real U2 settings in a temporary folder.
import { afterEach, describe, expect, it } from 'vitest';
import { createU3 } from '../../../src/server/u3-hierarchy-people/register.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import {
  openSettingsDouble,
  type SettingsDouble,
} from '../../u3-hierarchy-people/fixtures/settings-double.ts';
import {
  governanceSnapshot,
  intent,
  mutableStore,
  spaceRecord,
  type ProjectSpec,
} from '../fixtures/governance-builder.ts';

const doubles: SettingsDouble[] = [];
afterEach(() => {
  for (const d of doubles.splice(0)) d.cleanup();
});

async function u3For(projects: readonly ProjectSpec[]) {
  const snapshot = governanceSnapshot(projects);
  const double = await openSettingsDouble({ dataMode: snapshot.dataMode });
  doubles.push(double);
  const store = mutableStore(snapshot);
  const u3 = createU3({
    store,
    settings: double.settings,
    appRoot: APP_ROOT,
    logger: double.log.logger,
  });
  return { u3, store };
}

describe('C11 listProjects (U6)', () => {
  it('lists every project, those without intents too, with U3 name and organization', async () => {
    const { u3 } = await u3For([
      { name: 'orders', spaces: [spaceRecord('default', [intent('checkout')])] },
      { name: 'empty-repo', org: 'demo-other', spaces: [spaceRecord('default')] },
    ]);
    const list = await u3.directory.listProjects();
    // U3's project order: by name.
    expect(list.map((p) => [p.projectKey, p.label, p.orgKey, p.orgName])).toEqual([
      ['github.com/demo-other/empty-repo', 'empty-repo', 'github.com/demo-other', 'demo-other'],
      ['github.com/demo-sample/orders', 'orders', 'github.com/demo-sample', 'demo-sample'],
    ]);
  });

  it('gives every source of a project read from two clones, with its kind', async () => {
    const { u3 } = await u3For([
      { name: 'orders', sourceId: 'local-orders-a', kind: 'local' },
      { name: 'orders', sourceId: 'git-orders-b', kind: 'git-hosting' },
      { name: 'demo', sourceId: 'demo-fixture-x', kind: 'demo-fixture' },
    ]);
    const list = await u3.directory.listProjects();
    const orders = list.find((p) => p.label === 'orders');
    expect(orders?.sources).toEqual([
      { sourceId: 'local-orders-a', kind: 'local' },
      { sourceId: 'git-orders-b', kind: 'git-hosting' },
    ]);
    expect(list.find((p) => p.label === 'demo')?.sources).toEqual([
      { sourceId: 'demo-fixture-x', kind: 'demo' },
    ]);
  });

  it('follows an organization assignment', async () => {
    const { u3, store } = await u3For([{ name: 'orders' }, { name: 'billing' }]);
    const { dir } = await u3.runtime.cache.directory();
    await u3.runtime.assignments.assign(
      store.get().dataMode,
      { projectKey: 'github.com/demo-sample/orders', orgName: 'Platform Team' },
      dir.orgs,
    );
    const orders = (await u3.directory.listProjects()).find((p) => p.label === 'orders');
    expect(orders?.orgKey.startsWith('admin/')).toBe(true);
    expect(orders?.orgName).toBe('Platform Team');
  });

  it('gives the U3 display name with its suffix when two organizations share a name', async () => {
    const { u3, store } = await u3For([{ name: 'orders', org: 'acme' }, { name: 'web' }]);
    const { dir } = await u3.runtime.cache.directory();
    await u3.runtime.assignments.assign(
      store.get().dataMode,
      { projectKey: 'github.com/demo-sample/web', orgName: 'acme' },
      dir.orgs,
    );
    const names = (await u3.directory.listProjects()).map((p) => [p.label, p.orgName]);
    expect(names).toContainEqual(['orders', 'acme (github.com)']);
    expect(names).toContainEqual(['web', 'acme (관리자)']);
  });

  it('gives a new list when the snapshot changes', async () => {
    const { u3, store } = await u3For([{ name: 'orders' }]);
    expect((await u3.directory.listProjects()).map((p) => p.label)).toEqual(['orders']);
    store.set(governanceSnapshot([{ name: 'orders' }, { name: 'payments' }], { snapshotId: 's2' }));
    expect((await u3.directory.listProjects()).map((p) => p.label)).toEqual(['orders', 'payments']);
  });
});
