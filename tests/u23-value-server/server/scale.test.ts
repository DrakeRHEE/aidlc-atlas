// U23 output scale (BR212.1-BR212.3): the bundle, the missing-trace branch and the
// together-or-not-at-all test figures. Pure function, called directly; made-up numbers.
import { describe, expect, it } from 'vitest';
import { scaleOf, sumTrace } from '../../../src/server/u10-value-insights/scale.ts';

const TRACE = {
  topFr: { met: 15, total: 16 },
  subFr: { met: 66, total: 67 },
  nfrMet: 272,
};

describe('U23 scale bundle (BR212.1)', () => {
  it('carries the completion counts and the trace gauges', () => {
    expect(
      scaleOf({ completedIntents: 6, completedUnits: 21, trace: TRACE, testMetrics: null }),
    ).toEqual({
      completedIntents: 6,
      completedUnits: 21,
      topFr: { met: 15, total: 16 },
      subFr: { met: 66, total: 67 },
      nfrMet: 272,
    });
  });

  it('keeps the completion counts and drops only the FR and NFR pieces without a trace aggregate (BR212.2, AC1.2.3)', () => {
    const facts = scaleOf({
      completedIntents: 6,
      completedUnits: 21,
      trace: null,
      testMetrics: null,
    });
    expect(facts).toEqual({ completedIntents: 6, completedUnits: 21 });
    expect('topFr' in facts).toBe(false);
    expect('nfrMet' in facts).toBe(false);
  });

  it('adds the test figures only as a pair (BR212.3, C45)', () => {
    const withTests = scaleOf({
      completedIntents: 6,
      completedUnits: 21,
      trace: TRACE,
      testMetrics: { tests: 1787, coveragePct: 96.74 },
    });
    expect(withTests.testMetrics).toEqual({ tests: 1787, coveragePct: 96.74 });
    const without = scaleOf({
      completedIntents: 6,
      completedUnits: 21,
      trace: TRACE,
      testMetrics: null,
    });
    expect('testMetrics' in without).toBe(false);
  });

  it('keeps zero counts as numbers, not as missing fields', () => {
    expect(
      scaleOf({ completedIntents: 0, completedUnits: 0, trace: null, testMetrics: null }),
    ).toEqual({ completedIntents: 0, completedUnits: 0 });
  });
});

describe('U23 trace gauge sum (BR212.1)', () => {
  it('adds the gauges of several intents in one pass', () => {
    expect(
      sumTrace([
        { topFr: { met: 2, total: 3 }, subFr: { met: 5, total: 9 }, nfrMet: 4 },
        { topFr: { met: 1, total: 1 }, subFr: { met: 7, total: 7 }, nfrMet: 6 },
      ]),
    ).toEqual({
      topFr: { met: 3, total: 4 },
      subFr: { met: 12, total: 16 },
      nfrMet: 10,
    });
  });

  it('answers null for no rows at all (the trace aggregate is then absent)', () => {
    expect(sumTrace([])).toBeNull();
  });

  it('keeps an all-zero sum as a gauge (rows exist, nothing linked yet)', () => {
    expect(
      sumTrace([{ topFr: { met: 0, total: 0 }, subFr: { met: 0, total: 0 }, nfrMet: 0 }]),
    ).toEqual({ topFr: { met: 0, total: 0 }, subFr: { met: 0, total: 0 }, nfrMet: 0 });
  });
});
