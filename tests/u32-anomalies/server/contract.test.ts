// U32 C48 contract (NFR5.321, AC1.1.3; contract-summary.md C48, performance-design.md section 4):
// the required-field lists, a sample answer that carries every required field, the "items <=
// total" rule of the answer limit, the enum values and the re-export through the contracts
// index. Every value is made up.
import { describe, expect, it } from 'vitest';
import * as contracts from '../../../src/shared/contracts/index.ts';
import {
  ANOMALY_KINDS,
  ANOMALY_READ_STATES,
  ANOMALY_REQUIRED_FIELDS,
  ANOMALY_SEVERITIES,
  ANOMALY_TARGET_KINDS,
  ANSWER_ITEMS_LIMIT,
  type Anomaly,
  type AnomalyList,
} from '../../../src/shared/contracts/anomalies.ts';

const sample: Anomaly = {
  anomalyId: '0123456789abcdef',
  kind: 'decision-pending',
  severity: 'medium',
  target: {
    kind: 'stage',
    key: 'github.com/demo/x/default/261001-a#requirements-analysis',
    label: 'a',
    intentKey: 'github.com/demo/x/default/261001-a',
  },
  evidence: [{ name: 'waitHours', value: 30.5, unit: 'hours', threshold: 24 }],
  detailPath: '/intents/x?tab=timeline&stage=requirements-analysis',
  origin: {
    kind: 'approval-gate',
    location: 'aidlc/spaces/default/intents/261001-a/aidlc-state.md',
  },
  stale: false,
};

const list: AnomalyList = {
  scope: { kind: 'org' },
  items: [sample],
  total: 1,
  counts: { high: 0, medium: 1, low: 0 },
  readState: 'complete',
};

describe('U32 C48 contract (NFR5.321)', () => {
  it('names the required fields of the list and of one anomaly', () => {
    expect(ANOMALY_REQUIRED_FIELDS.AnomalyList).toEqual(['scope', 'items', 'total', 'readState']);
    expect(ANOMALY_REQUIRED_FIELDS.Anomaly).toEqual([
      'anomalyId',
      'kind',
      'severity',
      'target',
      'evidence',
      'detailPath',
      'stale',
    ]);
    expect(ANOMALY_REQUIRED_FIELDS.AnomalyTarget).toEqual(['kind', 'key', 'label']);
    expect(ANOMALY_REQUIRED_FIELDS.AnomalyEvidence).toEqual(['name', 'value', 'unit']);
  });

  it('a sample answer carries every required field', () => {
    for (const field of ANOMALY_REQUIRED_FIELDS.AnomalyList) expect(list).toHaveProperty(field);
    for (const field of ANOMALY_REQUIRED_FIELDS.Anomaly) expect(sample).toHaveProperty(field);
    for (const field of ANOMALY_REQUIRED_FIELDS.AnomalyTarget)
      expect(sample.target).toHaveProperty(field);
    for (const e of sample.evidence)
      for (const field of ANOMALY_REQUIRED_FIELDS.AnomalyEvidence) expect(e).toHaveProperty(field);
  });

  it('keeps items within total and the answer limit at 500 (performance-design.md section 4)', () => {
    expect(ANSWER_ITEMS_LIMIT).toBe(500);
    expect(list.items.length).toBeLessThanOrEqual(list.total);
    const truncated: AnomalyList = { ...list, total: 900 };
    expect(truncated.items.length).toBeLessThanOrEqual(truncated.total);
  });

  it('lists the eight kinds, three severities (highest first), target kinds and read states', () => {
    expect(ANOMALY_KINDS).toEqual([
      'stage-dwell',
      'human-wait',
      'repeated-change-request',
      'cost-spike',
      'trace-break',
      'unnamed-approval',
      'open-finding',
      'decision-pending',
    ]);
    expect(ANOMALY_SEVERITIES).toEqual(['high', 'medium', 'low']);
    expect(ANOMALY_TARGET_KINDS).toEqual(['space', 'intent', 'stage', 'person']);
    expect(ANOMALY_READ_STATES).toEqual(['complete', 'partial', 'unreadable']);
  });

  it('is re-exported through the contracts index without touching the other lists', () => {
    expect(contracts.ANOMALY_REQUIRED_FIELDS).toBe(ANOMALY_REQUIRED_FIELDS);
    expect(contracts.ANSWER_ITEMS_LIMIT).toBe(500);
    // NFR5.321: the earlier lists stay as they were (spot check of two of them).
    expect(contracts.VALUE_INSIGHTS_REQUIRED_FIELDS.ValueInsightsData).toEqual([
      'leverage',
      'scale',
      'lead',
      'assurance',
      'savings',
    ]);
    expect(Object.keys(contracts.DECISIONS_REQUIRED_FIELDS)).toContain('StageRun');
  });
});
