// U36 count ledger (BR366.1, BR366.3-BR366.5; reliability-design.md RD-1, RD-3; SCD-2): reserve,
// persist and release over memory sections; a held write still counts the reservation at once; an
// injected write failure rejects and leaves the file as it was; a broken file in a real app data
// folder is renamed with one `briefing-usage-reset` line and an empty ledger; an instant a year
// ahead is pulled to now with one `briefing-usage-clock` line; the file keeps at most 200 of the
// window. Every instant is made up.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { openAppSettings } from '../../../src/server/app-settings/index.ts';
import {
  parseUsage,
  USAGE_SECTION,
  UsageLedger,
} from '../../../src/server/u11-briefing/briefing/usage-ledger.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';
import { memorySections } from '../fixtures/controls-setup.ts';

const NOW = Date.parse('2026-11-17T09:00:00.000Z');
const H = 3_600_000;
const at = (ms: number) => new Date(ms).toISOString();
const saved = (sections: ReturnType<typeof memorySections>) =>
  sections.raws.get(USAGE_SECTION)?.sentAt as string[] | undefined;

const tmps: TmpDataDir[] = [];
afterEach(() => {
  for (const t of tmps.splice(0)) t.cleanup();
});

describe('U36 UsageLedger (LC-5)', () => {
  it('counts a reservation at once, writes it, and takes a released one out', async () => {
    const sections = memorySections();
    const ledger = await UsageLedger.open(sections, { now: () => NOW });
    const token = ledger.reserve(NOW);
    expect(ledger.usage(NOW, 20)).toEqual({ used: 1, limit: 20, periodDays: 1 });
    await ledger.persist();
    expect(saved(sections)).toEqual([at(NOW)]);
    ledger.release(token);
    expect(ledger.size).toBe(0);
    await ledger.persist();
    expect(saved(sections)).toEqual([]);
    ledger.release(999);
    expect(ledger.size).toBe(0);
  });

  it('keeps the reservation counted while the write is held, and rejects a failed write', async () => {
    const sections = memorySections();
    const ledger = await UsageLedger.open(sections, { now: () => NOW });
    let release: () => void = () => undefined;
    sections.gate(USAGE_SECTION).hold = new Promise((r) => (release = r));
    ledger.reserve(NOW);
    const writing = ledger.persist();
    expect(ledger.usage(NOW, 1)).toMatchObject({ used: 1, nextAt: at(NOW + 24 * H) });
    release();
    await writing;
    sections.gate(USAGE_SECTION).hold = null;
    sections.gate(USAGE_SECTION).fail = Object.assign(new Error('disk full'), { code: 'ENOSPC' });
    ledger.reserve(NOW);
    await expect(ledger.persist()).rejects.toMatchObject({ code: 'ENOSPC' });
    expect(saved(sections)).toEqual([at(NOW)]);
  });

  it('renames a broken file, starts empty and says so in one warn line (BR366.5)', async () => {
    const tmp = makeTmpDataDir('atlas-u36-ledger-');
    tmps.push(tmp);
    mkdirSync(tmp.dataDir, { recursive: true, mode: 0o700 });
    writeFileSync(
      join(tmp.dataDir, `${USAGE_SECTION}.json`),
      JSON.stringify({ schemaVersion: 1, sentAt: ['not an instant'] }),
    );
    const log = memoryLogger('debug');
    const sections = await openAppSettings({ dataDir: tmp.dataDir, logger: log.logger, env: {} });
    const ledger = await UsageLedger.open(sections, { now: () => NOW, logger: log.logger });
    expect(ledger.usage(NOW, 20).used).toBe(0);
    const reset = log.lines().filter((l) => l.event === 'briefing-usage-reset');
    expect(reset.map((l) => [l.reason, l.level])).toEqual([['broken', 40]]);
    expect(readdirSync(tmp.dataDir).some((f) => f.startsWith(`${USAGE_SECTION}.broken-`))).toBe(
      true,
    );
    ledger.reserve(NOW);
    await ledger.persist();
    const file = JSON.parse(readFileSync(join(tmp.dataDir, `${USAGE_SECTION}.json`), 'utf8'));
    expect(file).toEqual({ schemaVersion: 1, sentAt: [at(NOW)] });
  });

  it('pulls an instant a year ahead to now with one clock line (RD-3)', async () => {
    const log = memoryLogger('debug');
    const far = at(NOW + 365 * 24 * H);
    const sections = memorySections({
      [USAGE_SECTION]: { schemaVersion: 1, sentAt: [far, at(NOW - H)] },
    });
    const ledger = await UsageLedger.open(sections, { now: () => NOW, logger: log.logger });
    expect(ledger.usage(NOW, 20).used).toBe(2);
    expect(ledger.usage(NOW + 25 * H, 20).used).toBe(0);
    const clock = log.lines().filter((l) => l.event === 'briefing-usage-clock');
    expect(clock.map((l) => [l.pulled, l.level])).toEqual([[1, 40]]);
  });

  it('keeps the newest 200 of the window in the file (SCD-2)', async () => {
    let now = NOW;
    const sections = memorySections();
    const ledger = await UsageLedger.open(sections, { now: () => now });
    for (let i = 0; i < 230; i += 1) ledger.reserve(NOW - (230 - i) * 1_000);
    ledger.reserve(NOW - 30 * H);
    await ledger.persist();
    expect(saved(sections)).toHaveLength(200);
    expect(saved(sections)?.[199]).toBe(at(NOW - 1_000));
    now = NOW + 25 * H;
    await ledger.persist();
    expect(saved(sections)).toEqual([]);
  });

  it('reads only its own shape (version 1, sentAt instants)', () => {
    expect(parseUsage({ schemaVersion: 1 })).toEqual({ sentAt: [] });
    expect(parseUsage({ schemaVersion: 2, sentAt: [] })).toBeNull();
    expect(parseUsage({ schemaVersion: 1, sentAt: [], scope: 'x' })).toBeNull();
    expect(parseUsage({ schemaVersion: 1, sentAt: 'x' })).toBeNull();
    expect(parseUsage({ schemaVersion: 1, sentAt: [at(NOW)] })).toEqual({ sentAt: [at(NOW)] });
  });
});
