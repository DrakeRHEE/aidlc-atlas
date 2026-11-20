// U43 fact pack term ids (rules.md BR438.1, BR438.2; performance-design.md PD-5; security-design.md
// SD-2; NFR10.431): the facts of the glossary sources carry their termId in both scopes and no
// other fact has the field, the pack is version 3 and its hash takes the term ids, the U34 JSON
// scan accepts the termId place with a glossary id only, and the worst intent pack with every
// cost and value fact termed stays within the 40,000-token input limit. The model instructions
// are unchanged by U43 (PROMPT_VERSION u34-1 then; u33-2 since Build and Test loop-back 2).
// Made-up values.
import { describe, expect, it } from 'vitest';
import type { Fact, FactPack } from '../../../src/shared/contracts/index.ts';
import {
  buildFactPack,
  FACT_PACK_SCHEMA_VERSION,
  packHashOf,
  type FactPackInput,
} from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import { REAL_MODEL_LIMITS } from '../../../src/server/u11-briefing/briefing/port.ts';
import {
  BRIEFING_INSTRUCTIONS,
  OUTPUT_SCHEMA,
  PROMPT_VERSION,
} from '../../../src/server/u11-briefing/briefing/prompt.ts';
import { bodyOf, estimateTokens } from '../../../src/server/u11-briefing/briefing/wire-request.ts';
import { stringViolations } from '../../u34-briefing-privacy/fixtures/pack-scan.ts';
import {
  anomalyInput,
  intentPackInput,
  row,
  spacePackInput,
} from '../../u33-briefing-thread/fixtures/packs.ts';

const TERMED: Readonly<Record<string, string>> = {
  'u5.ledger.intentCents': 'cost',
  'u5.ledger.spaceTotalCents': 'cost',
  'u10.value.leverage': 'leverage',
  'u10.value.humanHours': 'leverage',
  'u10.value.totalHours': 'leverage',
  'u10.value.assurancePct': 'assurance',
};

/** Each fact either has the termId of its source or no termId field at all. */
function checkTerms(facts: readonly Fact[]): number {
  let termed = 0;
  for (const f of facts) {
    const expected = TERMED[f.source];
    if (expected === undefined) expect(Object.hasOwn(f, 'termId'), f.source).toBe(false);
    else {
      expect(f.termId, f.source).toBe(expected);
      termed += 1;
    }
  }
  return termed;
}

const completed = intentPackInput({
  intent: {
    statusGroup: 'complete',
    value: { leverage: 4.1, humanHours: 1.4, totalHours: 5.7, assurancePcts: [75, 90] },
  },
});

describe('U43 term ids of the facts (BR438.1)', () => {
  it('puts the term on the cost, leverage and assurance facts of an intent pack only', () => {
    const { pack } = buildFactPack(completed);
    expect(checkTerms(pack.facts)).toBe(6);
    const sources = pack.facts.filter((f) => f.termId !== undefined).map((f) => f.source);
    expect(new Set(sources)).toEqual(
      new Set([
        'u5.ledger.intentCents',
        'u10.value.leverage',
        'u10.value.humanHours',
        'u10.value.totalHours',
        'u10.value.assurancePct',
      ]),
    );
  });

  it('puts the cost term on the space total and the intent rows of a space pack', () => {
    const { pack } = buildFactPack(spacePackInput());
    const termed = checkTerms(pack.facts);
    // The space total and the two priced rows (row 1-3: none is n % 5 === 0).
    expect(termed).toBe(4);
    expect(pack.facts.find((f) => f.source === 'u4.aggregate.waitHours')?.termId).toBeUndefined();
  });

  it('is version 3, and the hash takes the term ids', () => {
    const built = buildFactPack(completed);
    expect(FACT_PACK_SCHEMA_VERSION).toBe(3);
    expect(built.pack.schemaVersion).toBe(3);
    const withoutTerms: FactPack = {
      ...built.pack,
      facts: built.pack.facts.map(({ termId: _termId, ...f }) => f),
    };
    expect(packHashOf(withoutTerms)).not.toBe(packHashOf(built.pack));
    expect(built.packHash).toBe(packHashOf(built.pack));
    // Build and Test loop-back 2 moved it from u34-1 (the output limit lines, not the terms).
    expect(PROMPT_VERSION).toBe('u33-2');
  });
});

describe('U43 the termId place of the pack JSON (SD-2)', () => {
  it('accepts a glossary id there and refuses any other value', () => {
    const { pack } = buildFactPack(completed);
    expect(stringViolations(pack)).toEqual([]);
    const index = pack.facts.findIndex((f) => f.termId !== undefined);
    const bent: FactPack = {
      ...pack,
      facts: pack.facts.map((f, i) => (i === index ? { ...f, termId: 'free text' } : f)),
    };
    expect(stringViolations(bent)).toEqual([`facts.${index}.termId=free text`]);
  });

  it('keeps the worst intent pack with every value fact termed within 40,000 tokens (NFR10.431)', () => {
    const longKo = '가'.repeat(110);
    const assurancePcts = Array.from({ length: 80 }, (_, i) => i);
    // Ten anomalies (30 facts) leave 50 places of the 80 for the totals and the termed values.
    const anomalies = Array.from({ length: 10 }, (_, i) =>
      anomalyInput(i + 1, { target: { kind: 'intent', label: `${longKo}-${i}` } }),
    );
    const worst = buildFactPack({
      ...intentPackInput({
        intent: {
          statusGroup: 'complete',
          value: { leverage: 4.1, humanHours: 1.4, totalHours: 5.7, assurancePcts },
        },
        anomalies,
      }),
      scope: { kind: 'intent', label: longKo },
    } as FactPackInput).pack;
    const space = buildFactPack(
      spacePackInput({
        space: {
          rows: Array.from({ length: 200 }, (_, i) => ({
            ...row(i + 1, 10 + i),
            label: `${longKo}-${i}`,
          })),
        },
      }),
    ).pack;
    const call = {
      ...REAL_MODEL_LIMITS,
      modelId: 'global.anthropic.claude-opus-5-5',
      region: 'eu-west-3',
      profileName: 'atlas-made-up-profile',
      instructions: BRIEFING_INSTRUCTIONS,
      outputSchema: OUTPUT_SCHEMA,
      lang: 'ko' as const,
    };
    for (const pack of [worst, space]) {
      expect(pack.facts.filter((f) => f.termId !== undefined).length).toBeGreaterThan(10);
      const tokens = estimateTokens(JSON.stringify(bodyOf({ ...call, pack })));
      console.info(
        `u43 worst ${pack.scope.kind} pack: ${pack.facts.length} facts, ${tokens} tokens`,
      );
      expect(tokens).toBeLessThanOrEqual(REAL_MODEL_LIMITS.maxInputTokens);
    }
  });
});
