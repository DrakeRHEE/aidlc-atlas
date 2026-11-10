// U23 lead-sentence fragments (BR214.2-BR214.5): the five hold rules, the trace and cost
// caveats and the all-empty answer. Pure function, called directly; made-up numbers.
import { describe, expect, it } from 'vitest';
import { leadOf, type LeadInput } from '../../../src/server/u10-value-insights/lead.ts';
import { LEAD_FRAGMENT_KEYS } from '../../../src/shared/contracts/index.ts';

const input = (overrides: Partial<LeadInput> = {}): LeadInput => ({
  people: 1,
  completedIntents: 6,
  involvement: { humanHours: 155, totalHours: 561 },
  cost: { cents: 297_616, hasCostEver: true, incomplete: false },
  decisions: { count: 907, traceRate: { numerator: 907, denominator: 907 } },
  ...overrides,
});

const byKey = (facts: ReturnType<typeof leadOf>, key: string) =>
  facts.fragments.find((f) => f.key === key)!;

describe('U23 lead fragments (BR214.2)', () => {
  it('answers the five fragments in contract order', () => {
    expect(leadOf(input()).fragments.map((f) => f.key)).toEqual([...LEAD_FRAGMENT_KEYS]);
  });

  it('carries the raw values of a scope where every fragment holds', () => {
    const facts = leadOf(input());
    expect(byKey(facts, 'people')).toEqual({ key: 'people', available: true, raw: 1 });
    expect(byKey(facts, 'completed')).toEqual({ key: 'completed', available: true, raw: 6 });
    expect(byKey(facts, 'involvement').raw).toBeCloseTo(27.6292335, 6);
    expect(byKey(facts, 'cost')).toEqual({ key: 'cost', available: true, raw: 297_616 });
    expect(byKey(facts, 'decisions')).toEqual({
      key: 'decisions',
      available: true,
      raw: 907,
      note: 'full-trace',
    });
  });

  it('drops the people fragment when the count cannot be worked out or is 0 (review R-08)', () => {
    expect(byKey(leadOf(input({ people: null })), 'people')).toEqual({
      key: 'people',
      available: false,
    });
    // Like completed and decisions, 0 people is no fragment - never "0 people worked".
    expect(byKey(leadOf(input({ people: 0 })), 'people')).toEqual({
      key: 'people',
      available: false,
    });
  });

  it('drops completed and decisions at 0 (AC3.2.3)', () => {
    const facts = leadOf(input({ completedIntents: 0, decisions: { count: 0, traceRate: null } }));
    expect(byKey(facts, 'completed')).toEqual({ key: 'completed', available: false });
    expect(byKey(facts, 'decisions')).toEqual({ key: 'decisions', available: false });
  });

  it('drops the involvement fragment when the elapsed time is 0 (AC3.2.4)', () => {
    const facts = leadOf(input({ involvement: { humanHours: 0, totalHours: 0 } }));
    expect(byKey(facts, 'involvement')).toEqual({ key: 'involvement', available: false });
  });

  it('drops the cost fragment when no cost was ever recorded', () => {
    const facts = leadOf(input({ cost: { cents: 0, hasCostEver: false, incomplete: true } }));
    expect(byKey(facts, 'cost')).toEqual({ key: 'cost', available: false });
  });
});

describe('U23 lead caveats (BR214.3, BR214.4)', () => {
  it('claims full tracing only at exactly 100%', () => {
    const partial = leadOf(
      input({ decisions: { count: 907, traceRate: { numerator: 900, denominator: 907 } } }),
    );
    expect(byKey(partial, 'decisions').note).toBe('partial-trace');
    const unknown = leadOf(input({ decisions: { count: 907, traceRate: null } }));
    expect(byKey(unknown, 'decisions').note).toBe('partial-trace');
    const empty = leadOf(
      input({ decisions: { count: 907, traceRate: { numerator: 0, denominator: 0 } } }),
    );
    expect(byKey(empty, 'decisions').note).toBe('partial-trace');
  });

  it('marks a cost sum with missing information (AC3.2.2)', () => {
    const facts = leadOf(input({ cost: { cents: 297_616, hasCostEver: true, incomplete: true } }));
    expect(byKey(facts, 'cost')).toEqual({
      key: 'cost',
      available: true,
      raw: 297_616,
      note: 'cost-caveat',
    });
  });
});

describe('U23 lead with nothing to say (BR214.5, AC3.2.5)', () => {
  it('answers five unavailable fragments instead of an error', () => {
    const facts = leadOf({
      people: null,
      completedIntents: 0,
      involvement: { humanHours: 0, totalHours: 0 },
      cost: { cents: 0, hasCostEver: false, incomplete: false },
      decisions: { count: 0, traceRate: null },
    });
    expect(facts.fragments).toHaveLength(5);
    expect(facts.fragments.every((f) => f.available === false)).toBe(true);
    expect(facts.fragments.every((f) => !('raw' in f))).toBe(true);
  });
});
