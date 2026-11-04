// The U4 event index (NFR1.44, NFR6.35, BR32.1, BR33.1-BR33.4) over the real U3 people state.
import { afterEach, describe, expect, it } from 'vitest';
import {
  pageItems,
  recentDecisions,
  searchPoints,
  sumAggregates,
  normalizeText,
} from '../../../src/server/u4-decisions-time/index.ts';
import { readFixture, sampleIntent } from '../fixtures/timeline-builder.ts';
import { indexSetup, sampleSnapshot, type U4Setup } from '../fixtures/u4-setup.ts';

const CLONE_A = 'c0ffee000001-0000feed00a1';
const CLONE_B = 'c0ffee000001-0000feed00b2';
const setups: U4Setup[] = [];
afterEach(() => {
  for (const s of setups.splice(0)) s.cleanup();
});

async function records() {
  const one = await sampleIntent({
    dirName: '260501-one',
    audit: { [CLONE_A]: readFixture('per-question-summary.md') },
  });
  const two = await sampleIntent({
    dirName: '260502-two',
    audit: { [CLONE_A]: readFixture('ac-2-12-1.md'), [CLONE_B]: readFixture('written-answer.md') },
  });
  return { one, two };
}

async function setup(snapshotId = 's1') {
  const { one, two } = await records();
  const s = await indexSetup(sampleSnapshot({ default: [one.record, two.record] }, { snapshotId }));
  setups.push(s);
  return { ...s, one, two };
}

const LEE = { personId: 'p-0000000000c1', displayName: 'Lee Jun', emails: ['lee@example.com'] };

describe('U4 event index', () => {
  it('serves the second request of the same key from the cache (NFR1.35, NFR1.44)', async () => {
    const { index, one } = await setup();
    const first = await index.view();
    const t1 = first.timeline(one.intentKey);
    const second = await index.view();
    expect(second).toBe(first);
    expect(second.timeline(one.intentKey)).toBe(t1);
    expect(first.builds).toBe(1);
    // The full index fills the same Map: the detail timeline object is reused (NFR1.44).
    const full = second.full();
    expect(first.builds).toBe(2);
    const point = full.points.find((p) => p.intentKey === one.intentKey)!;
    expect(t1!.events).toContain(point);
    expect(index.slots).toBe(1);
  });

  it('builds again after a new snapshot or a mapping table save (NFR6.35)', async () => {
    const { index, store, u3, one, two } = await setup();
    const first = await index.view();
    expect(first.timeline(one.intentKey)!.events.find((e) => e.letter === 'a')?.displayName).toBe(
      '미확인',
    );
    store.set(sampleSnapshot({ default: [one.record, two.record] }, { snapshotId: 's2' }));
    const swapped = await index.view();
    expect(swapped).not.toBe(first);
    expect(swapped.snapshotId).toBe('s2');
    await u3.runtime.mapping.save(
      'real',
      {
        people: [LEE],
        cloneLinks: [{ cloneId: CLONE_A, personId: LEE.personId }],
        botOverrides: [],
      },
      null,
    );
    const remapped = await index.view();
    expect(remapped).not.toBe(swapped);
    expect(
      remapped.timeline(one.intentKey)!.events.find((e) => e.letter === 'a')?.displayName,
    ).toBe('Lee Jun');
    expect(index.slots).toBe(3);
  });

  it('never puts new names under the old key when a mapping save lands right after peopleView (NFR6.35)', async () => {
    const { u3, store, double, one } = await setup();
    const real = u3.directory;
    let saveBetween = true;
    const { DecisionIndex } = await import('../../../src/server/u4-decisions-time/index.ts');
    const index = new DecisionIndex({
      store,
      logger: double.log.logger,
      directory: {
        peopleView: async () => {
          const view = await real.peopleView();
          if (saveBetween) {
            saveBetween = false;
            await u3.runtime.mapping.save(
              'real',
              {
                people: [LEE],
                cloneLinks: [{ cloneId: CLONE_A, personId: LEE.personId }],
                botOverrides: [],
              },
              null,
            );
          }
          return view;
        },
      },
    });
    const old = await index.view();
    const oldNames = old
      .timeline(one.intentKey)!
      .events.filter((e) => e.letter === 'a')
      .map((e) => e.displayName);
    expect(oldNames.every((n) => n === '미확인')).toBe(true);
    const fresh = await index.view();
    expect(fresh.mappingVersion).toBeGreaterThan(old.mappingVersion);
    expect(fresh.timeline(one.intentKey)!.events.find((e) => e.letter === 'a')?.displayName).toBe(
      'Lee Jun',
    );
    // The old slot still answers with its own names.
    expect(old.timeline(one.intentKey)!.events.find((e) => e.letter === 'a')?.displayName).toBe(
      '미확인',
    );
  });

  it('finds points matching every condition, newest first, 20 per page, with includes only (BR32.1, NFR2.26)', async () => {
    const { index, two } = await setup();
    const full = (await index.view()).full();
    const all = searchPoints(full, {});
    expect(all.length).toBeGreaterThan(5);
    for (let i = 1; i < all.length; i += 1)
      expect(all[i - 1]!.occurredAt >= all[i]!.occurredAt).toBe(true);
    expect(searchPoints(full, { q: normalizeText('SPLIT STORY') }).map((e) => e.kind)).toEqual([
      'changes-requested',
    ]);
    expect(searchPoints(full, { q: '(a+)+$' })).toEqual([]);
    expect(searchPoints(full, { kind: 'RV' }).every((e) => e.letter === 'RV')).toBe(true);
    expect(
      searchPoints(full, { stage: 'intent-capture', intentKeys: new Set([two.intentKey]) }).map(
        (e) => e.letter,
      ),
    ).toEqual(['A', 'a']);
    expect(
      searchPoints(full, { from: '2026-05-06', to: '2026-05-06' }).every((e) =>
        e.occurredAt.startsWith('2026-05-06'),
      ),
    ).toBe(true);
    const many = Array.from({ length: 45 }, (_, i) => i);
    expect(pageItems(many, 3, 20)).toEqual({
      items: many.slice(40),
      page: 3,
      pageSize: 20,
      total: 45,
    });
  });

  it('sums human decisions and AI reviews apart and counts every unresolved clone as a participant (BR33.2, BR33.3)', async () => {
    const { index, one, two } = await setup();
    const full = (await index.view()).full();
    const totals = sumAggregates(full.aggregates, [one.intentKey, two.intentKey]);
    // one: a a a (replies) + R + A = 5 decisions, 1 review; two: a + A (AC2.12.1) + a a + A = 5.
    expect(totals).toMatchObject({
      humanDecisions: 10,
      aiReviews: 1,
      participants: 2,
      unresolvedParticipants: 2,
    });
    expect(totals.elapsedHours).toBeGreaterThan(0);
    expect(sumAggregates(full.aggregates, ['no/such/intent'])).toMatchObject({
      humanDecisions: 0,
      participants: 0,
    });
  });

  it('lists the latest five human decisions (BR33.4)', async () => {
    const { index } = await setup();
    const full = (await index.view()).full();
    const recent = recentDecisions(full, 5);
    expect(recent).toHaveLength(5);
    expect(
      recent.every((e) => e.actorKind === 'human' && ['A', 'R', 'a'].includes(e.letter ?? '')),
    ).toBe(true);
    expect(recent[0]!.occurredAt >= recent[4]!.occurredAt).toBe(true);
    expect(recent.some((e) => e.letter === 'RV' || e.letter === 'D')).toBe(false);
  });
});
