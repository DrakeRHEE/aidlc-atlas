// U23 BaselineStore (C41, BR213.4-BR213.6; nfr-design/security-design.md "쓰기 범위",
// reliability-design.md "손상 복구"). The real U2 AppSettings on a temporary app data folder,
// so the atomic write, the per-mode section files and the read-only answer path are exercised
// for real. Every value here is made up (NFR4.231).
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BASELINE_SECTIONS,
  BaselineStore,
  checkBaseline,
  DEMO_BASELINE,
  parseBaseline,
} from '../../../src/server/u10-value-insights/baseline-store.ts';
import {
  openSettingsDouble,
  type SettingsDouble,
} from '../../u3-hierarchy-people/fixtures/settings-double.ts';

const doubles: SettingsDouble[] = [];
afterEach(() => {
  for (const d of doubles.splice(0)) d.cleanup();
});

/** A store over a real temporary data folder; `now` is injected (NFR8). */
async function store(now = Date.parse('2026-11-10T01:00:00Z')) {
  const double = await openSettingsDouble({ level: 'warn' });
  doubles.push(double);
  let clock = now;
  return {
    double,
    tick: (ms: number) => {
      clock += ms;
    },
    baseline: new BaselineStore({ settings: double.settings, now: () => clock }),
    files: () => readdirSync(double.dataDir).sort(),
  };
}

const GOOD = { hourlyRate: 180, currency: 'USD', hoursPerTopFr: 32 } as const;

describe('U23 baseline value checks (BR213.4, NFR2.232)', () => {
  it('accepts two positive numbers and a listed currency', () => {
    const checked = checkBaseline(GOOD);
    expect(checked.ok).toBe(true);
    expect(checked.ok && checked.value).toEqual(GOOD);
  });

  it('refuses 0 and negative numbers with not-positive, per field', () => {
    const zero = checkBaseline({ ...GOOD, hourlyRate: 0 });
    expect(zero.ok).toBe(false);
    expect(zero.ok === false && zero.fields).toEqual([
      { field: 'hourlyRate', reason: 'not-positive' },
    ]);
    const negative = checkBaseline({ ...GOOD, hoursPerTopFr: -4 });
    expect(negative.ok === false && negative.fields).toEqual([
      { field: 'hoursPerTopFr', reason: 'not-positive' },
    ]);
  });

  it('refuses NaN, Infinity and a non-number with not-a-number', () => {
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY, '180', null, undefined, {}]) {
      const checked = checkBaseline({ ...GOOD, hourlyRate: value });
      expect(checked.ok).toBe(false);
      expect(checked.ok === false && checked.fields).toEqual([
        { field: 'hourlyRate', reason: 'not-a-number' },
      ]);
    }
  });

  it('refuses a currency outside the list with unknown-currency (AC2.1.3)', () => {
    for (const currency of ['EUR', 'usd', '', 7, null]) {
      const checked = checkBaseline({ ...GOOD, currency });
      expect(checked.ok === false && checked.fields).toEqual([
        { field: 'currency', reason: 'unknown-currency' },
      ]);
    }
    expect(checkBaseline({ ...GOOD, currency: 'KRW' }).ok).toBe(true);
  });

  it('names every failing field at once, in contract order (AC2.1.2)', () => {
    const checked = checkBaseline({ hourlyRate: 0, currency: 'EUR', hoursPerTopFr: 'x' });
    expect(checked.ok === false && checked.fields).toEqual([
      { field: 'hourlyRate', reason: 'not-positive' },
      { field: 'currency', reason: 'unknown-currency' },
      { field: 'hoursPerTopFr', reason: 'not-a-number' },
    ]);
  });

  it('reads a saved section only when its shape holds (reliability-design.md)', () => {
    expect(parseBaseline({ ...GOOD, updatedAt: '2026-11-10T01:00:00.000Z' })).toEqual({
      ...GOOD,
      updatedAt: '2026-11-10T01:00:00.000Z',
    });
    expect(parseBaseline({})).toBeNull();
    expect(parseBaseline({ ...GOOD, updatedAt: '' })).toBeNull();
    expect(parseBaseline({ ...GOOD, updatedAt: 7 })).toBeNull();
    expect(parseBaseline({ ...GOOD, hourlyRate: -1, updatedAt: 'x' })).toBeNull();
    expect(parseBaseline({ ...GOOD, currency: 'EUR', updatedAt: 'x' })).toBeNull();
  });
});

describe('U23 baseline store (BR213.5, BR213.6, NFR5.231)', () => {
  it('answers unset in real mode while nothing is saved (BR213.2)', async () => {
    const s = await store();
    expect(await s.baseline.get('real')).toEqual({ set: false });
  });

  it('answers the made-up sample default in demo mode (BR213.6, NFR4.231)', async () => {
    const s = await store();
    const data = await s.baseline.get('demo');
    expect(data).toEqual({ set: true, ...DEMO_BASELINE });
    expect(DEMO_BASELINE.hourlyRate).toBeGreaterThan(0);
    expect(DEMO_BASELINE.hoursPerTopFr).toBeGreaterThan(0);
    // Reading never writes: no section file was created by the GET path (NFR5.232).
    expect(s.files()).not.toContain('baseline-demo.json');
  });

  it('saves the three values with an updatedAt and reads them back', async () => {
    const s = await store();
    const saved = await s.baseline.save('real', GOOD);
    expect(saved).toEqual({ set: true, ...GOOD, updatedAt: '2026-11-10T01:00:00.000Z' });
    expect(await s.baseline.get('real')).toEqual(saved);
    expect(s.files()).toContain('baseline.json');
  });

  it('raises updatedAt on every save (BR213.4, BR217.1)', async () => {
    const s = await store();
    const first = await s.baseline.save('real', GOOD);
    s.tick(60_000);
    const second = await s.baseline.save('real', { ...GOOD, hourlyRate: 200 });
    expect(second.updatedAt! > first.updatedAt!).toBe(true);
    expect(second.hourlyRate).toBe(200);
  });

  it('keeps the two modes in separate sections (BR213.5, NFR5)', async () => {
    const s = await store();
    await s.baseline.save('real', GOOD);
    // The demo mode still answers the sample default: the real value did not leak.
    expect(await s.baseline.get('demo')).toEqual({ set: true, ...DEMO_BASELINE });
    await s.baseline.save('demo', { hourlyRate: 90, currency: 'KRW', hoursPerTopFr: 8 });
    expect(await s.baseline.get('real')).toMatchObject({ hourlyRate: 180, currency: 'USD' });
    expect(await s.baseline.get('demo')).toMatchObject({ hourlyRate: 90, currency: 'KRW' });
    expect(s.files()).toEqual(['baseline-demo.json', 'baseline.json']);
  });

  it('writes only its own section (NFR5.231)', async () => {
    const s = await store();
    const before = s.files();
    await s.baseline.save('real', GOOD);
    expect(s.files().filter((f) => !before.includes(f))).toEqual(['baseline.json']);
  });

  it('reads a section file that is not JSON as unset and leaves the file untouched', async () => {
    const s = await store();
    const path = join(s.double.dataDir, `${BASELINE_SECTIONS.real}.json`);
    writeFileSync(path, 'not json at all', 'utf8');
    expect(await s.baseline.get('real')).toEqual({ set: false });
    // The validating read would have renamed it to baseline.broken-<time>.json (= a write).
    expect(s.files()).toContain('baseline.json');
    expect(s.files().some((f) => f.includes('broken'))).toBe(false);
    expect(s.double.settings.recovered()).toEqual([]);
  });

  it('reads a malformed section as unset and leaves the file untouched (BR213.2)', async () => {
    const s = await store();
    const path = join(s.double.dataDir, `${BASELINE_SECTIONS.real}.json`);
    writeFileSync(
      path,
      JSON.stringify({ schemaVersion: 1, hourlyRate: -3, currency: 'EUR' }),
      'utf8',
    );
    expect(await s.baseline.get('real')).toEqual({ set: false });
    expect(s.files()).toContain('baseline.json');
    expect(s.files().some((f) => f.includes('broken'))).toBe(false);
  });

  it('falls back to the sample default when the demo section is malformed', async () => {
    const s = await store();
    writeFileSync(
      join(s.double.dataDir, `${BASELINE_SECTIONS.demo}.json`),
      JSON.stringify({ schemaVersion: 1, hoursPerTopFr: 0 }),
      'utf8',
    );
    expect(await s.baseline.get('demo')).toEqual({ set: true, ...DEMO_BASELINE });
    expect(s.files().some((f) => f.includes('broken'))).toBe(false);
  });

  it('quarantines a broken section on the write path, by the existing rule (NFR6.234)', async () => {
    const s = await store();
    writeFileSync(join(s.double.dataDir, `${BASELINE_SECTIONS.real}.json`), '{oops', 'utf8');
    const saved = await s.baseline.save('real', GOOD);
    expect(saved.set).toBe(true);
    expect(s.double.settings.recovered().map((r) => r.section)).toEqual(['baseline']);
    expect(s.files().some((f) => f.startsWith('baseline.broken-'))).toBe(true);
    expect(await s.baseline.get('real')).toEqual(saved);
  });

  it('reads a section it cannot read at all as unset, with a warn line and no write (review R-06)', async () => {
    const s = await store();
    const log = memoryLogger('warn');
    const baseline = new BaselineStore({ settings: s.double.settings, logger: log.logger });
    // A folder where the section file should be: reading it fails with EISDIR, not ENOENT.
    mkdirSync(join(s.double.dataDir, `${BASELINE_SECTIONS.real}.json`));
    expect(await baseline.get('real')).toEqual({ set: false });
    expect(await baseline.get('demo')).toEqual({ set: true, ...DEMO_BASELINE });
    const lines = log.lines().filter((l) => l.event === 'baseline-unreadable');
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ section: 'baseline', code: 'EISDIR' });
    // Section name and error code only: no path of this computer reaches the log.
    expect(JSON.stringify(lines[0])).not.toContain(s.double.dataDir);
    expect(s.files().some((f) => f.includes('broken'))).toBe(false);
  });

  it('reports the saved data mode of the settings', async () => {
    const s = await store();
    expect(s.baseline.settingsMode).toBe('demo');
    await s.double.settings.updateSettings({ dataMode: 'real' });
    expect(s.baseline.settingsMode).toBe('real');
  });
});
