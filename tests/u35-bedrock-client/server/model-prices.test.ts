// U35 estimated cost (BR354.1, AC3.5.2, AC3.5.4; performance-design.md section 3; SCD-3): tokens x
// rate rounded up to whole cents (0 tokens -> 0, a tiny amount -> 1 cent), the id itself, the base
// id after a profile prefix and the 1.1 premium of the regional prefixes, null for an unknown
// model, and integer arithmetic at the rounding edges. Made-up usage values.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import { MODEL_NAMES } from '../../../src/shared/briefing-models.ts';
import {
  estimateCostCents,
  MODEL_PRICES,
  PRICES_AS_OF,
} from '../../../src/server/u11-briefing/briefing/model-prices.ts';

const OPUS = 'global.anthropic.claude-opus-5-5';
const usage = (inputTokens: number, outputTokens: number) => ({ inputTokens, outputTokens });

describe('U35 estimated cost (BR354.1)', () => {
  it('rounds the usual and the worst call of the design up to whole cents', () => {
    // 8,000 x $4 + 5,000 x $20 per million = 13.2 cents -> 14.
    expect(estimateCostCents(usage(8_000, 5_000), OPUS)).toBe(14);
    // 40,000 x $4 + 16,000 x $20 per million = 48 cents exactly.
    expect(estimateCostCents(usage(40_000, 16_000), OPUS)).toBe(48);
  });

  it('gives 0 for no tokens and at least 1 cent above 0', () => {
    expect(estimateCostCents(usage(0, 0), OPUS)).toBe(0);
    expect(estimateCostCents(usage(1, 0), OPUS)).toBe(1);
    expect(estimateCostCents(usage(0, 1), 'anthropic.claude-haiku-5-5')).toBe(1);
  });

  it('finds the id itself, the base id after global. and the 1.1 premium of regional prefixes', () => {
    const u = usage(1_000_000, 0);
    expect(estimateCostCents(u, 'anthropic.claude-opus-5-5')).toBe(400);
    expect(estimateCostCents(u, OPUS)).toBe(400);
    expect(estimateCostCents(u, 'us.anthropic.claude-opus-5-5')).toBe(440);
    expect(estimateCostCents(u, 'apac.anthropic.claude-sonnet-5')).toBe(220);
    expect(estimateCostCents(u, 'us-gov.anthropic.claude-fable-5-1')).toBe(1_100);
  });

  it('is null for an unknown model, fake and an unknown prefix (AC3.5.4)', () => {
    expect(estimateCostCents(usage(10, 10), 'global.anthropic.claude-opus-9-9')).toBeNull();
    expect(estimateCostCents(usage(10, 10), 'fake')).toBeNull();
    expect(estimateCostCents(usage(10, 10), 'xx.anthropic.claude-opus-5-5')).toBeNull();
  });

  it('is null for usage that is not whole numbers', () => {
    expect(estimateCostCents(usage(-1, 0), OPUS)).toBeNull();
    expect(estimateCostCents(usage(1.5, 0), OPUS)).toBeNull();
    expect(estimateCostCents(usage(Number.MAX_SAFE_INTEGER, 0), OPUS)).toBeNull();
  });

  it('rounds at the edges with integer arithmetic (Haiku $0.10: 10 millionths of a cent)', () => {
    // 100,000 x 10 = 1,000,000 millionths = exactly 1 cent; one token more is 2 cents.
    expect(estimateCostCents(usage(100_000, 0), 'anthropic.claude-haiku-5-5')).toBe(1);
    expect(estimateCostCents(usage(100_001, 0), 'anthropic.claude-haiku-5-5')).toBe(2);
    // 0.1 + 0.2 style sums never move a whole cent: 3 x 1,000,000 / 3 tokens at $0.10.
    expect(estimateCostCents(usage(300_000, 0), 'anthropic.claude-haiku-5-5')).toBe(3);
    // The regional premium on an exact cent: 100,000 x 10 x 1.1 = 1.1 cents -> 2.
    expect(estimateCostCents(usage(100_000, 0), 'eu.anthropic.claude-haiku-5-5')).toBe(2);
  });

  it('prices every named model, with one row per base id and at most 20 rows (SCD-3)', () => {
    expect(PRICES_AS_OF).toBe('2026-11-17');
    expect(MODEL_PRICES.length).toBeLessThanOrEqual(20);
    expect(MODEL_PRICES.map((p) => p.baseId).sort()).toEqual(
      MODEL_NAMES.map((n) => n.baseId).sort(),
    );
  });
});
