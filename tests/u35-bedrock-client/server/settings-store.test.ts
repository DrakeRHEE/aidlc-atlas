// U35 settings store over the real app settings section store (BR355.1; reliability-design.md
// RD-5; performance-design.md section 4): the defaults first, a save changes the copy and the file,
// a broken, out-of-shape or key-like section file is renamed once with one warn line that holds no
// value and the defaults come back, the section is read once at start-up only, a refused change
// writes nothing, and a failed write leaves the copy as it was. Made-up values in a temporary
// app data folder.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openAppSettings } from '../../../src/server/app-settings/index.ts';
import { DEFAULT_BRIEFING_SETTINGS } from '../../../src/server/u11-briefing/briefing/settings-rules.ts';
import {
  BRIEFING_SECTION,
  BriefingSettingsStore,
  type BriefingSettingsSections,
} from '../../../src/server/u11-briefing/briefing/settings-store.ts';

const KEY_ID = ['AKIA', 'ATLASFAKEEXAMPLE'].join('');

let dir: string;
let warns: Array<{ obj: object; msg: string }>;
const logger = { warn: (obj: object, msg: string) => warns.push({ obj, msg }) };

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'atlas-u35-settings-'));
  warns = [];
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const file = () => join(dir, `${BRIEFING_SECTION}.json`);
const openStore = async (secrets: readonly string[] = []) =>
  BriefingSettingsStore.open(await openAppSettings({ dataDir: dir, logger, env: {} }), secrets);

describe('U35 settings store (RD-5)', () => {
  it('starts from the defaults when nothing was saved', async () => {
    const store = await openStore();
    expect(store.current()).toEqual(DEFAULT_BRIEFING_SETTINGS);
    expect(readdirSync(dir)).not.toContain(`${BRIEFING_SECTION}.json`);
  });

  it('saves the sent fields, changes the copy and reads them back after a restart', async () => {
    const store = await openStore();
    const result = await store.save({ profileName: ' atlas-briefing ', region: 'ap-northeast-2' });
    expect(result.ok).toBe(true);
    expect(store.current()).toEqual({
      ...DEFAULT_BRIEFING_SETTINGS,
      profileName: 'atlas-briefing',
      region: 'ap-northeast-2',
    });
    expect(JSON.parse(readFileSync(file(), 'utf8'))).toMatchObject({
      schemaVersion: 1,
      profileName: 'atlas-briefing',
    });
    expect((await openStore()).current()).toEqual(store.current());
  });

  it('renames a broken, out-of-shape or key-like file once, warns without the value, and starts over', async () => {
    const contents = [
      '{ not json',
      JSON.stringify({ schemaVersion: 1, region: 'Mars' }),
      JSON.stringify({ schemaVersion: 1, profileName: KEY_ID }),
    ];
    for (const text of contents) {
      warns = [];
      writeFileSync(file(), text, { mode: 0o600 });
      const store = await openStore();
      expect(store.current()).toEqual(DEFAULT_BRIEFING_SETTINGS);
      const broken = readdirSync(dir).filter((n) => n.startsWith(`${BRIEFING_SECTION}.broken-`));
      expect(broken).toHaveLength(1);
      expect(warns).toHaveLength(1);
      expect(JSON.stringify(warns)).not.toMatch(/Mars|AKIA/);
      for (const name of broken) rmSync(join(dir, name));
    }
  });

  it('reads the section once at start-up and never again for current()', async () => {
    let reads = 0;
    const counting: BriefingSettingsSections = {
      readParsedSection: async (_name, _parse, defaults) => {
        reads += 1;
        return defaults;
      },
      updateSection: async (_name, _parse, defaults, change) => change(defaults),
    };
    const store = await BriefingSettingsStore.open(counting, []);
    for (let i = 0; i < 100; i += 1) store.current();
    expect(reads).toBe(1);
    await store.save({ region: 'us-west-2' });
    expect(reads).toBe(1);
  });

  it('writes nothing for a refused change and answers its reasons', async () => {
    const store = await openStore();
    await store.save({ profileName: 'atlas-briefing' });
    const before = readFileSync(file(), 'utf8');
    const result = await store.save({ profileName: 'default', region: KEY_ID });
    expect(result).toEqual({
      ok: false,
      body: false,
      fields: [{ field: 'region', reason: 'secret-like' }],
    });
    expect(readFileSync(file(), 'utf8')).toBe(before);
    expect(store.current().profileName).toBe('atlas-briefing');
  });

  it('keeps the copy when the write fails (500 through the caller)', async () => {
    const failing: BriefingSettingsSections = {
      readParsedSection: async (_name, _parse, defaults) => defaults,
      updateSection: async () => {
        throw Object.assign(new Error('disk full'), { code: 'ENOSPC' });
      },
    };
    const store = await BriefingSettingsStore.open(failing, []);
    await expect(store.save({ region: 'us-west-2' })).rejects.toThrow('disk full');
    expect(store.current()).toEqual(DEFAULT_BRIEFING_SETTINGS);
  });
});
