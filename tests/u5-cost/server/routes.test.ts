// C6 routes through Fastify inject (BR38.2, BR40.1-BR40.3, NFR2.29, NFR5.7, NFR6.46).
import { afterEach, describe, expect, it } from 'vitest';
import {
  COST_REQUIRED_FIELDS,
  type CostSummary,
  type IntentCostItem,
} from '../../../src/shared/contracts/index.ts';
import { call, enc, HOST, ORIGIN } from '../../u3-hierarchy-people/fixtures/app.ts';
import { ac331World, CLONE_A, costWorld, readFixture } from '../fixtures/cost-builder.ts';
import { u5App, type U5App } from '../fixtures/u5-setup.ts';

const apps: U5App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

async function app(world?: Awaited<ReturnType<typeof costWorld>>) {
  const w = world ?? (await ac331World());
  const a = await u5App(w.snapshot);
  apps.push(a);
  return { ...a, world: w };
}

const hasFields = (item: object, fields: readonly string[]) =>
  fields.filter((f) => !Object.hasOwn(item, f));

describe('U5 routes', () => {
  it('answers /cost/summary with every C6 field, amounts as two-decimal text', async () => {
    const { app: server } = await app();
    const res = await call(server, 'GET', '/api/v1/cost/summary?level=org');
    expect(res.status).toBe(200);
    const data = res.body.data as CostSummary;
    expect(hasFields(data, COST_REQUIRED_FIELDS.CostSummary)).toEqual([]);
    for (const row of data.rows) expect(hasFields(row, COST_REQUIRED_FIELDS.CostRow)).toEqual([]);
    for (const row of data.ranking)
      expect(hasFields(row, COST_REQUIRED_FIELDS.RankRow)).toEqual([]);
    for (const row of [...data.byModel, ...data.byAgent]) {
      expect(hasFields(row, COST_REQUIRED_FIELDS.ShareRow)).toEqual([]);
    }
    expect(hasFields(res.body.meta!, COST_REQUIRED_FIELDS.CostMetaExtra)).toEqual([]);
    expect(data).toMatchObject({
      totalUsd: '6.28',
      isEstimate: true,
      excludedIntentCount: 1,
      roundingDiffUsd: '0.01',
      agentRoundingDiffUsd: '0.01',
    });
    expect(data.totalUsd).toMatch(/^\d+\.\d{2}$/);
  });

  it('answers /cost/intents in the asked order, without unknown keys', async () => {
    const { app: server, world } = await app();
    const { keys } = world as Awaited<ReturnType<typeof ac331World>>;
    const res = await call(
      server,
      'GET',
      `/api/v1/cost/intents?keys=${enc([keys.kiro, 'no/such', keys.checkout].join(','))}`,
    );
    expect(res.status).toBe(200);
    const items = res.body.data as IntentCostItem[];
    for (const item of items)
      expect(hasFields(item, COST_REQUIRED_FIELDS.IntentCostItem)).toEqual([]);
    expect(items.map((i) => [i.intentKey, i.status, i.usd, i.noInfoReason])).toEqual([
      [keys.kiro, 'no-info', null, 'other-harness'],
      [keys.checkout, 'has-cost', '4.76', null],
    ]);
  });

  it('answers 400 with field and reason only, never the value sent (NFR2.29)', async () => {
    const { app: server, world } = await app();
    const { keys } = world as Awaited<ReturnType<typeof ac331World>>;
    const cases: Array<[string, string, string]> = [
      ['/api/v1/cost/summary', 'level', ''],
      ['/api/v1/cost/summary?level=team', 'level', ''],
      ['/api/v1/cost/summary?level=org&from=2026/10/01', 'from', ''],
      ['/api/v1/cost/summary?level=org&to=2026-02-30', 'to', 'format'],
      ['/api/v1/cost/summary?level=org&from=2026-10-02&to=2026-10-01', 'from', 'after-to'],
      ['/api/v1/cost/summary?level=org&page=abc', 'page', ''],
      ['/api/v1/cost/summary?level=org&page=0', 'page', ''],
      [
        `/api/v1/cost/intents?keys=${enc(Array(51).fill(keys.checkout).join(','))}`,
        'keys',
        'count',
      ],
      [`/api/v1/cost/intents?keys=${enc(`${keys.checkout},,x`)}`, 'keys', 'empty'],
      [`/api/v1/cost/intents?keys=${'k'.repeat(8_001)}`, 'keys', ''],
      [`/api/v1/cost/intents?keys=${'k'.repeat(4_097)}`, 'keys', 'length'],
      ['/api/v1/cost/intents', 'keys', ''],
    ];
    for (const [url, field, reason] of cases) {
      const res = await call(server, 'GET', url);
      expect(res.status, url).toBe(400);
      expect(res.body.error?.code).toBe('INVALID_INPUT');
      const fields = (
        res.body.error?.details as { fields: Array<{ field: string; reason: string }> }
      ).fields;
      expect(fields[0]!.field, url).toContain(field);
      if (reason) expect(fields[0]!.reason).toBe(reason);
      for (const sent of ['2026/10/01', '2026-02-30', 'team', 'abc', keys.checkout]) {
        expect(res.text, url).not.toContain(sent);
      }
    }
  });

  it('answers 404 for an unknown key without the key in the body', async () => {
    const { app: server } = await app();
    const secret = 'github.com/hidden-org/hidden-project';
    for (const level of ['org', 'project', 'space', 'intent']) {
      const res = await call(
        server,
        'GET',
        `/api/v1/cost/summary?level=${level}&key=${enc(secret)}`,
      );
      expect(res.status).toBe(404);
      expect(res.body.error?.code).toBe('NOT_FOUND');
      expect(res.text).not.toContain('hidden');
    }
  });

  it('ignores unknown query names', async () => {
    const { app: server } = await app();
    const res = await call(server, 'GET', '/api/v1/cost/summary?level=org&colour=blue&q=x');
    expect(res.status).toBe(200);
    expect((res.body.data as CostSummary).totalUsd).toBe('6.28');
    const intents = await call(server, 'GET', '/api/v1/cost/intents?keys=a&extra=1');
    expect(intents.status).toBe(200);
    expect(intents.body.data).toEqual([]);
  });

  it('registers GET only: POST /cost/summary is a 404 (NFR5.7)', async () => {
    const { app: server } = await app();
    for (const method of ['POST', 'PUT', 'DELETE'] as const) {
      const res = await server.inject({
        method,
        url: '/api/v1/cost/summary?level=org',
        headers: { host: HOST, origin: ORIGIN, 'content-type': 'application/json' },
        payload: '{}',
      });
      expect(res.statusCode, method).toBe(404);
    }
  });

  it('carries the page, the time zone and the broken counts of the scope only (NFR6.46)', async () => {
    const world = await costWorld([
      {
        name: 'shop',
        spaces: {
          default: [
            { dirName: '261015-broken', audit: { [CLONE_A]: readFixture('broken-values.md') } },
            { dirName: '261006-shrinks', audit: { [CLONE_A]: readFixture('non-monotonic.md') } },
          ],
        },
      },
      {
        name: 'clean',
        spaces: {
          default: [{ dirName: '261012-ok', audit: { [CLONE_A]: readFixture('cost-1-52.md') } }],
        },
      },
    ]);
    const { app: server } = await app(world);
    const all = await call(server, 'GET', '/api/v1/cost/summary?level=org&page=2');
    expect(all.body.meta).toMatchObject({
      page: { page: 2, pageSize: 20, total: 3 },
      timeZone: 'UTC',
      brokenCostFields: 7,
      nonMonotonicCostStages: 1,
    });
    expect((all.body.data as CostSummary).ranking).toEqual([]);
    const clean = await call(
      server,
      'GET',
      `/api/v1/cost/summary?level=project&key=${enc('github.com/demo-sample/clean')}`,
    );
    expect(clean.body.meta).toMatchObject({ brokenCostFields: 0, nonMonotonicCostStages: 0 });
    const one = await call(
      server,
      'GET',
      `/api/v1/cost/intents?keys=${enc('github.com/demo-sample/shop/default/261015-broken')}`,
    );
    expect(one.body.meta).toMatchObject({ brokenCostFields: 7, nonMonotonicCostStages: 0 });
  });
});
