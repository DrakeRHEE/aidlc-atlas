// U34 material gathering (BR344.1, BR346.1, BR349; AC2.3.1, AC2.4.1, AC2.4.2; NFR6.342): human
// decisions are counted by person (AI reviewers, agents and autonomous approvals left out, each
// unresolved clone one person), a space passes every person and the pack keeps eight, the scope
// index has the lane names without '미확인', the people door's snapshot joins the comparison,
// and a stale source of the scope's project gives staleAsOf and an earlier reference instant
// (the hash stays while the clock moves and changes when the source comes back). Made-up values.
import { describe, expect, it } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import { RETRY, type Snapshot } from '../../../src/server/snapshot/index.ts';
import {
  buildFactPack,
  type FactPackInput,
} from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import {
  gatherMaterials,
  scopeStaleAsOf,
  type BriefingDoors,
  type BriefingScope,
} from '../../../src/server/u11-briefing/briefing/materials.ts';
import type { BriefingPeopleAnswer } from '../../../src/server/u11-briefing/briefing/people-door.ts';
import { buildNameMatcher } from '../../../src/server/u11-briefing/briefing/privacy.ts';
import {
  briefingDoors,
  briefingSnapshot,
  event,
  OPEN,
  SPACE_KEY,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import {
  intentRecord,
  mutableStore,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';

const AS_OF = '2026-11-04T10:20:00.000Z';
const LAST_GOOD = '2026-11-04T07:40:12.345Z';

let seq = 0;
const ev = (overrides: Partial<DecisionEvent>): DecisionEvent =>
  event({
    eventId: `e-${(seq += 1)}`,
    occurredAt: '2026-10-21T00:00:00.000Z',
    intentKey: OPEN,
    letter: 'A',
    kind: 'approved',
    subkind: 'gate',
    ...overrides,
  });

const HUMANS: DecisionEvent[] = [
  ev({ personKey: 'p-kim', displayName: 'Kim Minji' }),
  ev({ personKey: 'p-kim', displayName: 'Kim Minji', letter: 'R' }),
  ev({ personKey: 'p-kim', displayName: 'Kim Minji', subkind: 'autonomous' }),
  ev({ personKey: 'p-lee', displayName: '이준서', letter: 'a' }),
  ev({ personKey: 'p-lee', displayName: '이준서', letter: null, kind: 'question' }),
  ev({ personKey: 'unresolved:c-1', displayName: '미확인' }),
  ev({ personKey: 'unresolved:c-2', displayName: '미확인' }),
  ev({ actorKind: 'ai-reviewer', personKey: 'ai:reviewer', displayName: 'reviewer', letter: 'RV' }),
  ev({ actorKind: 'agent', personKey: 'agent', displayName: 'agent' }),
];

/** The U33 test doors with a U4 door over the given events and the given people door. */
function doorsWith(
  store: { get(): Snapshot },
  events: readonly DecisionEvent[],
  people?: () => Promise<BriefingPeopleAnswer>,
): BriefingDoors {
  const { doors } = briefingDoors(store, people ? { people } : {});
  return {
    ...doors,
    decisions: {
      async view() {
        return {
          snapshotId: store.get().snapshotId,
          timeline: (key: string) => ({
            runs: [],
            events: events.filter((e) => e.intentKey === key),
          }),
        };
      },
    },
  };
}

const intent: BriefingScope = { kind: 'intent', key: OPEN, label: 'open' };
const space: BriefingScope = { kind: 'space', key: SPACE_KEY, label: 'default' };

async function gather(
  store: { get(): Snapshot },
  doors: BriefingDoors,
  scope: BriefingScope,
  asOf = AS_OF,
): Promise<FactPackInput> {
  const result = await gatherMaterials(doors, store, { scope, asOf });
  if (result === RETRY) throw new Error('retry');
  return result;
}

describe('U34 human decisions by person (BR344.1, AC2.3.1)', () => {
  it('counts the human decisions of each person; AI, agents and autonomous ones are no people', async () => {
    const store = mutableStore(briefingSnapshot());
    const input = await gather(store, doorsWith(store, HUMANS), intent);
    const counts = Object.fromEntries(
      (input.people?.decisions ?? []).map((d) => [d.personKey, d.humanDecisions]),
    );
    expect(counts).toEqual({ 'p-kim': 2, 'p-lee': 1, 'unresolved:c-1': 1, 'unresolved:c-2': 1 });
    const unresolved = input.people!.decisions.find((d) => d.personKey === 'unresolved:c-1');
    expect(unresolved?.displayName).toBe('미확인');
  });

  it('passes every person of a space and the pack keeps the eight with the most decisions', async () => {
    const store = mutableStore(briefingSnapshot());
    const many = Array.from({ length: 10 }, (_, i) =>
      Array.from({ length: i + 1 }, () => ev({ personKey: `p-${i}`, displayName: `사람이름${i}` })),
    ).flat();
    const input = await gather(store, doorsWith(store, many), space);
    expect(input.people?.decisions).toHaveLength(10);
    const { pack } = buildFactPack(input);
    const persons = pack.facts.filter((f) => f.subject.kind === 'person');
    expect(persons.map((f) => f.value)).toEqual([10, 9, 8, 7, 6, 5, 4, 3]);
  });
});

describe('U34 scope name index (BR346.1)', () => {
  it('takes the lane names of the scope people, never 미확인, AI or agent names', async () => {
    const store = mutableStore(briefingSnapshot());
    const input = await gather(store, doorsWith(store, HUMANS), intent);
    const lanes = input.people!.matchers[1]!;
    expect([...lanes.displayNames.keys()].sort()).toEqual(['p-kim', 'p-lee']);
    expect(lanes.size).toBe(2);
  });

  it('uses the given base index for the people answer (the service memo)', async () => {
    const store = mutableStore(briefingSnapshot());
    const seen: BriefingPeopleAnswer[] = [];
    const base = buildNameMatcher([{ text: '홍길동', personKey: 'p-hong', displayName: '홍길동' }]);
    const result = await gatherMaterials(doorsWith(store, HUMANS), store, {
      scope: intent,
      asOf: AS_OF,
      baseMatcher: (answer) => {
        seen.push(answer);
        return base;
      },
    });
    expect(seen).toHaveLength(1);
    expect(result !== RETRY && result.people?.matchers[0]).toBe(base);
  });
});

describe('U34 people door snapshot (NFR6.341)', () => {
  it('answers RETRY when the people door answers for another snapshot', async () => {
    const store = mutableStore(briefingSnapshot());
    const other = async (): Promise<BriefingPeopleAnswer> => ({
      snapshotId: 'snap-other',
      mappingVersion: 1,
      people: [],
      clones: [],
    });
    const doors = doorsWith(store, HUMANS, other);
    expect(await gatherMaterials(doors, store, { scope: intent, asOf: AS_OF })).toBe(RETRY);
  });
});

/** Two projects: alpha (stale source when `stale`) and beta (always fresh). */
function twoProjects(stale: boolean): Snapshot {
  const stage = 'requirements-analysis';
  const alpha = workspace({
    sourceId: 'local:alpha',
    remote: 'https://github.com/demo-u33/alpha',
    spaces: [
      spaceRecord('default', [
        intentRecord({ slug: 'open', dirName: '261002-open', currentStage: stage }),
      ]),
    ],
  });
  const beta = workspace({
    sourceId: 'local:beta',
    remote: 'https://github.com/demo-u34/beta',
    spaces: [
      spaceRecord('default', [
        intentRecord({ slug: 'b', dirName: '261003-b', currentStage: stage }),
      ]),
    ],
  });
  const base = snapshotOf([alpha, beta], { dataMode: 'real', snapshotId: 'snap-two' });
  return Object.freeze({
    ...base,
    readAt: AS_OF,
    freshness: [
      stale
        ? { sourceId: 'local:alpha', stale: true, lastGoodAt: LAST_GOOD, cause: 'failed' as const }
        : { sourceId: 'local:alpha', stale: false, lastGoodAt: AS_OF, cause: 'fresh' as const },
      { sourceId: 'local:beta', stale: false, lastGoodAt: AS_OF, cause: 'fresh' as const },
    ],
  });
}

const BETA_SPACE: BriefingScope = {
  kind: 'space',
  key: 'github.com/demo-u34/beta/default',
  label: 'default',
};

describe('U34 stale scope (BR349, AC2.4.1, AC2.4.2, NFR6.342)', () => {
  it('marks only the stale project scope and measures its time from lastGoodAt', async () => {
    const store = mutableStore(twoProjects(true));
    const doors = doorsWith(store, HUMANS);
    const alpha = await gather(store, doors, space);
    expect([alpha.staleAsOf, alpha.asOfHour]).toEqual([LAST_GOOD, '2026-11-04T07:00:00.000Z']);
    const beta = await gather(store, doors, BETA_SPACE);
    expect(beta.staleAsOf).toBeUndefined();
    expect(beta.asOfHour).toBe('2026-11-04T10:00:00.000Z');
    expect(scopeStaleAsOf(store.get(), intent)).toBe(LAST_GOOD);
    const unknown: BriefingScope = { kind: 'space', key: 'none/x', label: 'x' };
    expect(scopeStaleAsOf(store.get(), unknown)).toBeUndefined();
  });

  it('keeps the hash while the clock moves and changes it when the source comes back', async () => {
    const store = mutableStore(twoProjects(true));
    const doors = doorsWith(store, HUMANS);
    const now = buildFactPack(await gather(store, doors, space)).packHash;
    const later = buildFactPack(await gather(store, doors, space, '2026-11-04T15:05:00.000Z'));
    expect(later.packHash).toBe(now);
    expect(later.pack.stale).toBe(true);
    store.set(twoProjects(false));
    const back = buildFactPack(await gather(store, doors, space));
    expect(back.pack.stale).toBe(false);
    expect(back.packHash).not.toBe(now);
  });

  it('keeps the given instant when it is earlier than lastGoodAt (a sample instant)', async () => {
    const store = mutableStore(twoProjects(true));
    const input = await gather(store, doorsWith(store, HUMANS), space, '2026-11-04T06:10:00.000Z');
    expect(input.asOfHour).toBe('2026-11-04T06:00:00.000Z');
    expect(input.staleAsOf).toBe(LAST_GOOD);
  });
});
