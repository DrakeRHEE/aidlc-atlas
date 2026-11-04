// The people mapping table store (BR18.6, BR18.8, NFR3.3, NFR6.23-NFR6.26, AC2.9.3, AC2.9.4).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { nodeWriteOps } from '../../../src/server/app-settings/sections.ts';
import { HttpError } from '../../../src/server/http/errors.ts';
import {
  MappingStore,
  validateMapping,
} from '../../../src/server/u3-hierarchy-people/people/mapping-store.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import {
  makeTmpDir,
  removeDir,
  writeFiles,
} from '../../u1-walking-skeleton/server/helpers/workspace.ts';
import { openSettingsDouble, type SettingsDouble } from '../fixtures/settings-double.ts';

const cleanups: Array<() => void> = [];
afterEach(() => {
  for (const c of cleanups.splice(0)) c();
});

async function setup(options: { appRoot?: string; ops?: typeof nodeWriteOps } = {}) {
  const double: SettingsDouble = await openSettingsDouble(options.ops ? { ops: options.ops } : {});
  cleanups.push(() => double.cleanup());
  let tick = 0;
  const store = new MappingStore({
    settings: double.settings,
    logger: double.log.logger,
    appRoot: options.appRoot ?? APP_ROOT,
    now: () => new Date(Date.UTC(2026, 10, 1, 0, 0, tick++)),
  });
  return { ...double, store };
}

const person = (n: number, emails: string[], name = `Test Person ${n}`) => ({
  personId: `p-${String(n).padStart(12, '0')}`,
  displayName: name,
  emails,
});

const table = () => ({
  people: [person(1, ['one@example.com']), person(2, ['two@example.com'])],
  cloneLinks: [{ cloneId: 'aaaa-bbbb', personId: 'p-000000000001' }],
  botOverrides: [{ email: 'ci@example.com', isBot: true }],
});

describe('people mapping store', () => {
  it('checks e-mail form, duplicate e-mails, unknown people and duplicate clones (BR18.6)', () => {
    const base = table();
    expect(
      validateMapping({ ...base, people: [person(1, ['not-an-email']), base.people[1]] }),
    ).toEqual({ ok: false, field: 'people[0].emails[0]', reason: 'format' });
    expect(
      validateMapping({ ...base, people: [base.people[0], person(2, ['ONE@example.com'])] }),
    ).toEqual({ ok: false, field: 'people[1].emails[0]', reason: 'duplicate' });
    expect(
      validateMapping({ ...base, cloneLinks: [{ cloneId: 'c', personId: 'p-00000000000f' }] }),
    ).toEqual({ ok: false, field: 'cloneLinks[0].personId', reason: 'unknown-person' });
    expect(
      validateMapping({
        ...base,
        cloneLinks: [
          { cloneId: 'c', personId: 'p-000000000001' },
          { cloneId: 'c', personId: 'p-000000000002' },
        ],
      }),
    ).toEqual({ ok: false, field: 'cloneLinks[1].cloneId', reason: 'duplicate' });
    expect(
      validateMapping({ ...base, cloneLinks: [{ cloneId: 'a/b', personId: 'p-000000000001' }] }),
    ).toMatchObject({ reason: 'format' });
  });

  it('never repeats the bad value in the answer and normalizes good tables', () => {
    const secretEmail = 'leaky-value@@example.com';
    const result = validateMapping({ ...table(), people: [person(1, [secretEmail])] });
    expect(JSON.stringify(result)).not.toContain('leaky-value');
    const ok = validateMapping({
      ...table(),
      people: [person(1, [' One@Example.COM ', 'one@example.com'], '  Kim  ')],
    });
    expect(ok).toMatchObject({
      ok: true,
      mapping: { people: [{ displayName: 'Kim', emails: ['one@example.com'] }] },
    });
  });

  it('answers 409 for a stale baseUpdatedAt and leaves the file unchanged (NFR6.26)', async () => {
    const { store, dataDir } = await setup();
    const first = await store.save('real', table(), null);
    expect(first.updatedAt).toBe('2026-11-01T00:00:00.000Z');
    const file = join(dataDir, 'people-mapping.json');
    const before = readFileSync(file, 'utf8');
    const stale = await store.save('real', { ...table(), botOverrides: [] }, null).then(
      () => null,
      (e: unknown) => e,
    );
    expect(stale).toBeInstanceOf(HttpError);
    expect(stale).toMatchObject({ statusCode: 409, details: { reason: 'stale-mapping' } });
    expect(readFileSync(file, 'utf8')).toBe(before);
    const second = await store.save('real', { ...table(), botOverrides: [] }, first.updatedAt);
    expect(second.botOverrides).toEqual([]);
    expect(second.updatedAt! > first.updatedAt!).toBe(true);
  });

  it('uses the repository demo table, lays the demo section over it and resets it (BR18.8)', async () => {
    const { store, dataDir } = await setup();
    await store.ensure('demo');
    const base = store.peek('demo')!;
    expect(base.isDemoBase).toBe(true);
    expect(base.mapping.people.map((p) => p.displayName)).toContain('Kim Minji');
    expect(base.mapping.updatedAt).toBeNull();
    const saved = await store.save(
      'demo',
      { ...base.mapping, cloneLinks: base.mapping.cloneLinks.slice(1) },
      null,
    );
    expect(store.peek('demo')?.isDemoBase).toBe(false);
    expect(saved.cloneLinks).toHaveLength(base.mapping.cloneLinks.length - 1);
    expect(readdirSync(dataDir)).toContain('people-mapping-demo.json');
    expect(readdirSync(dataDir)).not.toContain('people-mapping.json');
    const reset = await store.resetDemo();
    expect(reset.cloneLinks).toHaveLength(base.mapping.cloneLinks.length);
    expect(store.peek('demo')?.isDemoBase).toBe(true);
  });

  it('reads a broken demo table as an empty one and says so (NFR6.25)', async () => {
    const appRoot = makeTmpDir('atlas-app-');
    cleanups.push(() => removeDir(appRoot));
    writeFiles(appRoot, { 'demo/people-mapping.json': '{"people": [ broken' });
    const { store } = await setup({ appRoot });
    await store.ensure('demo');
    expect(store.peek('demo')).toMatchObject({
      demoBroken: true,
      isDemoBase: true,
      mapping: { people: [], cloneLinks: [], botOverrides: [] },
    });
    await store.ensure('real');
    expect(store.peek('real')?.demoBroken).toBe(false);
  });

  it('treats an unreadable demo table (a directory, not a file) as empty instead of failing', async () => {
    const appRoot = makeTmpDir('atlas-app-');
    cleanups.push(() => removeDir(appRoot));
    writeFiles(appRoot, { 'demo/people-mapping.json/inner.txt': 'not a table' });
    const { store } = await setup({ appRoot });
    await store.ensure('demo');
    expect(store.peek('demo')).toMatchObject({ demoBroken: true, mapping: { people: [] } });
  });

  it('renames a broken section file, starts empty and lists it in recovered() (NFR6.24)', async () => {
    const { store, dataDir, settings, log } = await setup();
    writeFileSync(join(dataDir, 'people-mapping.json'), '{"schemaVersion":1,"people":"nope"}');
    await store.ensure('real');
    expect(store.peek('real')?.mapping.people).toEqual([]);
    expect(settings.recovered().map((r) => r.section)).toEqual(['people-mapping']);
    expect(readdirSync(dataDir).some((f) => f.startsWith('people-mapping.broken-'))).toBe(true);
    expect(log.lines().filter((l) => l.event === 'settings-recovered')).toHaveLength(1);
  });

  it('raises the version only after a successful save (NFR6.23)', async () => {
    let fail = false;
    const ops = {
      ...nodeWriteOps,
      rename: async (from: string, to: string) => {
        if (fail) throw new Error('disk full (simulated)');
        return nodeWriteOps.rename(from, to);
      },
    };
    const { store } = await setup({ ops });
    await store.ensure('real');
    expect(store.peek('real')?.version).toBe(0);
    const saved = await store.save('real', table(), null);
    expect(store.peek('real')?.version).toBe(1);
    fail = true;
    await expect(store.save('real', table(), saved.updatedAt)).rejects.toThrow('disk full');
    expect(store.peek('real')?.version).toBe(1);
    expect(store.peek('real')?.mapping.updatedAt).toBe(saved.updatedAt);
  });

  it('logs one people-mapping-saved line with counts only (NFR6.29)', async () => {
    const { store, log } = await setup();
    await store.save('real', table(), null);
    const lines = log.lines().filter((l) => l.event === 'people-mapping-saved');
    expect(lines).toEqual([
      expect.objectContaining({ mode: 'real', people: 2, cloneLinks: 1, botOverrides: 1 }),
    ]);
    expect(log.text()).not.toContain('one@example.com');
    expect(log.text()).not.toContain('aaaa-bbbb');
  });
});
