// U34 verifier masks (BR348.1, AC2.3.4; U33 BR333.2): the N of a pseudonym in the pack is not a
// sentence number - in Korean, in English ('Person N' / 'person N'), and for a pseudonym found only
// inside a longer label - while a pseudonym number outside the pack stays a number and drops the
// sentence. Every value is made up.
import { describe, expect, it } from 'vitest';
import type { Fact, FactPack } from '../../../src/shared/contracts/index.ts';
import { labelsOf, verifyBriefing } from '../../../src/server/u11-briefing/briefing/verify.ts';

const fact = (id: number, kind: Fact['subject']['kind'], label: string, value: number): Fact => ({
  id: `f-${id}`,
  kind: 'decisions',
  subject: { kind, label },
  value,
  unit: 'count',
  source: kind === 'person' ? 'u4.events.humanDecisionsByPerson' : 'u4.events.humanDecisions',
  stale: false,
});

const pack: FactPack = {
  schemaVersion: 2,
  scope: { kind: 'intent', label: '261101-sample' },
  asOf: '2026-11-04T09:00:00.000Z',
  stale: false,
  facts: [
    fact(1, 'person', '사람 3', 5),
    fact(2, 'person', '사람 2', 4),
    fact(3, 'intent', '리뷰 사람 1 확인', 2),
  ],
};

const one = (text: string, factIds: string[]) => ({ text, factIds });

/** The kept texts of an output whose items are the given sentences. */
function kept(items: { text: string; factIds: string[] }[]) {
  const result = verifyBriefing(pack, {
    summary: one('요약 문장', ['f-1']),
    verdict: 'watch',
    items,
    anomalyNotes: [],
    nextDecisions: [],
  });
  if (!result.ok) throw new Error('shape');
  return { texts: result.briefing.items.map((s) => s.text), dropped: result.briefing.droppedCount };
}

describe('U34 pseudonym masks in the verifier (BR348.1)', () => {
  it('keeps "사람 3이 결정 5건": the 3 is the pseudonym, the 5 its fact', () => {
    const r = kept([
      one('사람 3이 결정 5건', ['f-1']),
      one('사람 1이 확인 2건', ['f-3']),
      one('사람 2가 4건', ['f-2']),
    ]);
    expect(r.texts).toEqual(['사람 3이 결정 5건', '사람 1이 확인 2건', '사람 2가 4건']);
    expect(r.dropped).toBe(0);
  });

  it('keeps the English forms Person N and person N', () => {
    const r = kept([
      one('Person 2 made 4 decisions', ['f-2']),
      one('person 3 made 5 decisions', ['f-1']),
      one('Person 1 checked 2', ['f-3']),
    ]);
    expect(r.texts).toHaveLength(3);
  });

  it('drops a sentence with a pseudonym number outside the pack (사람 9)', () => {
    const r = kept([
      one('사람 9가 결정 5건', ['f-1']),
      one('사람 3이 결정 5건', ['f-1']),
      one('Person 9 made 4', ['f-2']),
      one('사람 2가 4건', ['f-2']),
    ]);
    expect(r.texts).toEqual(['사람 3이 결정 5건', '사람 2가 4건']);
    expect(r.dropped).toBe(2);
  });

  it('adds the three forms of every pseudonym of the pack to the masked labels', () => {
    const labels = labelsOf(pack);
    for (const n of [1, 2, 3]) {
      for (const form of [`사람 ${n}`, `Person ${n}`, `person ${n}`]) {
        expect(labels).toContain(form);
      }
    }
    expect(labels).not.toContain('사람 9');
  });
});
