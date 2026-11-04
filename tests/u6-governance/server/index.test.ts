// The U6 judgement cache and request order (reliability-design.md NFR6.51; observability-
// design.md NFR6.54, NFR6.55): reuse, rebuild on catalog / snapshot / mode change, one build for
// concurrent first requests, 409 after five snapshot changes, and the log lines.
import { afterEach, describe, expect, it } from 'vitest';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { Governance } from '../../../src/server/u6-governance/index.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import {
  openSettingsDouble,
  type SettingsDouble,
} from '../../u3-hierarchy-people/fixtures/settings-double.ts';
import { governanceSnapshot, listingsOf, mutableStore } from '../fixtures/governance-builder.ts';
import { call, u6App, type U6App } from '../fixtures/u6-setup.ts';

const doubles: SettingsDouble[] = [];
const apps: U6App[] = [];
afterEach(async () => {
  for (const d of doubles.splice(0)) d.cleanup();
  for (const a of apps.splice(0)) await a.cleanup();
});

async function governanceOver(
  snapshot: Snapshot,
  options: {
    listProjects?: () => ReturnType<typeof listingsOf>;
    slowMs?: number;
    level?: string;
  } = {},
) {
  const double = await openSettingsDouble({
    dataMode: snapshot.dataMode,
    level: options.level ?? 'debug',
  });
  doubles.push(double);
  const store = mutableStore(snapshot);
  let calls = 0;
  const governance = new Governance({
    store,
    settings: double.settings,
    directory: {
      listProjects: async () => {
        calls += 1;
        return options.listProjects?.() ?? listingsOf(store.get());
      },
    },
    logger: double.log.logger,
    env: {},
    appRoot: APP_ROOT,
    ...(options.slowMs !== undefined ? { slowMs: options.slowMs } : {}),
  });
  return { governance, store, double, listCalls: () => calls };
}

const twoProjects = () => governanceSnapshot([{ name: 'orders' }, { name: 'billing' }]);

describe('U6 judgement cache', () => {
  it('reuses the judgement for the same snapshot, catalog and mode', async () => {
    const { governance } = await governanceOver(twoProjects());
    const first = await governance.statusPage({});
    const again = await governance.statusPage({});
    expect(governance.builds).toBe(1);
    expect(again.data).toEqual(first.data);
    await governance.versionSummary();
    await governance.documents({});
    expect(governance.builds).toBe(1);
  });

  it('shows a saved catalog entry as a new column on the next request', async () => {
    const { governance } = await governanceOver(twoProjects());
    const before = await governance.statusPage({});
    expect(before.data.entries).toHaveLength(4);
    const { view } = await governance.catalogView();
    await governance.createEntry(
      { name: 'aaa-new', tool: 't', harnessAvailability: { claude: true } },
      view.updatedAt,
    );
    const after = await governance.statusPage({});
    expect(after.data.entries.map((e) => e.name)[0]).toBe('aaa-new');
    expect(after.data.rows[0]?.cells).toHaveLength(5);
    expect(governance.builds).toBe(2);
  });

  it('builds again when the snapshot or the data mode changes', async () => {
    const { governance, store, double } = await governanceOver(twoProjects());
    await governance.statusPage({});
    store.set(governanceSnapshot([{ name: 'orders' }], { snapshotId: 'snap-2' }));
    expect((await governance.statusPage({})).data.rows).toHaveLength(1);
    expect(governance.builds).toBe(2);
    await double.settings.updateSettings({ dataMode: 'real' });
    store.set(governanceSnapshot([{ name: 'orders' }], { snapshotId: 'snap-2', dataMode: 'real' }));
    const real = await governance.statusPage({});
    // The real mode has its own (empty) catalog.
    expect(real.data.entries).toEqual([]);
    expect(governance.builds).toBe(3);
  });

  it('builds once for concurrent first requests', async () => {
    const { governance } = await governanceOver(twoProjects());
    const answers = await Promise.all([
      governance.statusPage({}),
      governance.versionSummary(),
      governance.documents({}),
      governance.statusPage({ page: 1 }),
    ]);
    expect(answers).toHaveLength(4);
    expect(governance.builds).toBe(1);
  });

  it('answers 409 READ_IN_PROGRESS after five snapshot changes in a row', async () => {
    let n = 0;
    const holder: { store?: ReturnType<typeof mutableStore> } = {};
    const { governance, store, listCalls } = await governanceOver(twoProjects(), {
      listProjects: () => {
        // Every listing happens while a new snapshot is swapped in.
        n += 1;
        holder.store!.set(governanceSnapshot([{ name: 'orders' }], { snapshotId: `moving-${n}` }));
        return [];
      },
    });
    holder.store = store;
    await expect(governance.statusPage({})).rejects.toMatchObject({
      statusCode: 409,
      code: 'READ_IN_PROGRESS',
    });
    expect(listCalls()).toBe(5);
    expect(governance.builds).toBe(0);
  });

  it('logs counts and time only: plugin-status-built / -slow and catalog-saved', async () => {
    const fast = await governanceOver(twoProjects());
    await fast.governance.statusPage({});
    const built = fast.double.log.lines().find((l) => l.msg === 'plugin-status-built');
    expect(built).toMatchObject({
      level: 20,
      event: 'plugin-status-built',
      projects: 2,
      entries: 4,
      lines: 8,
    });
    expect(
      Object.keys(built!)
        .filter((k) => !['level', 'time', 'pid', 'hostname', 'msg'].includes(k))
        .sort(),
    ).toEqual(['entries', 'event', 'lines', 'ms', 'projects', 'unknownLines']);
    const slow = await governanceOver(twoProjects(), { slowMs: -1 });
    await slow.governance.statusPage({});
    expect(slow.double.log.lines().find((l) => l.msg === 'plugin-status-slow')).toMatchObject({
      level: 40,
    });

    const a = await u6App(twoProjects());
    apps.push(a);
    await call(a.app, 'POST', '/api/v1/catalog', {
      payload: { entry: { name: 'logged', tool: 't' }, baseUpdatedAt: null },
    });
    await call(a.app, 'POST', '/api/v1/catalog', {
      payload: { entry: { name: 'x', tool: 't' }, baseUpdatedAt: null },
      origin: 'http://evil.example.com',
    });
    const saved = a.double.log.lines().filter((l) => l.msg === 'catalog-saved');
    expect(saved.map((l) => [l.action, l.status, l.mode, l.entries])).toEqual([
      ['create', 201, 'demo', 5],
      ['create', 403, 'demo', 5],
    ]);
    expect(typeof saved[0]?.ms).toBe('number');
    expect(a.double.log.text()).not.toContain('logged');
  });
});
