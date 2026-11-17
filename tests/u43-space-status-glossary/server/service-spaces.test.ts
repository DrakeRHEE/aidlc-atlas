// U43 team status service (C49; rules.md BR431.1, BR432.1, BR435.3; performance-design.md PD-1;
// reliability-design.md RD-1, RD-2; observability-design.md OD-1): /anomalies and
// /anomalies/spaces at once judge once (one build, one computed line, one directory read), in
// turn too, and the items are worked out once per held list; the counts leave archived and
// other out; a stale source marks its project's spaces only (all stale: still an answer, every
// space stale); a snapshot that keeps changing is 409; a failed computation leaves no shared
// promise behind. A second part checks the demo snapshot's counts against the team detail list
// API (the U3 status filter) through the real doors. Every value is made up or demo data.
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { SpaceStatus } from '../../../src/shared/contracts/index.ts';
import { createApp } from '../../../src/server/http/app.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { createU3 } from '../../../src/server/u3-hierarchy-people/register.ts';
import { createU4 } from '../../../src/server/u4-decisions-time/register.ts';
import { createU5 } from '../../../src/server/u5-cost/register.ts';
import { loadAnomalyAsOf } from '../../../src/server/u7-demo/index.ts';
import { createU9 } from '../../../src/server/u9-traceability/register.ts';
import {
  AnomaliesRetryError,
  AnomalyService,
  anomalyRoutes,
} from '../../../src/server/u11-briefing/index.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { anomalySetup, call, run } from '../../u32-anomalies/fixtures/anomaly-doors.ts';
import { demoSnapshot } from '../../u3-hierarchy-people/fixtures/app.ts';
import {
  openSettingsDouble,
  type SettingsDouble,
} from '../../u3-hierarchy-people/fixtures/settings-double.ts';
import {
  intentRecord,
  mutableStore,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';

const ALPHA = 'github.com/demo-u43/alpha';
const BETA = 'github.com/demo-u43/beta';
const OPEN = `${ALPHA}/default/261102-open`;

/** Two projects: alpha (four statuses in default, an empty space), beta (one in flight). */
function twoProjects(freshness: Snapshot['freshness'] = []): Snapshot {
  const alpha = workspace({
    sourceId: 'local:alpha',
    remote: `https://${ALPHA}`,
    spaces: [
      spaceRecord('default', [
        intentRecord({ slug: 'done', dirName: '261101-done', status: 'complete' }),
        intentRecord({ slug: 'open', dirName: '261102-open' }),
        intentRecord({ slug: 'old', dirName: '261103-old', status: 'archived' }),
        intentRecord({ slug: 'paused', dirName: '261104-paused', status: 'paused' }),
      ]),
      spaceRecord('empty', []),
    ],
  });
  const beta = workspace({
    sourceId: 'local:beta',
    remote: `https://${BETA}`,
    spaces: [spaceRecord('default', [intentRecord({ slug: 'calm', dirName: '261105-calm' })])],
  });
  const snapshot = snapshotOf([alpha, beta], { dataMode: 'real', snapshotId: 'snap-u43' });
  return { ...snapshot, freshness };
}

/** OPEN sits in its stage since 2026-10-20: a high stage dwell, so alpha/default is blocked. */
const setupOf = (snapshot = twoProjects(), extra: Parameters<typeof anomalySetup>[0] = {}) =>
  anomalySetup({
    snapshot,
    runs: [
      run({
        stageRunId: `${OPEN}#r`,
        intentKey: OPEN,
        stage: 'user-stories',
        startedAt: '2026-10-20T00:00:00.000Z',
      }),
    ],
    ...extra,
  });

const computedLines = (setup: ReturnType<typeof setupOf>) =>
  setup.log.lines().filter((l) => l.event === 'anomalies-computed');
const byKey = (items: readonly SpaceStatus[], key: string) =>
  items.find((s) => s.spaceKey === key)!;

describe('U43 one judgement for both routes (PD-1, OD-1)', () => {
  it('judges once when /anomalies and /anomalies/spaces come at the same time', async () => {
    const setup = setupOf();
    const [list, spaces] = await Promise.all([
      setup.service.anomalies({ kind: 'org' }),
      setup.service.spaceStatuses(),
    ]);
    expect(setup.service.builds).toBe(1);
    expect(setup.doors.calls.directory).toBe(1);
    expect(computedLines(setup)).toHaveLength(1);
    expect(list.snapshot.snapshotId).toBe('snap-u43');
    expect(spaces.data.items).toHaveLength(3);
    expect(byKey(spaces.data.items, `${ALPHA}/default`).top?.anomalyId).toBe(
      list.data.items.find((a) => a.target.intentKey === OPEN || a.target.key === OPEN)?.anomalyId,
    );
  });

  it('judges once in turn too, and works the items out once per held list', async () => {
    const setup = setupOf();
    await setup.service.anomalies({ kind: 'org' });
    const first = await setup.service.spaceStatuses();
    const second = await setup.service.spaceStatuses();
    expect(setup.service.builds).toBe(1);
    expect(second.data.items).toBe(first.data.items);
    expect(setup.service.memoCount).toBe(1);
    // A briefing at another reference instant takes the second slot (MEMO_SLOTS 2).
    await setup.service.anomalies({ kind: 'org' }, { asOf: '2026-11-01T00:00:00Z' });
    expect(setup.service.memoCount).toBe(2);
    expect(setup.service.builds).toBe(2);
  });

  it('leaves no shared computation behind after a failed door', async () => {
    let fail = true;
    const setup = setupOf(twoProjects(), {
      afterAwait: (door) => {
        if (door === 'directory' && fail) {
          fail = false;
          throw new Error('door failed');
        }
      },
    });
    await expect(setup.service.spaceStatuses()).rejects.toThrow('door failed');
    const answer = await setup.service.spaceStatuses();
    expect(answer.data.items).toHaveLength(3);
    expect(setup.service.builds).toBe(1);
  });
});

describe('U43 counts, stale and retry (BR431.1, BR432.1, BR435.3, RD-1, RD-2)', () => {
  it('counts in-progress and complete per space, archived and other in neither', async () => {
    const { data } = await setupOf().service.spaceStatuses();
    expect(byKey(data.items, `${ALPHA}/default`).counts).toEqual({
      inProgress: 1,
      completed: 1,
      blocked: 1,
    });
    expect(byKey(data.items, `${ALPHA}/empty`)).toEqual({
      spaceKey: `${ALPHA}/empty`,
      label: 'empty',
      counts: { inProgress: 0, completed: 0, blocked: 0 },
      top: null,
      stale: false,
    });
    expect(byKey(data.items, `${BETA}/default`).counts).toEqual({
      inProgress: 1,
      completed: 0,
      blocked: 0,
    });
    // The blocked space first (high top), then the rest by label and key.
    expect(data.items.map((s) => s.spaceKey)).toEqual([
      `${ALPHA}/default`,
      `${BETA}/default`,
      `${ALPHA}/empty`,
    ]);
  });

  it('gives no card to a space the directory list does not hold (code review Minor 4)', async () => {
    const snapshot = twoProjects();
    const spaceByKey = Object.fromEntries(
      Object.entries(snapshot.index.spaceByKey).filter(([key]) => key !== `${ALPHA}/empty`),
    );
    const { data } = await setupOf({
      ...snapshot,
      index: { ...snapshot.index, spaceByKey },
    }).service.spaceStatuses();
    expect(data.items.map((s) => s.spaceKey)).toEqual([`${ALPHA}/default`, `${BETA}/default`]);
  });

  it('marks the spaces of the one stale source only, and every space when all are stale', async () => {
    const at = '2026-10-25T00:00:00.000Z';
    const one = await setupOf(
      twoProjects([{ sourceId: 'local:beta', stale: true, lastGoodAt: at, cause: 'failed' }]),
    ).service.spaceStatuses();
    expect(one.data.items.filter((s) => s.stale).map((s) => s.spaceKey)).toEqual([
      `${BETA}/default`,
    ]);
    const all = await setupOf(
      twoProjects([
        { sourceId: 'local:alpha', stale: true, lastGoodAt: at, cause: 'failed' },
        { sourceId: 'local:beta', stale: true, lastGoodAt: at, cause: 'failed' },
      ]),
    ).service.spaceStatuses();
    expect(all.data.items).toHaveLength(3);
    expect(all.data.items.every((s) => s.stale)).toBe(true);
  });

  it('gives up with 409 when the snapshot never holds still', async () => {
    let n = 0;
    const setup = setupOf(twoProjects(), { snapshotIdOf: () => `other-${(n += 1)}` });
    await expect(setup.service.spaceStatuses()).rejects.toBeInstanceOf(AnomaliesRetryError);
    expect(setup.service.builds).toBe(0);
    expect(setup.log.lines().filter((l) => l.event === 'anomalies-retry-exhausted')).toHaveLength(
      1,
    );
  });
});

describe('U43 demo counts match the team detail list (AC10.1.1)', () => {
  let app: FastifyInstance;
  let double: SettingsDouble;

  beforeAll(async () => {
    const snapshot = await demoSnapshot('demo');
    double = await openSettingsDouble({ dataMode: 'demo', level: 'info' });
    const store = mutableStore(snapshot);
    const logger = double.log.logger;
    const u3 = createU3({ store, settings: double.settings, appRoot: APP_ROOT, logger });
    const u4 = createU4({ store, directory: u3.directory, logger, timeZone: 'UTC' });
    const u5 = createU5({ store, directory: u3.directory, logger, timeZone: 'UTC' });
    const u9 = createU9({ store, directory: u3.directory, logger });
    const anomalies = new AnomalyService({
      store,
      directory: u3.directory,
      decisions: u4.runtime.index,
      cost: u5.ledger,
      trace: u9.index,
      sampleAsOf: loadAnomalyAsOf(APP_ROOT, logger),
      logger,
    });
    app = await createApp({
      port: 4790,
      logger,
      routes: [{ plugin: anomalyRoutes, options: { anomalies } }, u3.routes],
    });
  }, 60_000);

  afterAll(async () => {
    await app.close();
    double.cleanup();
  });

  const totalOf = async (spaceKey: string, status: string): Promise<number> => {
    const answer = await call(
      app,
      `/api/v1/intents?spaceKey=${encodeURIComponent(spaceKey)}&status=${status}`,
    );
    expect(answer.status, JSON.stringify(answer.body).slice(0, 200)).toBe(200);
    return Number((answer.body.meta?.page as { total?: number } | undefined)?.total);
  };

  it('gives every demo space the in-progress and complete totals of the status filter', async () => {
    const answer = await call(app, '/api/v1/anomalies/spaces');
    const items = (answer.body.data as unknown as { items: SpaceStatus[] }).items;
    expect(items.length).toBeGreaterThanOrEqual(2);
    for (const s of items) {
      expect(s.counts.inProgress, s.spaceKey).toBe(await totalOf(s.spaceKey, 'in-flight'));
      expect(s.counts.completed, s.spaceKey).toBe(await totalOf(s.spaceKey, 'complete'));
      expect(s.counts.blocked, s.spaceKey).toBeLessThanOrEqual(s.counts.inProgress);
    }
    console.info(
      `u43 demo cards: ${items.map((s) => `${s.spaceKey} ${s.counts.inProgress}/${s.counts.completed}/${s.counts.blocked} ${s.top?.kind ?? 'none'}:${s.top?.severity ?? '-'}`).join('; ')}`,
    );
  });
});
