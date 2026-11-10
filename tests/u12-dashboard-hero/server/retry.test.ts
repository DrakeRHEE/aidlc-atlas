// U12 one-snapshot read (BR88.7, NFR6.22; reliability-design.md section 1): a snapshot change
// between the awaits starts over; five mismatches end in HeroRetryError (409).
import { describe, expect, it } from 'vitest';
import { HeroRetryError } from '../../../src/server/u8-reports-analytics/value-metrics/index.ts';
import { heroSetup, NOW, restamp, run, WEEK_STARTS } from '../fixtures/hero-doors.ts';
import { alphaSnapshot, intentRecord } from '../../u8-reports-analytics/fixtures/u8-setup.ts';

describe('U12 hero one-snapshot read (BR88.7)', () => {
  it('starts over when the snapshot changes during the awaits', async () => {
    let swaps = 1;
    const setup = heroSetup({
      afterAwait: (door) => {
        if (door !== 'decisions' || swaps === 0) return;
        swaps -= 1;
        setup.store.set(restamp(setup.store.get(), 'hero-2'));
      },
    });
    const answer = await setup.metrics.hero();
    expect(answer.snapshot.snapshotId).toBe('hero-2');
    expect(setup.doors.calls.decisions).toBe(2);
  });

  it('gives HeroRetryError (409 READ_IN_PROGRESS) after five mismatches', async () => {
    let n = 0;
    const setup = heroSetup({
      afterAwait: (door) => {
        if (door === 'cost') setup.store.set(restamp(setup.store.get(), `hero-x${(n += 1)}`));
      },
    });
    const error = await setup.metrics.hero().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HeroRetryError);
    expect((error as HeroRetryError).statusCode).toBe(409);
    expect((error as HeroRetryError).code).toBe('READ_IN_PROGRESS');
    expect(setup.doors.calls.decisions).toBe(5);
    expect(setup.metrics.cacheSize).toBe(0);
  });

  it('starts over when U4 and U5 answered from different snapshots', async () => {
    let costMismatches = 1;
    const once = heroSetup({
      costIdOf: () => (costMismatches-- > 0 ? 'hero-other' : 'hero-1'),
    });
    expect((await once.metrics.hero()).snapshot.snapshotId).toBe('hero-1');
    // U25 (BR231.6): two U5 answers per attempt (current and comparison window), two attempts.
    expect(once.doors.calls.cost).toBe(4);
    const always = heroSetup({ decisionsIdOf: () => 'hero-other' });
    await expect(always.metrics.hero()).rejects.toBeInstanceOf(HeroRetryError);
    expect(always.doors.calls.decisions).toBe(5);
  });

  it('C28 scope() and weekWindow(): one consistent U4 read of the whole mode and the 8 weeks', async () => {
    const r = run({ stageRunId: 'r1', startedAt: '2026-10-27T00:00:00.000Z' });
    const snapshot = alphaSnapshot([intentRecord({ slug: 'one' })], { snapshotId: 'hero-1' });
    let swaps = 1;
    const setup = heroSetup({
      snapshot,
      runs: [r],
      afterAwait: () => {
        if (swaps-- > 0) setup.store.set(restamp(setup.store.get(), 'hero-2'));
      },
    });
    const scope = await setup.metrics.scope();
    expect(scope.runs).toEqual([r]);
    expect(scope.events).toEqual([]);
    expect(scope.intentKeys).toEqual(snapshot.intents.map((i) => i.intentKey));
    expect(setup.doors.calls.decisions).toBe(2);
    expect(setup.metrics.weekWindow(NOW).map((w) => w.weekStart)).toEqual([...WEEK_STARTS]);
    const never = heroSetup({ decisionsIdOf: () => 'hero-other' });
    await expect(never.metrics.scope()).rejects.toBeInstanceOf(HeroRetryError);
  });
});
