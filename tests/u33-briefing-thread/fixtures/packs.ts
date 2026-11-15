// U33 pure-test inputs (unit-test-instructions.md "모킹·시험 데이터"): fact pack inputs of both
// scopes typed by the builder's own input type, a pack with chosen facts for the verifier, and a
// valid model output that each error test changes in one field. Every value is made up.
import type { Fact, FactPack, FactUnit } from '../../../src/shared/contracts/index.ts';
import type {
  AnomalyPackInput,
  FactPackInput,
  IntentPackInput,
  SpaceIntentRowInput,
  SpacePackInput,
} from '../../../src/server/u11-briefing/briefing/fact-pack.ts';

export const AS_OF_HOUR = '2026-11-04T09:00:00.000Z';
/** The made-up record-like text that must never reach a pack, a log or an output (S3, S5). */
export const SAMPLE_TEXT = 'SAMPLE-RECORD-TEXT-7f3a';
export const SAMPLE_EMAIL = 'person-7f3a@example.invalid';

export function intentInput(overrides: Partial<IntentPackInput> = {}): IntentPackInput {
  return {
    statusGroup: 'in-progress',
    currentStage: 'requirements-analysis',
    doneStages: 4,
    totalStages: 12,
    elapsedHours: 30.7,
    waitHours: 12.4,
    stageDwellHours: 50.2,
    humanDecisions: 6,
    aiReviews: 3,
    changesRequested: 1,
    cost: { cents: 476, hasUnpriced: false, noInfoReason: null },
    versionOlder: false,
    unresolvedLinks: 2,
    trace: { state: 'traced', frMet: 3, frTotal: 5, brokenCount: 1 },
    value: { leverage: null, humanHours: null, totalHours: null, assurancePcts: [75] },
    ...overrides,
  };
}

export function anomalyInput(
  n: number,
  overrides: Partial<AnomalyPackInput> = {},
): AnomalyPackInput {
  return {
    kind: 'cost-spike',
    severity: n % 2 === 0 ? 'high' : 'medium',
    target: { kind: 'intent', label: `261101-intent-${n}` },
    evidence: [
      { value: 52, unit: 'hours' },
      { value: 2.5, unit: 'multiplier' },
      { value: 9000 + n, unit: 'cents' },
    ],
    ...overrides,
  };
}

export function intentPackInput(
  overrides: { intent?: Partial<IntentPackInput>; anomalies?: AnomalyPackInput[] } = {},
): FactPackInput {
  return {
    scope: { kind: 'intent', label: '261101-sample' },
    asOfHour: AS_OF_HOUR,
    intent: intentInput(overrides.intent),
    anomalies: overrides.anomalies ?? [anomalyInput(1)],
  };
}

export function row(n: number, wait: number): SpaceIntentRowInput {
  return {
    label: `261101-row-${String(n).padStart(4, '0')}`,
    statusGroup: 'in-progress',
    currentStage: `stage-${n % 7}`,
    waitHours: wait,
    stageDwellHours: 10 + n,
    cost:
      n % 5 === 0
        ? { cents: null, hasUnpriced: false, noInfoReason: 'no-cost-record' }
        : { cents: 1000 + n, hasUnpriced: false, noInfoReason: null },
  };
}

export function spaceInput(overrides: Partial<SpacePackInput> = {}): SpacePackInput {
  return {
    inProgress: 6,
    complete: 4,
    elapsedHours: 300.5,
    waitHours: 80.2,
    humanDecisions: 40,
    aiReviews: 12,
    changesRequested: 3,
    totalCents: 123_456,
    hasUnpriced: true,
    traceStates: [
      { state: 'traced', count: 7 },
      { state: 'none', count: 3 },
    ],
    unresolvedLinks: 4,
    rows: [row(1, 30), row(2, 10), row(3, 20)],
    ...overrides,
  };
}

export function spacePackInput(
  overrides: { space?: Partial<SpacePackInput>; anomalies?: AnomalyPackInput[] } = {},
): FactPackInput {
  return {
    scope: { kind: 'space', label: 'default' },
    asOfHour: AS_OF_HOUR,
    space: spaceInput(overrides.space),
    anomalies: overrides.anomalies ?? [anomalyInput(1), anomalyInput(2)],
  };
}

/** A hand-made pack for the verifier: f-<n> in order, each with the given value and unit. */
export function packOf(
  values: readonly (readonly [number | boolean | string, FactUnit])[],
  label = '261112-briefing-style-guide',
): FactPack {
  const facts: Fact[] = values.map(([value, unit], i) => ({
    id: `f-${i + 1}`,
    kind: 'wait',
    subject: { kind: 'intent', label },
    value,
    unit,
    source: 'u4.aggregate.waitHours',
    stale: false,
  }));
  return {
    schemaVersion: 1,
    scope: { kind: 'intent', label },
    asOf: AS_OF_HOUR,
    stale: false,
    facts,
  };
}

export const sentence = (text: string, factIds: string[] = ['f-1']) => ({ text, factIds });

/** A valid C56 output over packOf facts f-1..f-3. */
export function validOutput() {
  return {
    summary: sentence('요약 문장', ['f-1']),
    verdict: 'watch',
    items: [
      sentence('안건 하나', ['f-1']),
      sentence('안건 둘', ['f-2']),
      sentence('안건 셋', ['f-3']),
    ],
    anomalyNotes: [sentence('특이점 설명', ['f-1'])],
    nextDecisions: [sentence('다음 결정', ['f-2'])],
  };
}
