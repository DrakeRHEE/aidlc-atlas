// U36 controls store (BR361.1; reliability-design.md RD-1, NFR2.364) over the real app settings in
// a temporary app data folder: the defaults of an empty folder (off, 20, no consent), a save that
// is read back after reopening, a broken file renamed beside with the defaults, and a saved file
// that holds a key-like consent text (broken - off). Every value is made up.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openAppSettings } from '../../../src/server/app-settings/index.ts';
import { DEFAULT_CONTROLS } from '../../../src/server/u11-briefing/briefing/consent-rules.ts';
import {
  BriefingControlsStore,
  CONTROLS_SECTION,
} from '../../../src/server/u11-briefing/briefing/controls-store.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';
import { consentOf, OPUS, PROFILE } from '../fixtures/controls-setup.ts';

const KEY_ID = ['AKIA', 'ATLASFAKEEXAMPLE'].join('');
const recipient = { profileName: PROFILE, region: 'us-east-1', modelId: OPUS };

let tmp: TmpDataDir;
beforeEach(() => {
  tmp = makeTmpDataDir('atlas-u36-controls-');
  mkdirSync(tmp.dataDir, { recursive: true, mode: 0o700 });
});
afterEach(() => tmp.cleanup());

const open = async () => {
  const sections = await openAppSettings({
    dataDir: tmp.dataDir,
    logger: memoryLogger('debug').logger,
    env: {},
  });
  return BriefingControlsStore.open(sections, []);
};
const file = (value: unknown) =>
  writeFileSync(join(tmp.dataDir, `${CONTROLS_SECTION}.json`), JSON.stringify(value));

describe('U36 BriefingControlsStore (LC-4)', () => {
  it('starts off with the default limit and no consent in an empty folder (AC4.1.1)', async () => {
    const store = await open();
    expect(store.current()).toEqual(DEFAULT_CONTROLS);
    expect(store.current()).toEqual({ enabled: false, periodLimit: 20, consent: null });
  });

  it('saves and reads the switch, the limit and the consent back after reopening', async () => {
    const store = await open();
    const value = { enabled: true, periodLimit: 7, consent: consentOf(recipient) };
    await store.save(value);
    expect(store.current()).toEqual(value);
    expect((await open()).current()).toEqual(value);
  });

  it('renames a broken file beside and starts from the defaults', async () => {
    writeFileSync(join(tmp.dataDir, `${CONTROLS_SECTION}.json`), '{not json');
    expect((await open()).current()).toEqual(DEFAULT_CONTROLS);
    expect(readdirSync(tmp.dataDir).some((f) => f.startsWith(`${CONTROLS_SECTION}.broken-`))).toBe(
      true,
    );
  });

  it('reads a key-like consent text or an unknown field as broken - off (NFR2.364)', async () => {
    file({
      schemaVersion: 1,
      enabled: true,
      periodLimit: 20,
      consent: { ...consentOf(recipient), profileName: KEY_ID },
    });
    expect((await open()).current().enabled).toBe(false);
    file({ schemaVersion: 1, enabled: true, recipient: {} });
    expect((await open()).current()).toEqual(DEFAULT_CONTROLS);
  });
});
