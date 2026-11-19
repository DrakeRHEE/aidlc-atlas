// U33 contracts (C50, C52, C55, C56; NFR5.331): the required-field lists, sample values typed by
// the contracts that carry every required field, the enum values, and the re-export through the
// contracts index with the earlier contract lists unchanged. Every value is made up.
import { describe, expect, it } from 'vitest';
import * as contracts from '../../../src/shared/contracts/index.ts';
import {
  BRIEFING_FAILURE_CODES,
  BRIEFING_OUTPUT_REQUIRED_FIELDS,
  BRIEFING_REQUIRED_FIELDS,
  BRIEFING_STATES,
  BRIEFING_VERDICTS,
  FACT_KINDS,
  FACT_LIMITS,
  FACT_PACK_REQUIRED_FIELDS,
  FACT_UNITS,
  type BriefingOutput,
  type BriefingRequest,
  type BriefingState,
  type FactPack,
} from '../../../src/shared/contracts/briefings.ts';

const pack: FactPack = {
  schemaVersion: 1,
  scope: { kind: 'intent', label: '261101-sample' },
  asOf: '2026-11-04T00:00:00.000Z',
  stale: false,
  facts: [
    {
      id: 'f-1',
      kind: 'wait',
      subject: { kind: 'intent', label: '261101-sample' },
      value: 12,
      unit: 'hours',
      source: 'u4.aggregate.waitHours',
      stale: false,
    },
  ],
};

const output: BriefingOutput = {
  summary: { text: 'Waiting 12 hours', factIds: ['f-1'] },
  verdict: 'watch',
  items: [
    { text: 'a', factIds: ['f-1'] },
    { text: 'b', factIds: ['f-1'] },
    { text: 'c', factIds: ['f-1'] },
  ],
  anomalyNotes: [],
  nextDecisions: [],
};

const sentence = {
  text: 'Waiting 12 hours',
  evidence: [
    {
      factId: 'f-1',
      label: '261101-sample',
      value: 12,
      unit: 'hours',
      source: 'u4.aggregate.waitHours',
    },
  ],
};

const state: BriefingState = {
  scope: { kind: 'intent', key: 'github.com/demo/x/default/261101-sample', label: 'sample' },
  lang: 'ko',
  state: 'done',
  packHash: 'a'.repeat(64),
  sample: false,
  dataChanged: false,
  regenerateAllowed: false,
  briefing: {
    packHash: 'a'.repeat(64),
    generatedAt: '2026-11-04T00:10:00.000Z',
    model: 'fake',
    asOf: '2026-11-04T00:00:00.000Z',
    // U35 (C50): the estimated cost, null for a model without a price.
    estimatedCostCents: null,
    inputTokens: 10,
    outputTokens: 20,
    summary: sentence,
    verdict: 'watch',
    items: [sentence, sentence, sentence],
    anomalyNotes: [],
    nextDecisions: [],
    droppedCount: 0,
    allDropped: false,
  },
};

const request: BriefingRequest = { intentKey: 'k', lang: 'en', packHash: 'b'.repeat(64) };

const keysOf = (value: object): string[] => Object.keys(value);

describe('U33 contracts (C50, C52, C55, C56)', () => {
  it('fills every required field in typed samples', () => {
    for (const field of FACT_PACK_REQUIRED_FIELDS.FactPack) expect(keysOf(pack)).toContain(field);
    for (const field of FACT_PACK_REQUIRED_FIELDS.Fact) {
      expect(keysOf(pack.facts[0]!)).toContain(field);
    }
    for (const field of BRIEFING_OUTPUT_REQUIRED_FIELDS.BriefingOutput) {
      expect(keysOf(output)).toContain(field);
    }
    for (const field of BRIEFING_REQUIRED_FIELDS.BriefingState) {
      expect(keysOf(state)).toContain(field);
    }
    for (const field of BRIEFING_REQUIRED_FIELDS.BriefingView) {
      expect(keysOf(state.briefing!)).toContain(field);
    }
    for (const field of BRIEFING_REQUIRED_FIELDS.BriefingEvidence) {
      expect(keysOf(sentence.evidence[0]!)).toContain(field);
    }
    for (const field of BRIEFING_REQUIRED_FIELDS.BriefingRequest) {
      expect(keysOf(request)).toContain(field);
    }
  });

  it('keeps the enum values the design fixed (Q1 A, BR335.2, BR339.3)', () => {
    expect(BRIEFING_STATES).toEqual(['off', 'ready', 'generating', 'done', 'failed', 'blocked']);
    expect(BRIEFING_VERDICTS).toEqual(['on-track', 'watch', 'at-risk', 'unclear']);
    expect(BRIEFING_FAILURE_CODES).toEqual([
      'refusal',
      'timeout',
      'credentials',
      'invalid-output',
      'service-error',
    ]);
    expect(FACT_KINDS).toHaveLength(10);
    expect(FACT_UNITS).toContain('pp');
    // U44 (BR442.5): the org scope's limit is 150, the space one's.
    expect(FACT_LIMITS).toEqual({ org: 150, space: 150, intent: 80 });
  });

  it('re-exports the briefing contracts through the index', () => {
    expect(contracts.BRIEFING_REQUIRED_FIELDS).toBe(BRIEFING_REQUIRED_FIELDS);
    expect(contracts.FACT_KINDS).toBe(FACT_KINDS);
  });

  it('leaves the earlier contract lists as they were (NFR5.331)', () => {
    expect(contracts.ANOMALY_REQUIRED_FIELDS.AnomalyList).toEqual([
      'scope',
      'items',
      'total',
      'readState',
    ]);
    expect(contracts.INTENT_PROGRESS_REQUIRED_FIELDS).toEqual([
      'intentKey',
      'completed',
      'doneStages',
      'totalStages',
    ]);
  });
});
