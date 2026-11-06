// U9 sample chains (BR94.1, AC1.5.1): the three sample intents read with the real reader give
// the gauges written down in the code generation plan's sample data - (가) a finished intent
// with a complete and a broken requirement, deferred, N/A and unknown links and every verdict
// value; (나) almost all linked with one break; (다) an intent in construction, in progress.
import { describe, expect, it } from 'vitest';
import {
  buildChain,
  summarizeChain,
  type TraceChain,
} from '../../../src/server/u9-traceability/chain/index.ts';
import { readIntentAt, row, rows, SAMPLE_INTENTS } from '../fixtures/chain-input.ts';

async function chainOf(at: { ws: string; dir: string }): Promise<TraceChain> {
  const { records, checklist } = await readIntentAt(at.ws, at.dir);
  expect(records.issues).toEqual([]);
  const chain = buildChain(records, checklist, at.dir);
  // The list summary judges the same way as the full chain.
  expect(summarizeChain(records, checklist)).toEqual({
    hasTrace: chain.hasTrace,
    gauges: chain.gauges,
    brokenCount: chain.brokenCount,
  });
  return chain;
}

describe('U9 sample chains (BR94.1)', () => {
  it('(가) order-history-export: top 2/3, sub 4/7, NFR Met 3/6, a complete and a broken chain', async () => {
    const chain = await chainOf(SAMPLE_INTENTS.done);
    expect(chain.gauges.topFr).toEqual({
      numerator: 2,
      denominator: 3,
      notApplicable: 0,
      cannotJudge: 0,
      inProgress: 0,
      broken: 1,
    });
    expect(chain.gauges.subFr).toEqual({
      numerator: 4,
      denominator: 7,
      notApplicable: 1,
      cannotJudge: 0,
      inProgress: 0,
      broken: 1,
    });
    expect(chain.gauges.nfr).toEqual({
      numerator: 3,
      denominator: 6,
      notMet: 1,
      unverified: 1,
      notApplicable: 1,
      unknown: 0,
    });
    expect(chain.brokenCount).toBe(2);
    expect(chain.unknownValueCount).toBe(1);
    // AC1.5.1: FR1.1 runs to code and tests; FR2.1 breaks in u2-export-ui (no code generation).
    expect(row(chain, 'sub-fr', 'FR1.1').status).toBe('linked');
    expect(row(chain, 'sub-fr', 'FR2.1').status).toBe('broken');
    expect(['FR1.3', 'FR2.2', 'FR2.3'].map((id) => row(chain, 'sub-fr', id).status)).toEqual([
      'not-applicable',
      'deferred',
      'unknown',
    ]);
    expect(
      rows(chain, 'verdict')
        .map((v) => v.status)
        .sort(),
    ).toEqual(['met', 'met', 'met', 'not-applicable', 'not-met', 'unverified'].sort());
  });

  it('(나) usage-metrics-pipeline: sub 5/6 with one break, NFR Met 4/4', async () => {
    const chain = await chainOf(SAMPLE_INTENTS.almost);
    expect(chain.gauges.subFr).toMatchObject({ numerator: 5, denominator: 6, broken: 1 });
    expect(chain.gauges.topFr).toMatchObject({ numerator: 1, denominator: 2, broken: 1 });
    expect(chain.gauges.nfr).toMatchObject({ numerator: 4, denominator: 4 });
    expect(row(chain, 'sub-fr', 'FR2.3').status).toBe('broken');
    expect(row(chain, 'fr', 'FR2').status).toBe('partial');
  });

  it('(다) refund-automation: code generation in progress, no break, no matrix', async () => {
    const chain = await chainOf(SAMPLE_INTENTS.running);
    expect(chain.gauges.subFr).toMatchObject({
      numerator: 0,
      denominator: 3,
      inProgress: 3,
      broken: 0,
    });
    expect(chain.gauges.topFr).toMatchObject({ numerator: 0, denominator: 2, inProgress: 2 });
    expect(chain.gauges.nfr.denominator).toBe(0);
    expect(chain.brokenCount).toBe(0);
    expect(rows(chain, 'nfr-detail').map((d) => d.label)).toEqual(['NFR1.1', 'NFR1.2', 'NFR2.1']);
  });
});
