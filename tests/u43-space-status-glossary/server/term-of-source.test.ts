// U43 fact source -> term id (rules.md BR438.1, BR438.2; reliability-design.md RD-5): each source
// of the rules table gives its term, every other fact source gives none, the table's ids are all
// in the glossary (a slip fails here, AC11.2.2), and an id a substituted glossary lacks is left
// out without an error.
import { describe, expect, it } from 'vitest';
import { FACT_SOURCES } from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import { GLOSSARY } from '../../../src/shared/glossary/glossary.ts';
import { TERM_OF_SOURCE, termOf } from '../../../src/shared/glossary/term-of-source.ts';

describe('U43 termOf (BR438.1, BR438.2)', () => {
  it('gives the BR438.1 term of each listed source', () => {
    expect(termOf('u5.ledger.intentCents')).toBe('cost');
    expect(termOf('u5.ledger.spaceTotalCents')).toBe('cost');
    expect(termOf('u10.value.leverage')).toBe('leverage');
    expect(termOf('u10.value.humanHours')).toBe('leverage');
    expect(termOf('u10.value.totalHours')).toBe('leverage');
    expect(termOf('u10.value.assurancePct')).toBe('assurance');
  });

  it('gives no term to any other fact source (waitHours is a time, not the human-turn share)', () => {
    const other = FACT_SOURCES.filter((s) => !TERM_OF_SOURCE.has(s));
    expect(other).toContain('u4.aggregate.waitHours');
    for (const source of other) expect(termOf(source), source).toBeUndefined();
    expect(termOf('not-a-source')).toBeUndefined();
    expect(FACT_SOURCES.filter((s) => TERM_OF_SOURCE.has(s))).toHaveLength(TERM_OF_SOURCE.size);
  });

  it('maps only to ids the glossary holds (AC11.2.2)', () => {
    const ids = new Set(GLOSSARY.terms.map((t) => t.termId));
    for (const [source, termId] of TERM_OF_SOURCE) expect(ids.has(termId), source).toBe(true);
  });

  it('leaves out an id a substituted glossary lacks, without throwing (BR438.2)', () => {
    const withoutCost = new Set(['leverage', 'assurance']);
    expect(() => termOf('u5.ledger.intentCents', withoutCost)).not.toThrow();
    expect(termOf('u5.ledger.intentCents', withoutCost)).toBeUndefined();
    expect(termOf('u10.value.leverage', withoutCost)).toBe('leverage');
    expect(termOf('u10.value.assurancePct', new Set())).toBeUndefined();
  });
});
