// U21 GET /analytics/plugin-spread (C39; BR131.1-BR131.3; NFR1.213, NFR5.211, NFR6.213,
// NFR6.214): the C39 answer over the real sample app (both emit branches, the sort, the field
// order), the period/timeZone 400s and the unknown-kind 404 through the existing route rules,
// the 409 after five snapshot mismatches, the earlier kinds unchanged, the numbers agreeing
// with /plugin-status?kind=aidlc (the two paths read one C34 memo), the cross-order
// aidlcBuilds 1, and the read-only proof (sample plugin and harness file hashes unchanged).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ANALYTICS_KINDS,
  REPORT_REQUIRED_FIELDS,
  type PluginSpreadAnalytics,
  type PluginStatusPage,
} from '../../../src/shared/contracts/index.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import {
  alphaSnapshot,
  call,
  intentRecord,
  sampleSnapshot,
  u8App,
  u8Double,
  u8DoubleApp,
  type U8App,
} from '../../u8-reports-analytics/fixtures/u8-setup.ts';

const apps: U8App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

async function sampleApp(): Promise<U8App> {
  const a = await u8App(await sampleSnapshot());
  apps.push(a);
  return a;
}

const SPREAD = '/api/v1/analytics/plugin-spread';

/** The sample plugin folder files and the harness plugin files the spread answer derives from. */
const WATCHED = [
  'demo/plugins/prd-doc/.aidlc-plugin/plugin.json',
  'demo/plugins/design-handoff/.aidlc-plugin/plugin.json',
  'demo/plugins/review-kit/.aidlc-plugin/plugin.json',
  'demo/workspaces/orders/.claude/tools/data/harness.json',
  'demo/workspaces/orders/.claude/tools/data/plugin-compose-prd-doc.json',
  'demo/workspaces/studio/.claude/tools/data/plugin-compose-prd-doc.json',
];

const hashes = (): Record<string, string> =>
  Object.fromEntries(
    WATCHED.map((rel) => [
      rel,
      createHash('sha256')
        .update(readFileSync(join(APP_ROOT, rel)))
        .digest('hex'),
    ]),
  );

describe('U21 /analytics/plugin-spread answer (C39, BR131.1)', () => {
  it('answers both emit branches of the sample, sorted, with the C39 fields in order', async () => {
    const { app } = await sampleApp();
    const before = hashes();
    const res = await call(app, SPREAD);
    expect(res.status).toBe(200);
    const data = res.body.data as PluginSpreadAnalytics;
    for (const row of data.rows) {
      expect(Object.keys(row)).toEqual(REPORT_REQUIRED_FIELDS.PluginSpreadRow);
    }
    // Branch (a): pairs a judged organization uses. Branch (b): the no-org group (sandbox,
    // whose only project has no judgeable harness) gets one row per catalog column.
    const used = data.rows.filter((r) => r.adopted >= 1);
    expect(used.length).toBeGreaterThan(0);
    expect(used.every((r) => r.judgeable >= 1)).toBe(true);
    const unknownOnly = data.rows.filter((r) => r.judgeable === 0);
    expect(unknownOnly.length).toBeGreaterThan(0);
    expect(unknownOnly.every((r) => r.adopted === 0 && r.unknownCount >= 1)).toBe(true);
    // Sorted by orgName then plugin.
    const keys = data.rows.map((r) => `${r.orgName}\u0000${r.orgKey}\u0000${r.plugin}`);
    expect(keys).toEqual([...keys].sort());
    // meta is the sibling ReportMeta (no page), and the answer reads only (NFR5.211).
    expect(res.body.meta).toMatchObject({ timeZone: 'UTC' });
    expect(res.body.meta!['page']).toBeUndefined();
    expect(hashes()).toEqual(before);
  });

  it('agrees with /plugin-status?kind=aidlc on every number of one snapshot (NFR6.214)', async () => {
    const { app } = await sampleApp();
    const data = (await call(app, SPREAD)).body.data as PluginSpreadAnalytics;
    const page = (await call(app, '/api/v1/plugin-status?kind=aidlc')).body
      .data as PluginStatusPage;
    const byOrg = new Map<string, { judgeable: number; unknown: number }>();
    const adoptedOf = new Map<string, number>();
    for (const row of page.rows) {
      const fold = byOrg.get(row.orgKey) ?? { judgeable: 0, unknown: 0 };
      if (row.adoption!.unknown) fold.unknown += 1;
      else fold.judgeable += 1;
      byOrg.set(row.orgKey, fold);
      for (const e of row.adoption!.enabled) {
        const key = `${row.orgKey}\u0000${e.name}`;
        adoptedOf.set(key, (adoptedOf.get(key) ?? 0) + 1);
      }
    }
    expect(data.rows.length).toBeGreaterThan(0);
    for (const row of data.rows) {
      const fold = byOrg.get(row.orgKey)!;
      expect(row.unknownCount, row.orgKey).toBe(fold.unknown);
      expect(row.judgeable, row.orgKey).toBe(fold.judgeable);
      const adopted = adoptedOf.get(`${row.orgKey}\u0000${row.plugin}`) ?? 0;
      expect(row.adopted, `${row.orgKey} ${row.plugin}`).toBe(adopted);
    }
  });

  it('computes the C34 memo once whichever path asks first (NFR1.213)', async () => {
    const first = await sampleApp();
    await call(first.app, '/api/v1/plugin-status?kind=aidlc');
    await call(first.app, SPREAD);
    expect(first.u6.governance.aidlcBuilds).toBe(1);
    const second = await sampleApp();
    await call(second.app, SPREAD);
    await call(second.app, '/api/v1/plugin-status?kind=aidlc');
    expect(second.u6.governance.aidlcBuilds).toBe(1);
  });
});

describe('U21 /analytics/plugin-spread route rules (BR131.3)', () => {
  it('refuses from, to and a differing timeZone with the sibling 400, field name only', async () => {
    const { app } = await sampleApp();
    const cases: Array<[string, string]> = [
      [`${SPREAD}?from=2026-10-01&to=2026-10-31`, 'from'],
      [`${SPREAD}?from=2026-10-01`, 'from'],
      [`${SPREAD}?to=2026-10-31`, 'from'],
      [`${SPREAD}?timeZone=Europe%2FBerlin`, 'timeZone'],
    ];
    for (const [url, field] of cases) {
      const res = await call(app, url);
      expect(res.status, url).toBe(400);
      expect(res.body.error?.code, url).toBe('INVALID_INPUT');
      expect(res.body.error?.details?.fields, url).toEqual([{ field, reason: 'invalid' }]);
    }
  });

  it('keeps the unknown-kind 404 and the earlier kinds answering 200', async () => {
    const { app } = await sampleApp();
    expect((await call(app, '/api/v1/analytics/plugin-spreads')).status).toBe(404);
    for (const kind of ANALYTICS_KINDS) {
      expect((await call(app, `/api/v1/analytics/${kind}`)).status, kind).toBe(200);
    }
  });

  it('answers 409 READ_IN_PROGRESS after five snapshot mismatches', async () => {
    const snapshot = alphaSnapshot([intentRecord({ slug: 'one' })]);
    const always = u8Double(snapshot, { snapshotIdOf: () => 'another-snapshot' });
    const app = await u8DoubleApp(always);
    const res = await call(app, SPREAD);
    expect(res.status).toBe(409);
    expect(res.body.error?.code).toBe('READ_IN_PROGRESS');
    await app.close();
  });

  it('reuses the analytics cache: the second spread answer is cached', async () => {
    const setup = u8Double(alphaSnapshot([intentRecord({ slug: 'one' })]), {
      adoption: {
        plugins: ['prd'],
        projects: [
          {
            projectKey: 'github.com/demo-real/alpha',
            orgKey: 'github.com/demo-real',
            unknown: false,
            enabled: ['prd'],
          },
        ],
      },
    });
    const first = await setup.reports.analytics('plugin-spread', {});
    expect(first.cached).toBe(false);
    expect(first.data.rows).toEqual([
      {
        orgKey: 'github.com/demo-real',
        orgName: 'demo-real',
        plugin: 'prd',
        adopted: 1,
        judgeable: 1,
        unknownCount: 0,
      },
    ]);
    const second = await setup.reports.analytics('plugin-spread', {});
    expect(second.cached).toBe(true);
    expect(setup.reports.builds).toBe(1);
    // plugin-spread skips decisions.view() like rule-spread (BR131.3).
    expect(setup.doors.calls.decisions).toBe(0);
  });
});
