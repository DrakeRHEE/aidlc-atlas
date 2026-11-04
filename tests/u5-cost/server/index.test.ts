// The cost ledger's cache, snapshot matching and the costSummary door (BR40.4, BR43.1,
// NFR1.51, NFR6.43, NFR6.45) over the real U3 hierarchy and app settings.
import { afterEach, describe, expect, it } from 'vitest';
import type { CostSummary } from '../../../src/shared/contracts/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { CostLedger } from '../../../src/server/u5-cost/index.ts';
import { call, enc } from '../../u3-hierarchy-people/fixtures/app.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { ac331World } from '../fixtures/cost-builder.ts';
import { u5App, type U5App } from '../fixtures/u5-setup.ts';

const apps: U5App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

async function setup(level = 'info') {
  const world = await ac331World();
  const a = await u5App(world.snapshot, { level });
  apps.push(a);
  return { ...a, world };
}

const restamp = (s: Snapshot, snapshotId: string): Snapshot => Object.freeze({ ...s, snapshotId });

describe('U5 cost ledger', () => {
  it('serves the second request from the cached bundle (BR40.4)', async () => {
    const { u5 } = await setup();
    const first = await u5.ledger.view();
    const second = await u5.ledger.view();
    expect(second.bundle).toBe(first.bundle);
    expect(u5.ledger.builds).toBe(1);
    await u5.ledger.summary({ level: 'org', from: '2026-10-01', to: '2026-10-31' });
    await u5.ledger.summary({ level: 'intent' });
    expect(u5.ledger.builds).toBe(1);
  });

  it('builds a new bundle for a new snapshot and drops the old slot (NFR1.51)', async () => {
    const { u5, store, world } = await setup();
    const first = await u5.ledger.view();
    store.set(restamp(world.snapshot, 'snap-u5-2'));
    const second = await u5.ledger.view();
    expect(second.bundle).not.toBe(first.bundle);
    expect(second.bundle.snapshotId).toBe('snap-u5-2');
    expect(u5.ledger.cachedBundle).toBe(second.bundle);
    expect(u5.ledger.builds).toBe(2);
  });

  it('shows a new organization on the next request without rebuilding the bundle (NFR6.43)', async () => {
    const { app, u5 } = await setup();
    const before = await call(app, 'GET', '/api/v1/cost/summary?level=org');
    expect((before.body.data as CostSummary).rows.map((r) => r.label)).toEqual(['demo-sample']);
    const saved = await call(app, 'PUT', '/api/v1/org-assignments', {
      projectKey: 'github.com/demo-sample/shop',
      orgName: 'Retail Group',
    });
    expect(saved.status).toBe(200);
    const after = await call(app, 'GET', '/api/v1/cost/summary?level=org');
    const rows = (after.body.data as CostSummary).rows;
    expect(rows.map((r) => [r.label, r.usd])).toEqual([
      ['Retail Group', '6.28'],
      ['demo-sample', null],
    ]);
    expect(u5.ledger.builds).toBe(1);
  });

  it('answers 409 READ_IN_PROGRESS when the snapshot changes on every try', async () => {
    const { world, u3 } = await setup();
    let n = 0;
    const ledger = new CostLedger({
      store: { get: () => restamp(world.snapshot, `moving-${(n += 1)}`) },
      directory: u3.directory,
    });
    await expect(ledger.view()).rejects.toMatchObject({
      statusCode: 409,
      code: 'READ_IN_PROGRESS',
      message: '기록을 읽는 중입니다. 잠시 뒤에 다시 시도하세요.',
    });
    expect(n).toBe(10);
    expect(ledger.builds).toBe(0);
  });

  it('gives U7/U8 the summary in integer cents and null for an unknown key (BR43.1)', async () => {
    const { u5, world } = await setup();
    const summary = await u5.costSummary({ level: 'org' });
    expect(summary).toMatchObject({ totalCents: 628, modelRoundingDiffCents: 1 });
    expect(Number.isInteger(summary!.totalCents)).toBe(true);
    expect(summary!.ranking.map((r) => r.cents)).toEqual([476, 152]);
    expect(await u5.costSummary({ level: 'intent', key: 'no/such' })).toBeNull();
    const one = await u5.costSummary({ level: 'intent', key: world.keys.checkout });
    expect(one!.rows).toEqual([expect.objectContaining({ kind: 'stage', cents: 476 })]);
    await expect(u5.costSummary({ level: 'org', from: '2026-13-01' })).rejects.toMatchObject({
      statusCode: 400,
    });
    await expect(u5.costSummary({ level: 'org', page: 0 })).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('logs cost-built at debug, or cost-slow at warn, with counts and time only (NFR6.45)', async () => {
    const { app, double } = await setup('debug');
    await call(app, 'GET', `/api/v1/cost/summary?level=org&key=${enc('github.com/demo-sample')}`);
    const built = double.log.lines().filter((l) => l.event === 'cost-built');
    expect(built).toHaveLength(1);
    const { level: _l, time: _t, pid: _p, hostname: _h, msg, ...rest } = built[0]!;
    expect(msg).toBe('cost-built');
    expect(Object.keys(rest).sort()).toEqual([
      'brokenCostFields',
      'event',
      'intents',
      'ms',
      'nonMonotonicCostStages',
      'stageCosts',
    ]);
    expect(rest).toMatchObject({ intents: 3, stageCosts: 2 });
    const log = memoryLogger('info');
    const world = await ac331World();
    const slow = new CostLedger({
      store: { get: () => world.snapshot },
      directory: { listIntents: async () => [] },
      logger: log.logger,
      slowMs: -1,
    });
    await slow.view();
    expect(log.lines().filter((l) => l.event === 'cost-slow')).toHaveLength(1);
  });
});
