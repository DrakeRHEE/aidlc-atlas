// U12 pure hero calculations (BR88.2-BR88.4; AC2.1.2-AC2.1.4, AC2.1.9). Server time zone
// Asia/Seoul; week 6 = 2026-10-26 (from 2026-10-25T15:00Z), week 7 = 2026-11-02 (from
// 2026-11-01T15:00Z) at NOW = 2026-11-04T03:00Z.
import { describe, expect, it } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import { event, HOUR, NOW, question, rejection, run } from '../fixtures/hero-doors.ts';
import { autonomous, BY_GIT, gate, heroOf, metricOf, UNRESOLVED } from '../fixtures/hero-inputs.ts';

const at = (iso: string): string => `2026-10-${iso}:00.000Z`;

/** AC2.1.3: eight human decisions (6 linked), five human gate approvals, three automatic. */
function ac213(change: (events: DecisionEvent[]) => void = () => {}): DecisionEvent[] {
  const events: DecisionEvent[] = [
    gate('g1', at('28T01:00')),
    gate('g2', at('28T02:00')),
    gate('g3', at('28T03:00')),
    gate('g4', at('28T04:00'), UNRESOLVED),
    gate('g5', at('28T05:00')),
    event({ eventId: 'a1', occurredAt: at('28T06:00') }),
    event({ eventId: 'a2', occurredAt: at('28T07:00'), ...UNRESOLVED }),
    rejection('r1', at('28T08:00')),
    autonomous('x1', at('28T09:00')),
    autonomous('x2', at('28T10:00')),
    autonomous('x3', at('28T11:00')),
  ];
  change(events);
  return events;
}

describe('U12 hero calculations (BR88.2-BR88.4)', () => {
  it('AC2.1.2: 2.5 h waited of 10 h elapsed is 25% (an overlap of the two waits counts once)', () => {
    const r = run({
      stageRunId: 'r1',
      startedAt: at('27T00:00'),
      completedAt: at('27T10:00'),
      outcome: 'approved',
      waitIntervals: [{ start: at('27T08:00'), end: at('27T10:00'), closedBy: 'g' }],
    });
    // Question 07:30 -> answer 08:30: 1 h, 30 min of it inside the approval wait.
    const events = [
      question('q1', at('27T07:30')),
      event({ eventId: 'a', occurredAt: at('27T08:30') }),
    ];
    const m = metricOf(heroOf([r], events), 'human-share');
    expect(m.value).toBe(0.25);
    expect(m.numerator).toBe(2.5);
    expect(m.denominator).toBe(10);
    expect(m.points).toEqual([null, null, null, null, null, null, 0.25, null]);
    expect(m.emptyReason).toBeNull();
  });

  it('AC2.1.3: 6 of 8 human decisions traced (75%), 3 automatic of 8 approvals (37.5%)', () => {
    const data = heroOf([], ac213());
    const trace = metricOf(data, 'trace-rate');
    expect([trace.value, trace.numerator, trace.denominator]).toEqual([0.75, 6, 8]);
    expect(trace.points[6]).toBe(0.75);
    const auto = metricOf(data, 'automation-rate');
    expect([auto.value, auto.numerator, auto.denominator]).toEqual([0.375, 3, 8]);
  });

  it('leaves plan approvals and summary confirmations out of the automation rate (R-01)', () => {
    const events = ac213((list) =>
      list.push(
        gate('p1', at('28T12:00'), { subkind: 'plan-approval' }),
        gate('p2', at('28T13:00'), { subkind: 'plan-approval' }),
        gate('s1', at('28T14:00'), { subkind: 'summary-confirmation' }),
      ),
    );
    const auto = metricOf(heroOf([], events), 'automation-rate');
    expect([auto.value, auto.numerator, auto.denominator]).toEqual([0.375, 3, 8]);
  });

  it('counts a commit-author link as traced (75%) and an unresolved one as not (62.5%) (Q1 A)', () => {
    const git = ac213((list) => {
      list[0] = { ...list[0]!, ...BY_GIT };
    });
    expect(metricOf(heroOf([], git), 'trace-rate').value).toBe(0.75);
    const lost = ac213((list) => {
      list[0] = { ...list[0]!, ...UNRESOLVED };
    });
    expect(metricOf(heroOf([], lost), 'trace-rate').value).toBe(0.625);
  });

  it('AC2.1.4, AC2.1.9: a week without a denominator is null; eight empty weeks give the reasons', () => {
    const data = heroOf([], [gate('g1', at('28T01:00'))]);
    expect(metricOf(data, 'automation-rate').points).toEqual([
      null,
      null,
      null,
      null,
      null,
      null,
      0,
      null,
    ]);
    const empty = heroOf([], []);
    expect(empty.metrics.map((m) => [m.kind, m.value, m.emptyReason])).toEqual([
      ['human-share', null, 'no-runs'],
      ['cost', null, 'no-cost-ever'],
      ['trace-rate', null, 'no-human-decisions'],
      ['automation-rate', null, 'no-approvals'],
    ]);
    expect(empty.metrics.every((m) => m.points.length === 8)).toBe(true);
  });

  it('leaves out runs sent back for changes and skipped runs (numerator and denominator)', () => {
    const base = { startedAt: at('27T00:00'), completedAt: at('27T10:00') };
    const waits = [{ start: at('27T01:00'), end: at('27T02:00'), closedBy: null }];
    const runs = [
      run({ stageRunId: 'ok', ...base, outcome: 'approved' }),
      run({ stageRunId: 'again', ...base, outcome: 'revising', waitIntervals: waits }),
      run({ stageRunId: 'skip', ...base, outcome: 'skipped', waitIntervals: waits }),
    ];
    const m = metricOf(heroOf(runs, []), 'human-share');
    expect([m.numerator, m.denominator, m.value]).toEqual([0, 10, 0]);
  });

  it('runs an open run up to now and cuts it at the week boundary', () => {
    // An open run with an open approval wait from 09:00Z.
    const open = run({
      stageRunId: 'open',
      startedAt: '2026-11-01T03:00:00.000Z',
      waitIntervals: [{ start: '2026-11-01T09:00:00.000Z', end: null, closedBy: null }],
    });
    const m = metricOf(heroOf([open], []), 'human-share');
    // 12 h before the Seoul Monday (2026-11-01T15:00Z), 60 h after it up to NOW; the wait
    // is 6 h of the first and all 60 h of the second.
    expect(m.denominator).toBe(72);
    expect(m.points.slice(6)).toEqual([0.5, 1]);
    const later = metricOf(heroOf([open], [], { now: NOW + 2 * HOUR }), 'human-share');
    expect(later.denominator).toBe(74);
  });

  it('never adds a negative or unreadable time (NFR6.21)', () => {
    const runs = [
      run({
        stageRunId: 'back',
        startedAt: at('27T10:00'),
        completedAt: at('27T08:00'),
        outcome: 'approved',
      }),
      run({
        stageRunId: 'bad',
        startedAt: 'not-a-time',
        completedAt: at('27T08:00'),
        outcome: 'approved',
      }),
    ];
    const events = [gate('g', 'not-a-time'), gate('h', at('28T01:00'))];
    const data = heroOf(runs, events);
    const share = metricOf(data, 'human-share');
    expect([share.denominator, share.value, share.emptyReason]).toEqual([0, null, 'no-runs']);
    expect(metricOf(data, 'trace-rate').denominator).toBe(1);
    expect(JSON.stringify(data)).not.toContain('NaN');
  });
});
