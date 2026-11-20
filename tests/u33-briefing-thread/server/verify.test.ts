// U33 BriefingVerifier (AC3.1.1, AC3.2.1, AC3.3.1-AC3.3.3, AC3.6.3; BR332-BR334): the shape
// samples (valid, a missing field, an unknown verdict, 2 and 6 items, a 201-character sentence,
// 7 fact ids, an unknown field) are whole invalid-output; no evidence, an unknown id and a number
// that differs drop three sentences; a dropped summary is null; everything dropped is allDropped;
// two items left stay two. Build and Test loop-back 2: each refusal names its shape rule. Every
// value is made up.
import { describe, expect, it } from 'vitest';
import {
  checkShape,
  labelsOf,
  verifyBriefing,
  type ShapeRule,
} from '../../../src/server/u11-briefing/briefing/verify.ts';
import { packOf, sentence, validOutput } from '../fixtures/packs.ts';

const pack = packOf([
  [12, 'hours'],
  [3, 'count'],
  [476, 'cents'],
]);

// Build and Test loop-back 2: the refusal also names the one shape rule it broke.
const invalid = (output: unknown, shape: ShapeRule) =>
  expect(verifyBriefing(pack, output)).toEqual({
    ok: false,
    code: 'invalid-output',
    shape,
  });

describe('U33 output shape (BR332.1, BR332.2)', () => {
  it('accepts the C56 shape and keeps every sentence with its evidence', () => {
    const result = verifyBriefing(pack, validOutput());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.briefing.droppedCount).toBe(0);
    expect(result.briefing.allDropped).toBe(false);
    expect(result.briefing.items).toHaveLength(3);
    expect(result.briefing.items[2]!.evidence).toEqual([
      {
        factId: 'f-3',
        label: '261112-briefing-style-guide',
        value: 476,
        unit: 'cents',
        source: 'u4.aggregate.waitHours',
      },
    ]);
  });

  it('refuses a missing field, an unknown verdict and an unknown field', () => {
    const { nextDecisions: _gone, ...missing } = validOutput();
    invalid(missing, 'keys');
    invalid({ ...validOutput(), verdict: 'great' }, 'verdict');
    invalid({ ...validOutput(), extra: 'made-up field' }, 'keys');
    invalid({ ...validOutput(), summary: { ...sentence('a'), note: 'x' } }, 'keys');
    invalid(null, 'keys');
    invalid([validOutput()], 'keys');
  });

  it('refuses 2 and 6 items, too many notes and decisions', () => {
    const out = validOutput();
    invalid({ ...out, items: out.items.slice(0, 2) }, 'items-count');
    invalid({ ...out, items: [...out.items, ...out.items] }, 'items-count');
    invalid(
      { ...out, anomalyNotes: Array.from({ length: 6 }, () => sentence('n')) },
      'notes-count',
    );
    invalid(
      { ...out, nextDecisions: Array.from({ length: 4 }, () => sentence('n')) },
      'decisions-count',
    );
  });

  it('refuses an empty or 201-character text, 7 ids, a repeated id and a malformed id', () => {
    const out = validOutput();
    invalid({ ...out, summary: sentence('') }, 'text-length');
    invalid({ ...out, summary: sentence('가'.repeat(201)) }, 'text-length');
    expect(checkShape({ ...out, summary: sentence('가'.repeat(200)) }).ok).toBe(true);
    invalid(
      { ...out, summary: sentence('a', ['f-1', 'f-2', 'f-3', 'f-4', 'f-5', 'f-6', 'f-7']) },
      'fact-ids',
    );
    invalid({ ...out, summary: sentence('a', ['f-1', 'f-1']) }, 'fact-ids');
    invalid({ ...out, summary: sentence('a', ['x']) }, 'fact-ids');
    invalid({ ...out, summary: { text: 'a', factIds: 'f-1' } }, 'fact-ids');
    invalid({ ...out, summary: { text: 1, factIds: ['f-1'] } }, 'text-length');
  });
});

describe('U33 sentence checks (BR333.1, BR333.2, BR334)', () => {
  it('drops no evidence, an unknown id and a number that differs: three dropped', () => {
    const out = {
      ...validOutput(),
      items: [
        sentence('대기 12시간', ['f-1']),
        sentence('근거가 없음', []),
        sentence('없는 사실', ['f-9']),
        sentence('대기 13시간', ['f-1']),
        sentence('3건', ['f-2']),
      ],
    };
    const result = verifyBriefing(pack, out);
    if (!result.ok) throw new Error('shape');
    expect(result.briefing.droppedCount).toBe(3);
    expect(result.briefing.items.map((s) => s.text)).toEqual(['대기 12시간', '3건']);
  });

  it('makes the summary null when it is dropped and keeps the rest', () => {
    const result = verifyBriefing(pack, { ...validOutput(), summary: sentence('대기 99시간') });
    if (!result.ok) throw new Error('shape');
    expect(result.briefing.summary).toBeNull();
    expect(result.briefing.droppedCount).toBe(1);
    expect(result.briefing.allDropped).toBe(false);
  });

  it('keeps two items when one of three is dropped (fewer than three is not a shape error)', () => {
    const out = validOutput();
    const result = verifyBriefing(pack, {
      ...out,
      items: [out.items[0], out.items[1], sentence('7건', ['f-2'])],
    });
    if (!result.ok) throw new Error('shape');
    expect(result.briefing.items).toHaveLength(2);
  });

  it('marks allDropped when every sentence is dropped, the verdict still read', () => {
    const bad = sentence('대기 99시간', ['f-1']);
    const result = verifyBriefing(pack, {
      summary: bad,
      verdict: 'at-risk',
      items: [bad, bad, bad],
      anomalyNotes: [bad],
      nextDecisions: [],
    });
    if (!result.ok) throw new Error('shape');
    expect(result.briefing.allDropped).toBe(true);
    expect(result.briefing.droppedCount).toBe(5);
    expect(result.briefing.verdict).toBe('at-risk');
  });

  // Review R-01 and R-02 repro sentences through the whole verifier (f-2 holds 3).
  it('drops a fraction, a native or Sino-Korean numeral, a full-width or foreign digit that does not match', () => {
    const items = [
      sentence('3/12 단계', ['f-1', 'f-2']),
      sentence('7/10 완료', ['f-2']),
      sentence('열두 개의 결정', ['f-2']),
      sentence('삼백 건', ['f-2']),
      sentence('٣ 건', ['f-2']),
    ];
    const result = verifyBriefing(pack, { ...validOutput(), items });
    if (!result.ok) throw new Error('shape');
    expect(result.briefing.items.map((s) => s.text)).toEqual(['3/12 단계']);
    expect(result.briefing.droppedCount).toBe(4);
    const wide = verifyBriefing(pack, { ...validOutput(), summary: sentence('３건', ['f-2']) });
    expect(wide.ok && wide.briefing.summary?.text).toBe('３건');
  });

  it('masks the pack labels before reading numbers', () => {
    expect(labelsOf(pack)).toEqual(['261112-briefing-style-guide']);
    const result = verifyBriefing(pack, {
      ...validOutput(),
      summary: sentence('261112-briefing-style-guide 대기 12시간', ['f-1']),
    });
    if (!result.ok) throw new Error('shape');
    expect(result.briefing.summary?.text).toContain('12시간');
  });
});
