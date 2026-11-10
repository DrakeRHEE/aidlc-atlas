// U23 governance assurance (BR215.1-BR215.6): the denominator and numerator conditions of the
// four items, the exclusions the rules name (autonomous approvals, guessed people, unreadable
// dispositions, raw-text-only approvals) and the empty-denominator branch. Pure functions,
// called directly; every value here is made up (NFR4.231).
import { describe, expect, it } from 'vitest';
import {
  assuranceItem,
  assuranceOf,
  countApprovals,
  type AssuranceEvent,
} from '../../../src/server/u10-value-insights/assurance.ts';
import { ASSURANCE_KEYS, ASSURANCE_ORG_PERIODS } from '../../../src/shared/contracts/index.ts';

const approval = (overrides: Partial<AssuranceEvent> = {}): AssuranceEvent => ({
  kind: 'approved',
  subkind: 'gate',
  letter: 'A',
  actorKind: 'human',
  personId: 'p-000000000001',
  personBasis: 'mapping',
  findingDispositions: [],
  dispositionsRaw: null,
  ...overrides,
});

const byKey = (facts: ReturnType<typeof assuranceOf>, key: string) =>
  facts.items.find((i) => i.key === key)!;

describe('U23 named approver ratio (BR215.2)', () => {
  it('counts only a person-made gate approval in the denominator', () => {
    const counts = countApprovals([
      approval(),
      approval({ subkind: 'autonomous', actorKind: 'agent', personId: null, personBasis: null }),
      approval({ subkind: 'plan-approval' }),
      approval({ kind: 'changes-requested', letter: 'R' }),
      approval({ actorKind: 'ai-reviewer', personId: null, personBasis: null }),
    ]);
    expect(counts.namedApprover).toEqual({ numerator: 1, denominator: 1 });
  });

  it('counts only a mapping-linked person in the numerator', () => {
    const counts = countApprovals([
      approval(),
      approval({ personId: 'p-g00000000002', personBasis: 'git' }),
      approval({ personId: null, personBasis: 'unresolved' }),
      approval({ personId: '', personBasis: 'mapping' }),
    ]);
    expect(counts.namedApprover).toEqual({ numerator: 1, denominator: 4 });
  });

  it('answers unavailable when no person ever approved a gate (BR215.5)', () => {
    const facts = assuranceOf({
      decisionTrace: null,
      events: [approval({ subkind: 'autonomous', actorKind: 'agent' })],
      chainLink: null,
    });
    expect(byKey(facts, 'named-approver')).toEqual({ key: 'named-approver', available: false });
  });
});

describe('U23 finding disposition rate (BR215.3)', () => {
  it('counts the items of every gate approval, autonomous ones included', () => {
    const counts = countApprovals([
      approval({ findingDispositions: [{ status: 'Accepted risk' }, { status: 'Fix requested' }] }),
      approval({
        subkind: 'autonomous',
        actorKind: 'agent',
        findingDispositions: [{ status: 'approved-autonomously' }],
      }),
    ]);
    expect(counts.findingDisposition).toEqual({ numerator: 3, denominator: 3 });
  });

  it('counts the four recorded kinds in the numerator and leaves an unreadable status out', () => {
    const counts = countApprovals([
      approval({
        findingDispositions: [
          { status: 'accepted-risk' },
          { status: 'fix-requested' },
          { status: 'changed after review' },
          { status: 'approved autonomously' },
          { status: '나중에 보기로 함' },
          { status: '' },
        ],
      }),
    ]);
    expect(counts.findingDisposition).toEqual({ numerator: 4, denominator: 6 });
  });

  it('leaves a raw-text-only approval out of the denominator entirely', () => {
    const counts = countApprovals([
      approval({ findingDispositions: [], dispositionsRaw: '| finding | status |' }),
      approval({ findingDispositions: [{ status: 'Fix requested' }] }),
    ]);
    expect(counts.findingDisposition).toEqual({ numerator: 1, denominator: 1 });
  });

  it('does not count the dispositions of an event that is not a gate approval', () => {
    const counts = countApprovals([
      approval({
        kind: 'review',
        letter: 'RV',
        findingDispositions: [{ status: 'accepted-risk' }],
      }),
    ]);
    expect(counts.findingDisposition).toEqual({ numerator: 0, denominator: 0 });
  });
});

describe('U23 assurance items (BR215.1, BR215.4-BR215.6)', () => {
  it('turns a fraction into a percentage value, not a 0-1 rate (BR215.6)', () => {
    expect(assuranceItem('decision-trace', { numerator: 900, denominator: 907 })).toEqual({
      key: 'decision-trace',
      available: true,
      pct: (900 / 907) * 100,
      numerator: 900,
      denominator: 907,
    });
    expect(assuranceItem('chain-link', { numerator: 48, denominator: 50 }).pct).toBe(96);
  });

  it('leaves an item with an empty denominator unavailable and bare (AC4.1.3)', () => {
    expect(assuranceItem('chain-link', { numerator: 0, denominator: 0 })).toEqual({
      key: 'chain-link',
      available: false,
    });
    expect(assuranceItem('chain-link', null)).toEqual({ key: 'chain-link', available: false });
  });

  it('answers the four items in contract order, reusing the existing rates (BR215.1, BR215.4)', () => {
    const facts = assuranceOf({
      decisionTrace: { numerator: 907, denominator: 907 },
      events: [approval({ findingDispositions: [{ status: 'Fix requested' }] })],
      chainLink: { numerator: 15, denominator: 16 },
    });
    expect(facts.items.map((i) => i.key)).toEqual([...ASSURANCE_KEYS]);
    expect(byKey(facts, 'decision-trace').pct).toBe(100);
    expect(byKey(facts, 'named-approver').pct).toBe(100);
    expect(byKey(facts, 'finding-disposition').pct).toBe(100);
    expect(byKey(facts, 'chain-link').pct).toBe(93.75);
  });

  it('keeps the other items when one of the four has no denominator (BR215.5)', () => {
    const facts = assuranceOf({
      decisionTrace: { numerator: 5, denominator: 10 },
      events: [approval()],
      chainLink: null,
    });
    expect(byKey(facts, 'decision-trace').available).toBe(true);
    expect(byKey(facts, 'named-approver').available).toBe(true);
    expect(byKey(facts, 'finding-disposition').available).toBe(false);
    expect(byKey(facts, 'chain-link').available).toBe(false);
    expect(facts.items).toHaveLength(4);
  });

  it('answers four unavailable items for a scope with no events at all (NFR6.231)', () => {
    const facts = assuranceOf({ decisionTrace: null, events: [], chainLink: null });
    expect(facts.items.every((i) => i.available === false)).toBe(true);
    expect(facts.items.every((i) => !('pct' in i))).toBe(true);
  });

  it('states each organization-scope item period for the card label (review R-04)', () => {
    expect(Object.keys(ASSURANCE_ORG_PERIODS)).toEqual([...ASSURANCE_KEYS]);
    expect(ASSURANCE_ORG_PERIODS['decision-trace']).toBe('recent-8-weeks');
    expect(ASSURANCE_ORG_PERIODS['named-approver']).toBe('cumulative');
    expect(ASSURANCE_ORG_PERIODS['finding-disposition']).toBe('cumulative');
    expect(ASSURANCE_ORG_PERIODS['chain-link']).toBe('cumulative');
  });
});
