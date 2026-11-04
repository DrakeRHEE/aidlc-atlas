// Section files (BR6.3-BR6.6, NFR2.9, NFR3.1, NFR3.2, NFR6.15).
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  openAppSettings,
  type SourceRegistration,
} from '../../../src/server/app-settings/index.ts';
import { createSectionStore, nodeWriteOps } from '../../../src/server/app-settings/sections.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  makeTestToken,
  makeTmpDataDir,
  TEST_TOKEN_VAR,
  type TmpDataDir,
} from '../fixtures/tmp-data-dir.ts';

let tmp: TmpDataDir;
beforeEach(() => {
  tmp = makeTmpDataDir();
  mkdirSync(tmp.dataDir, { mode: 0o700 });
});
afterEach(() => tmp.cleanup());

const readJson = (name: string) =>
  JSON.parse(readFileSync(join(tmp.dataDir, `${name}.json`), 'utf8')) as Record<string, unknown>;

const reg = (n: number, tokenEnvVar: string | null = null): SourceRegistration => ({
  sourceId: `git-${String(n).padStart(12, '0')}`,
  kind: 'git-hosting',
  location: `https://git.example.com/demo/r${n}`,
  tokenEnvVar,
  registeredAt: '2026-11-01T00:00:00.000Z',
});

describe('section files', () => {
  it('writes section files with mode 600 and schemaVersion 1 (NFR3.1)', async () => {
    const settings = await openAppSettings({ dataDir: tmp.dataDir, logger: memoryLogger().logger });
    await settings.updateSettings({ language: 'en' });
    expect(statSync(join(tmp.dataDir, 'settings.json')).mode & 0o777).toBe(0o600);
    expect(readJson('settings')).toMatchObject({
      schemaVersion: 1,
      language: 'en',
      dataMode: 'demo',
    });
  });

  it('serializes concurrent writes so neither change is lost (NFR3.2)', async () => {
    const settings = await openAppSettings({ dataDir: tmp.dataDir, logger: memoryLogger().logger });
    await Promise.all([settings.addSource(reg(1)), settings.addSource(reg(2))]);
    await Promise.all([
      settings.updateSettings({ theme: 'dark' }),
      settings.updateSettings({ language: 'en' }),
    ]);
    expect((readJson('sources').sources as unknown[]).length).toBe(2);
    expect(readJson('settings')).toMatchObject({ theme: 'dark', language: 'en' });
  });

  it('keeps the previous file and removes the temporary one when a write fails before rename (NFR3.2)', async () => {
    writeFileSync(join(tmp.dataDir, 'settings.json'), '{"schemaVersion":1,"language":"ko"}');
    const store = createSectionStore({
      dir: tmp.dataDir,
      logger: memoryLogger().logger,
      ops: {
        ...nodeWriteOps,
        rename: async () => Promise.reject(new Error('disk full (simulated)')),
      },
    });
    await expect(store.write('settings', { language: 'en' })).rejects.toThrow('disk full');
    expect(readJson('settings')).toEqual({ schemaVersion: 1, language: 'ko' });
    expect(readdirSync(tmp.dataDir)).toEqual(['settings.json']);
  });

  it('renames a broken file, starts from defaults and logs a warn line (NFR6.15)', async () => {
    writeFileSync(join(tmp.dataDir, 'settings.json'), '{not json');
    writeFileSync(join(tmp.dataDir, 'sources.json'), '{"schemaVersion":2,"sources":[]}');
    const log = memoryLogger();
    const settings = await openAppSettings({ dataDir: tmp.dataDir, logger: log.logger });
    expect(settings.getSettings()).toEqual({
      language: 'ko',
      theme: 'light',
      dataMode: 'demo',
      autoIntervalMinutes: 5,
    });
    expect(settings.recovered().map((r) => r.section)).toEqual(['settings', 'sources']);
    const files = readdirSync(tmp.dataDir);
    expect(files.filter((f) => /^settings\.broken-.+\.json$/.test(f))).toHaveLength(1);
    expect(files).not.toContain('settings.json');
    const broken = files.find((f) => f.startsWith('settings.broken-'))!;
    expect(readFileSync(join(tmp.dataDir, broken), 'utf8')).toBe('{not json');
    expect(log.lines().filter((l) => l.event === 'settings-recovered')).toHaveLength(2);
  });

  it('keeps unknown fields when writing (BR6.5)', async () => {
    writeFileSync(
      join(tmp.dataDir, 'settings.json'),
      '{"schemaVersion":1,"language":"ko","futureField":{"x":1}}',
    );
    const settings = await openAppSettings({ dataDir: tmp.dataDir, logger: memoryLogger().logger });
    await settings.updateSettings({ autoIntervalMinutes: 15 });
    expect(readJson('settings')).toMatchObject({ futureField: { x: 1 }, autoIntervalMinutes: 15 });
  });

  it('refuses to save a token value and keeps it out of the error (NFR2.9)', async () => {
    const token = makeTestToken();
    const env = { [TEST_TOKEN_VAR]: token };
    const settings = await openAppSettings({
      dataDir: tmp.dataDir,
      logger: memoryLogger().logger,
      env,
    });
    await settings.addSource(reg(1, TEST_TOKEN_VAR));
    const leaking = { ...reg(2), location: `https://git.example.com/${token}` };
    const error = await settings.addSource(leaking).then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error?.name).toBe('SecretInSettingsError');
    expect(error?.message).not.toContain(token);
    expect(readFileSync(join(tmp.dataDir, 'sources.json'), 'utf8')).not.toContain(token);
  });

  // U3 adds readParsedSection and updateSection to the C10 window (NFR6.24, NFR6.26).
  const parseList = (raw: Record<string, unknown>) =>
    raw.items === undefined
      ? { items: [] as string[] }
      : Array.isArray(raw.items)
        ? { items: raw.items as string[] }
        : null;

  it('refuses the U2-owned sections through readParsedSection and updateSection', async () => {
    const settings = await openAppSettings({ dataDir: tmp.dataDir, logger: memoryLogger().logger });
    for (const name of ['settings', 'sources']) {
      await expect(settings.readParsedSection(name, parseList, { items: [] })).rejects.toThrow(
        /through AppSettings/,
      );
      await expect(
        settings.updateSection(name, parseList, { items: [] }, (c) => c),
      ).rejects.toThrow(/through AppSettings/);
    }
    expect(readdirSync(tmp.dataDir)).toEqual([]);
  });

  it('writes nothing when the change of updateSection throws, and saves when it returns', async () => {
    const settings = await openAppSettings({ dataDir: tmp.dataDir, logger: memoryLogger().logger });
    const saved = await settings.updateSection('catalog', parseList, { items: [] }, (c) => ({
      items: [...c.items, 'a'],
    }));
    expect(saved).toEqual({ items: ['a'] });
    const before = readFileSync(join(tmp.dataDir, 'catalog.json'), 'utf8');
    await expect(
      settings.updateSection('catalog', parseList, { items: [] }, () => {
        throw new Error('conflict (simulated)');
      }),
    ).rejects.toThrow('conflict');
    expect(readFileSync(join(tmp.dataDir, 'catalog.json'), 'utf8')).toBe(before);
    expect(statSync(join(tmp.dataDir, 'catalog.json')).mode & 0o777).toBe(0o600);
  });

  it('renames a broken section on readParsedSection and lists it in recovered()', async () => {
    writeFileSync(join(tmp.dataDir, 'catalog.json'), '{"schemaVersion":1,"items":"x"}');
    const log = memoryLogger();
    const settings = await openAppSettings({ dataDir: tmp.dataDir, logger: log.logger });
    expect(await settings.readParsedSection('catalog', parseList, { items: ['d'] })).toEqual({
      items: ['d'],
    });
    expect(settings.recovered().map((r) => r.section)).toEqual(['catalog']);
    expect(readdirSync(tmp.dataDir).filter((f) => f.startsWith('catalog.broken-'))).toHaveLength(1);
    expect(log.lines().filter((l) => l.event === 'settings-recovered')).toHaveLength(1);
  });

  it('ignores short variable values that would give false matches (BR6.6)', async () => {
    const env = { [TEST_TOKEN_VAR]: 'abc' };
    const settings = await openAppSettings({
      dataDir: tmp.dataDir,
      logger: memoryLogger().logger,
      env,
    });
    await settings.addSource({
      ...reg(1, TEST_TOKEN_VAR),
      location: 'https://git.example.com/abc',
    });
    expect(settings.listSources()).toHaveLength(1);
  });
});
