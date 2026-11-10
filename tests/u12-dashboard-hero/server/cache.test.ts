// U12 hero cache (BR88.6, NFR1.22, NFR1.26, NFR1.29; reliability-design.md section 2): one entry
// keyed (snapshotId, mapping version, this week's Monday); the last week is computed again on
// every request; a failed or outdated computation never replaces the entry.
import { describe, expect, it } from 'vitest';
import { event, heroSetup, HOUR, NOW, question, restamp, run } from '../fixtures/hero-doors.ts';
import { gate, metricOf } from '../fixtures/hero-inputs.ts';

const iso = (ms: number): string => new Date(ms).toISOString();

/** An open run from week 6 with a question there answered in week 7, and a decision after NOW. */
function world() {
  const runs = [
    run({ stageRunId: 'r1', startedAt: '2026-11-01T03:00:00.000Z' }),
    run({
      stageRunId: 'r2',
      startedAt: '2026-10-28T00:00:00.000Z',
      completedAt: '2026-10-28T05:00:00.000Z',
      outcome: 'approved',
    }),
  ];
  const events = [
    question('q1', '2026-11-01T10:00:00.000Z', 'r1'),
    event({ eventId: 'a1', occurredAt: '2026-11-02T00:00:00.000Z', stageRunId: 'r1' }),
    gate('g0', '2026-10-28T05:00:00.000Z', { stageRunId: 'r2' }),
    // Written with a time one hour after NOW: it enters the last week once now passes it.
    gate('late', iso(NOW + HOUR), { stageRunId: 'r1' }),
  ];
  return { runs, events };
}

describe('U12 hero cache (BR88.6)', () => {
  it('does not compute the seven finished weeks again for the same key', async () => {
    const { metrics, doors } = heroSetup(world());
    const first = await metrics.hero();
    const second = await metrics.hero();
    expect([first.cached, second.cached]).toEqual([false, true]);
    expect(second.data).toEqual(first.data);
    expect(metrics.builds).toBe(1);
    // The cached request asks U5 for the current week only. U25 (BR231.6): each request also
    // asks for the comparison window (56 days back) right after - all eight weeks first, then
    // only its last week - so the calls are current 8, comparison 8, current 1, comparison 1.
    expect(doors.calls.weekly.map((w) => w.length)).toEqual([8, 8, 1, 1]);
  });

  it('brings the open run and a later-written decision into the last week as now passes', async () => {
    const later = NOW + 2 * HOUR;
    let now = NOW;
    const cached = heroSetup({ ...world(), now: () => now });
    await cached.metrics.hero();
    now = later;
    const answer = await cached.metrics.hero();
    expect(answer.cached).toBe(true);
    const fresh = await heroSetup({ ...world(), now: () => later }).metrics.hero();
    expect(answer.data).toEqual(fresh.data);
    expect(metricOf(answer.data, 'trace-rate').points[7]).toBe(1);
    expect(metricOf(answer.data, 'trace-rate').denominator).toBe(3);
    // The open run grew by two hours in the last week.
    const share = metricOf(answer.data, 'human-share');
    expect(share.denominator).toBe(72 + 2 + 5);
  });

  it('computes again after a mapping table change', async () => {
    let version = 1;
    const { metrics } = heroSetup({ ...world(), mappingVersion: () => version });
    await metrics.hero();
    version = 2;
    expect((await metrics.hero()).cached).toBe(false);
    expect(metrics.builds).toBe(2);
    expect((await metrics.hero()).cached).toBe(true);
  });

  it('computes again when a new week starts', async () => {
    let now = NOW;
    const { metrics } = heroSetup({ ...world(), now: () => now });
    await metrics.hero();
    // Monday 2026-11-09 00:00 in Seoul: the last week is still 2026-11-02 (now complete).
    now = Date.parse('2026-11-08T15:00:00Z');
    const edge = await metrics.hero();
    expect([edge.cached, edge.data.weeks[7]!.weekStart, edge.data.weeks[7]!.partial]).toEqual([
      true,
      '2026-11-02',
      false,
    ]);
    now = NOW + 7 * 24 * HOUR;
    const next = await metrics.hero();
    expect([next.cached, next.data.weeks[7]!.weekStart]).toEqual([false, '2026-11-09']);
    expect(metrics.builds).toBe(2);
  });

  it('keeps the earlier entry when a computation throws', async () => {
    let version = 1;
    let broken = false;
    const { events, runs } = world();
    const { metrics } = heroSetup({
      runs,
      mappingVersion: () => version,
      scopeEvents: () => {
        if (broken) throw new Error('broken input');
        return events;
      },
    });
    await metrics.hero();
    version = 2;
    broken = true;
    await expect(metrics.hero()).rejects.toThrow('broken input');
    expect(metrics.cacheSize).toBe(1);
    version = 1;
    broken = false;
    expect((await metrics.hero()).cached).toBe(true);
  });

  it('never stores a result computed for a snapshot that is no longer current', async () => {
    let swap = true;
    const setup = heroSetup({
      ...world(),
      onScopeRuns: () => {
        if (!swap) return;
        swap = false;
        setup.store.set(restamp(setup.store.get(), 'hero-2'));
      },
    });
    const answer = await setup.metrics.hero();
    expect(answer.snapshot.snapshotId).toBe('hero-1');
    expect(setup.metrics.cacheSize).toBe(0);
    expect((await setup.metrics.hero()).cached).toBe(false);
    expect(setup.metrics.cacheSize).toBe(1);
  });

  it('gives two requests at the same time the same value and keeps one entry', async () => {
    const { metrics } = heroSetup(world());
    const [a, b] = await Promise.all([metrics.hero(), metrics.hero()]);
    expect(a.data).toEqual(b.data);
    expect(metrics.cacheSize).toBe(1);
    expect((await metrics.hero()).data).toEqual(a.data);
  });
});
