// Catalog sections (BR44.2, BR44.3; NFR3.5, NFR6.48, NFR6.49, NFR1.59): the real U2 app
// settings on a temporary app data folder (unit-test-instructions.md: saving is never mocked;
// write failures come from the U2 WriteOps injection point).
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { nodeWriteOps, type WriteOps } from '../../../src/server/app-settings/sections.ts';
import { SECTION_OWNERS } from '../../../src/server/app-settings/index.ts';
import type { DataMode } from '../../../src/shared/contracts/index.ts';
import { CATALOG_SECTIONS, CatalogStore } from '../../../src/server/u6-governance/catalog/store.ts';
import { startServer } from '../../../src/server/main.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { freePort, memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  openSettingsDouble,
  type SettingsDouble,
} from '../../u3-hierarchy-people/fixtures/settings-double.ts';
import { makeTmpDir, removeDir, writeFiles } from '../fixtures/workspaces.ts';

const doubles: SettingsDouble[] = [];
const dirs: string[] = [];
afterEach(() => {
  for (const d of doubles.splice(0)) d.cleanup();
  for (const d of dirs.splice(0)) removeDir(d);
});

interface Setup {
  readonly store: CatalogStore;
  readonly double: SettingsDouble;
  readonly snapshot: { dataMode: DataMode };
}

async function setup(
  options: {
    mode?: DataMode;
    ops?: WriteOps;
    appRoot?: string;
    before?: (dir: string) => void;
  } = {},
): Promise<Setup> {
  const mode = options.mode ?? 'real';
  const double = await openSettingsDouble({
    dataMode: mode,
    ...(options.ops ? { ops: options.ops } : {}),
  });
  doubles.push(double);
  options.before?.(double.dataDir);
  const snapshot = { dataMode: mode };
  let tick = Date.parse('2026-11-04T00:00:00.000Z');
  const store = new CatalogStore({
    settings: double.settings,
    snapshots: { get: () => snapshot },
    appRoot: options.appRoot ?? APP_ROOT,
    now: () => new Date((tick += 1000)),
  });
  return { store, double, snapshot };
}

const input = (name: string, extra: object = {}) => ({
  entry: { name, tool: '지라', harnessAvailability: { claude: true }, ...extra },
  secrets: [] as string[],
});
const sectionOf = (dataDir: string, name: string) =>
  JSON.parse(readFileSync(join(dataDir, `${name}.json`), 'utf8')) as {
    entries: Array<Record<string, unknown>>;
    updatedAt: string | null;
  };

describe('catalog store', () => {
  it('creates, updates and deletes entries in the real section (catalog)', async () => {
    const { store, double } = await setup();
    expect(SECTION_OWNERS[CATALOG_SECTIONS.real]).toBe('u6-governance');
    expect(SECTION_OWNERS[CATALOG_SECTIONS.demo]).toBe('u6-governance');
    const created = await store.create({ ...input('jira-sync'), baseUpdatedAt: null });
    expect(created.catalogId).toMatch(/^cat-[a-z0-9]{12}$/);
    const after1 = store.peek('real')!;
    expect(after1.entries.map((e) => e.name)).toEqual(['jira-sync']);
    const updated = await store.update(created.catalogId, {
      ...input('jira-sync', { description: '설명', docLink: 'https://docs.example.com/j' }),
      baseUpdatedAt: after1.updatedAt,
    });
    expect(updated).toMatchObject({ description: '설명', docLink: 'https://docs.example.com/j' });
    const saved = sectionOf(double.dataDir, 'catalog');
    expect(saved.entries[0]).toMatchObject({ catalogId: created.catalogId, description: '설명' });
    expect(Object.keys(saved.entries[0]!)).not.toContain('dropped');
    await store.remove(created.catalogId, store.peek('real')!.updatedAt);
    expect(store.peek('real')!.entries).toEqual([]);
    await expect(
      store.remove('cat-000000000000', store.peek('real')!.updatedAt),
    ).rejects.toMatchObject({
      statusCode: 404,
    });
    expect(store.peek('real')!.version).toBe(3);
  });

  it('shows the demo base, copies it on the first demo save and resets back to it', async () => {
    const { store, double } = await setup({ mode: 'demo' });
    const first = await store.view('demo');
    expect(first.view.isDemoBase).toBe(true);
    expect(first.view.updatedAt).toBeNull();
    expect(first.view.entries.map((e) => e.name)).toEqual([
      'jira-sync',
      'confluence-publish',
      'figma-handoff',
      'slack-digest',
    ]);
    await store.create({ ...input('new-tool'), baseUpdatedAt: null });
    const saved = store.peek('demo')!;
    expect(saved.isDemoBase).toBe(false);
    expect(saved.entries).toHaveLength(5);
    expect(sectionOf(double.dataDir, 'catalog-demo').entries).toHaveLength(5);
    await store.resetDemo();
    const reset = await store.view('demo');
    expect(reset.view.isDemoBase).toBe(true);
    expect(reset.view.entries).toHaveLength(4);
    // The real section was never touched (Q2 A).
    expect(() => statSync(join(double.dataDir, 'catalog.json'))).toThrow();
  });

  it('refuses the demo reset in real mode (400 not-demo-mode)', async () => {
    const { store } = await setup({ mode: 'real' });
    await expect(store.resetDemo()).rejects.toMatchObject({
      statusCode: 400,
      details: { reason: 'not-demo-mode' },
    });
  });

  it('lets one of two saves with the same baseUpdatedAt through, then saves normally (NFR6.48)', async () => {
    const { store } = await setup();
    const results = await Promise.allSettled([
      store.create({ ...input('one'), baseUpdatedAt: null }),
      store.create({ ...input('two'), baseUpdatedAt: null }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    const refused = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
    expect(refused.reason).toMatchObject({ statusCode: 409, details: { reason: 'stale-catalog' } });
    const next = await store.create({
      ...input('three'),
      baseUpdatedAt: store.peek('real')!.updatedAt,
    });
    expect(next.name).toBe('three');
    expect(store.peek('real')!.entries).toHaveLength(2);
  });

  it('answers 409 mode-switching while the saved mode differs from the snapshot', async () => {
    const { store, double } = await setup({ mode: 'real' });
    await double.settings.updateSettings({ dataMode: 'demo' });
    await expect(store.create({ ...input('x'), baseUpdatedAt: null })).rejects.toMatchObject({
      statusCode: 409,
      details: { reason: 'mode-switching' },
    });
  });

  it('starts empty from a broken section and counts hand-edited entries it left out (NFR6.49)', async () => {
    const broken = await setup({
      before: (dir) => writeFileSync(join(dir, 'catalog.json'), '{ not json'),
    });
    expect((await broken.store.view('real')).view.entries).toEqual([]);
    expect(broken.double.settings.recovered().map((r) => r.section)).toEqual(['catalog']);
    const edited = await setup({
      before: (dir) =>
        writeFiles(dir, {
          'catalog.json': JSON.stringify({
            schemaVersion: 1,
            updatedAt: '2026-10-01T00:00:00.000Z',
            entries: [
              {
                catalogId: 'cat-aaaaaaaaaaaa',
                name: 'ok',
                tool: 't',
                harnessAvailability: { claude: true },
                docLink: 'javascript:alert(1)',
                updatedAt: '2026-10-01T00:00:00.000Z',
              },
              { catalogId: 'cat-bbbbbbbbbbbb', name: '', tool: 't', updatedAt: 'x' },
            ],
          }),
        }),
    });
    const view = await edited.store.view('real');
    expect(view.view.entries.map((e) => [e.name, e.docLink])).toEqual([['ok', null]]);
    expect(view.extra.droppedEntries).toBe(1);
    expect(edited.double.settings.recovered()).toEqual([]);
  });

  it('keeps the previous catalog when the write fails (NFR3.5)', async () => {
    let fail = false;
    const ops: WriteOps = {
      ...nodeWriteOps,
      rename: async (from, to) => {
        if (fail && to.endsWith('catalog.json')) throw new Error('disk full');
        return nodeWriteOps.rename(from, to);
      },
    };
    const { store, double } = await setup({ ops });
    await store.create({ ...input('kept'), baseUpdatedAt: null });
    const before = readFileSync(join(double.dataDir, 'catalog.json'), 'utf8');
    const mirror = store.peek('real')!;
    fail = true;
    await expect(
      store.create({ ...input('lost'), baseUpdatedAt: mirror.updatedAt }),
    ).rejects.toThrow('disk full');
    expect(store.peek('real')).toBe(mirror);
    expect(readFileSync(join(double.dataDir, 'catalog.json'), 'utf8')).toBe(before);
  });

  it('stays within 2 MB with 500 entries filled to every limit in Korean (NFR1.59)', async () => {
    const maxEntry = (i: number) => {
      const id = String(i);
      return {
        catalogId: `cat-${i.toString(36).padStart(12, '0')}`,
        name: id + '가'.repeat(100 - id.length),
        tool: '나'.repeat(100),
        harnessAvailability: Object.fromEntries(
          ['claude', 'kiro', 'codex', 'cursor', 'opencode', 'copilot'].map((h) => [h, true]),
        ),
        pluginIds: Object.fromEntries(
          ['claude', 'kiro', 'codex', 'cursor', 'opencode', 'copilot'].map((h) => [
            h,
            'p'.repeat(100),
          ]),
        ),
        description: '다'.repeat(500),
        docLink: `https://docs.example.com/${'a'.repeat(475)}`,
        updatedAt: '2026-10-01T00:00:00.000Z',
      };
    };
    const updatedAt = '2026-10-01T00:00:00.000Z';
    const { store, double } = await setup({
      before: (dir) =>
        writeFiles(dir, {
          'catalog.json': JSON.stringify({
            schemaVersion: 1,
            updatedAt,
            entries: Array.from({ length: 499 }, (_, i) => maxEntry(i)),
          }),
        }),
    });
    const last = maxEntry(499);
    await store.create({ entry: last, secrets: [], baseUpdatedAt: updatedAt });
    expect(store.peek('real')!.entries).toHaveLength(500);
    expect(statSync(join(double.dataDir, 'catalog.json')).size).toBeLessThanOrEqual(
      2 * 1024 * 1024,
    );
    await expect(
      store.create({ ...input('one-more'), baseUpdatedAt: store.peek('real')!.updatedAt }),
    ).rejects.toMatchObject({
      statusCode: 400,
      details: { fields: [{ field: 'entry', reason: 'too-many' }] },
    });
  });

  it('keeps a saved entry when the app starts again on the same data folder (AC4.1.1)', async () => {
    const tmp = makeTmpDir('atlas-u6-start-');
    dirs.push(tmp);
    const port = await freePort();
    const env = {
      ATLAS_DATA_DIR: join(tmp, 'app-data'),
      ATLAS_DEMO_SELF: 'off',
      ATLAS_PORT: String(port),
    };
    const host = `127.0.0.1:${port}`;
    const start = async () => {
      const result = await startServer({ env, logger: memoryLogger('warn').logger });
      if (!result.ok) throw new Error('the app did not start');
      return result.server;
    };
    const first = await start();
    const saved = await first.app.inject({
      method: 'POST',
      url: '/api/v1/catalog',
      headers: { host, origin: `http://${host}`, 'content-type': 'application/json' },
      payload: JSON.stringify({
        entry: { name: 'kept-after-restart', tool: '지라' },
        baseUpdatedAt: null,
      }),
    });
    expect(saved.statusCode).toBe(201);
    await first.close();
    const second = await start();
    try {
      const res = await second.app.inject({
        method: 'GET',
        url: '/api/v1/catalog',
        headers: { host },
      });
      const body = res.json() as {
        data: { entries: Array<{ name: string }>; isDemoBase: boolean };
      };
      expect(body.data.isDemoBase).toBe(false);
      expect(body.data.entries.map((e) => e.name)).toContain('kept-after-restart');
      expect(body.data.entries).toHaveLength(5);
    } finally {
      await second.close();
    }
  });
});
