import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U44 fixed org samples (BR444.1, BR442.7; NFR2.444, NFR2.448; AC3.8.2 with AC3.7.1-AC3.7.5) over
// the real server on the demo records in sample mode: demo/briefing-samples.json holds eight
// samples - the six U36 ones and the org scope in ko and en - and every sample's pack hash is the
// current demo pack's (pack version 3 unchanged, so the six earlier hashes stay); the org POST
// answers done with nothing dropped, no person anywhere, no key in its scope, no client load and
// no ledger file; the org samples hold no demo person's name or e-mail and the file stays within
// 32 KB. Every request goes to the loopback.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FACT_PACK_SCHEMA_VERSION } from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import {
  parseSampleFile,
  sampleKeyOf,
} from '../../../src/server/u11-briefing/briefing/sample-briefings.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { demoWorld } from '../../u34-briefing-privacy/fixtures/demo-world.ts';
import {
  call,
  DEMO_SCOPES,
  demoServer,
  queryOf,
  type DemoServer,
} from '../../u36-briefing-controls/fixtures/controls-setup.ts';

const FILE = join(APP_ROOT, 'demo', 'briefing-samples.json');
const LANGS = ['ko', 'en'] as const;
const ORG_QUERY = (lang: string) => `scope=org&lang=${lang}`;

let s: DemoServer;
beforeAll(async () => {
  s = await demoServer();
}, 60_000);
afterAll(async () => s.close());

const samples = () => {
  const parsed = parseSampleFile(readFileSync(FILE, 'utf8'));
  return parsed.ok ? parsed : null;
};

describe('U44 org samples (BR444.1)', () => {
  it('holds eight samples whose pack hashes are the current demo packs, version 3 kept', async () => {
    const parsed = samples();
    expect([parsed?.samples.size, parsed?.dropped, FACT_PACK_SCHEMA_VERSION]).toEqual([8, 0, 3]);
    const hashes: Array<[string, string | undefined, string | undefined]> = [];
    for (const lang of LANGS) {
      for (const scope of DEMO_SCOPES) {
        const state = await call(s, `/briefings?${queryOf(scope, lang)}`);
        const sample = parsed?.samples.get(sampleKeyOf(scope.kind, scope.key, lang));
        hashes.push([`${scope.key} ${lang}`, state.body.data.packHash, sample?.packHash]);
      }
      const org = await call(s, `/briefings?${ORG_QUERY(lang)}`);
      expect(org.body.data).toMatchObject({ state: 'ready', sample: true });
      expect(org.body.data.scope).toEqual({ kind: 'org', label: 'organization' });
      const sample = parsed?.samples.get(sampleKeyOf('org', 'org', lang));
      hashes.push([`org ${lang}`, org.body.data.packHash, sample?.packHash]);
    }
    expect(hashes.filter(([, now, file]) => now === undefined || now !== file)).toEqual([]);
  });

  it('answers the org POST done with nothing dropped, no person and nothing sent', async () => {
    for (const lang of LANGS) {
      const { packHash } = (await call(s, `/briefings?${ORG_QUERY(lang)}`)).body.data;
      const body = { scope: 'org', lang, packHash };
      const res = await call(s, '/briefings', { method: 'POST', body });
      const b = res.body.data.briefing;
      const got = [res.status, res.body.data.state, b.droppedCount, b.allDropped, b.model];
      expect([lang, ...got]).toEqual([lang, 200, 'done', 0, false, 'sample']);
      expect(b.items.length >= 3 && b.items.length <= 5).toBe(true);
      const texts = JSON.stringify(b);
      expect(texts).not.toMatch(/사람 [0-9]|Person [0-9]/);
      expect((await call(s, `/briefings?${ORG_QUERY(lang)}`)).body.data.state).toBe('done');
    }
    expect(s.loads.loads).toBe(0);
    expect(existsSync(join(s.tmp.dataDir, 'briefing-usage.json'))).toBe(false);
  });

  it('keeps the org samples free of demo names and e-mails, the file within 32 KB (NFR2.448)', async () => {
    expect(statSync(FILE).size).toBeLessThanOrEqual(32 * 1024);
    const org = JSON.stringify(
      [...(samples()?.samples.values() ?? [])].filter((x) => x.scope.kind === 'org'),
    );
    const world = await demoWorld();
    try {
      const names = [
        ...world.people.people.flatMap((p) => [p.displayName, ...p.emails]),
        ...world.laneNames,
      ].filter((n) => n.trim().length >= 2);
      expect(names.length).toBeGreaterThan(0);
      expect(names.filter((n) => org.includes(n))).toEqual([]);
      expect(org).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
      expect(org.length).toBeGreaterThan(1_000);
    } finally {
      await world.cleanup();
    }
  });
});
