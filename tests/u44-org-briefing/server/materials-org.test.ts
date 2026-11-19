import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U44 org materials (BR442.1-BR442.3, BR442.8; PD-2, PD-3; NFR1.446, NFR6.443, NFR2.442) over the
// U33 2,000-intent world and its real AnomalyService: the totals count every intent and equal the
// sums of the space summaries; each space summary's counts and the space order are the U43 team
// status at the same reference hour (worked out from the whole anomaly index, beyond the pack's
// 20 anomalies); a second attempt at the same hour judges nothing again; the earliest lastGoodAt
// of every stale source is the org's; a door without spaceStatuses is BriefingDoorMissingError;
// a team status answer of another snapshot is RETRY. Made-up values.
import { describe, expect, it } from 'vitest';
import { RETRY } from '../../../src/server/snapshot/index.ts';
import {
  asOfHourOf,
  BriefingDoorMissingError,
  gatherMaterials,
  scopeStaleAsOf,
  type BriefingDoors,
  type BriefingScope,
} from '../../../src/server/u11-briefing/briefing/materials.ts';
import {
  buildFactPack,
  type FactPackInput,
} from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import { AS_OF, briefingWorld } from '../../u33-briefing-thread/fixtures/briefing-world.ts';

const ORG: BriefingScope = { kind: 'org', key: 'org', label: 'organization' };
type OrgInput = Extract<FactPackInput, { org: unknown }>;

async function gather(world: ReturnType<typeof briefingWorld>, doors: BriefingDoors = world.doors) {
  const answer = await gatherMaterials(doors, world.store, { scope: ORG, asOf: AS_OF });
  if (answer === RETRY) throw new Error('unexpected RETRY');
  return answer as OrgInput;
}

describe('U44 org materials (BR442.1-BR442.3)', () => {
  it('counts every intent in the totals, equal to the sums of the space summaries', async () => {
    const world = briefingWorld();
    const input = await gather(world);
    const { totals, spaces } = input.org;
    const intents = world.store.get().intents;
    expect(input.scope).toEqual({ kind: 'org', label: 'organization' });
    expect(spaces).toHaveLength(200);
    expect(totals.inProgress + totals.complete).toBe(intents.length);
    expect(spaces.reduce((n, s) => n + s.inProgress, 0)).toBe(totals.inProgress);
    expect(spaces.reduce((n, s) => n + s.complete, 0)).toBe(totals.complete);
    expect(spaces.reduce((n, s) => n + (s.cost.cents ?? 0), 0)).toBe(totals.totalCents);
    // A space scope over the same doors gives the same in-progress count for its space.
    const one = spaces[5]!;
    const space = await gatherMaterials(world.doors, world.store, {
      scope: { kind: 'space', key: one.spaceKey, label: one.name },
      asOf: AS_OF,
    });
    expect(space !== RETRY && 'space' in space && space.space.inProgress).toBe(one.inProgress);
  });

  it('takes the counts and the order of the team status at the same hour (whole index)', async () => {
    const world = briefingWorld();
    const input = await gather(world);
    const statuses = await world.anomalies.spaceStatuses({ asOf: input.asOfHour });
    expect(world.anomalies.memoList.length).toBeGreaterThan(input.anomalies.length);
    expect(input.anomalies).toHaveLength(20);
    expect(input.org.spaces.map((s) => [s.spaceKey, s.inProgress, s.complete, s.blocked])).toEqual(
      statuses.data.items.map((s) => [
        s.spaceKey,
        s.counts.inProgress,
        s.counts.completed,
        s.counts.blocked,
      ]),
    );
    expect(input.org.spaces.some((s) => s.blocked > 0)).toBe(true);
    expect(input.org.spaces[0]!.project).toBe(input.org.spaces[0]!.spaceKey.split('/')[2]);
    const waits = input.org.spaces.filter((s) => s.inProgress === 0).map((s) => s.waitMaxHours);
    expect(waits.every((w) => w === null)).toBe(true);
  });

  it('judges once for the anomalies and the team status, and not again at the same hour', async () => {
    const world = briefingWorld();
    const before = world.anomalies.builds;
    await gather(world);
    expect(world.anomalies.builds).toBe(before + 1);
    await gather(world);
    expect(world.anomalies.builds).toBe(before + 1);
  });

  it('takes the earliest lastGoodAt of every stale source (BR442.8)', async () => {
    const world = briefingWorld();
    const snapshot = world.store.get();
    const row = (sourceId: string, lastGoodAt: string, stale: boolean) => ({
      sourceId,
      stale,
      lastGoodAt,
      cause: stale ? ('failed' as const) : ('fresh' as const),
    });
    world.store.set(
      Object.freeze({
        ...snapshot,
        freshness: [
          row('local:p3', '2026-11-03T20:15:00.000Z', true),
          row('local:p7', '2026-11-03T18:40:00.000Z', true),
          row('local:p8', '2026-11-04T00:00:00.000Z', false),
        ],
      }),
    );
    expect(scopeStaleAsOf(world.store.get(), ORG)).toBe('2026-11-03T18:40:00.000Z');
    const input = await gather(world);
    expect([input.staleAsOf, input.asOfHour]).toEqual([
      '2026-11-03T18:40:00.000Z',
      asOfHourOf('2026-11-03T18:40:00.000Z'),
    ]);
    world.store.set(Object.freeze({ ...snapshot, freshness: [] }));
    expect(scopeStaleAsOf(world.store.get(), ORG)).toBeUndefined();
  });

  // Code review R-02: no project summary means no project part - never a piece of the key.
  it('leaves the project part out when the snapshot has no project summary', async () => {
    const world = briefingWorld();
    const snapshot = world.store.get();
    world.store.set(Object.freeze({ ...snapshot, index: { ...snapshot.index, projectByKey: {} } }));
    const input = await gather(world);
    expect(input.org.spaces.every((s) => s.project === null)).toBe(true);
    const built = buildFactPack(input);
    const labels = built.pack.facts.filter((f) => f.subject.kind === 'space');
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.filter((f) => f.subject.label.includes('/'))).toEqual([]);
    expect(JSON.stringify(built.pack).includes('demo-scale')).toBe(false);
  });

  it('refuses an anomaly door without spaceStatuses and retries another snapshot answer', async () => {
    const world = briefingWorld();
    const { anomalies } = world;
    const missing: BriefingDoors = {
      ...world.doors,
      anomalies: { anomalies: (scope, o) => anomalies.anomalies(scope, o) },
    };
    await expect(gather(world, missing)).rejects.toBeInstanceOf(BriefingDoorMissingError);
    const other: BriefingDoors = {
      ...world.doors,
      anomalies: {
        anomalies: (scope, o) => anomalies.anomalies(scope, o),
        spaceStatuses: async (o) => {
          const answer = await anomalies.spaceStatuses(o);
          return { data: answer.data, snapshot: { snapshotId: 'another' } };
        },
      },
    };
    expect(await gatherMaterials(other, world.store, { scope: ORG, asOf: AS_OF })).toBe(RETRY);
  });
});
