// U32 judgement inputs (unit-test-instructions.md "모킹·시험 데이터"): made-up AnomalyInput values
// typed with the detector's own input types, so a shape change breaks them. The reference
// instant is fixed; no test reads the clock.
import type {
  AnomalyInput,
  FindingFacts,
  IntentFacts,
  RunFacts,
  SpaceFacts,
} from '../../../src/server/u11-briefing/anomalies/detect.ts';

/** 2026-11-04T00:00:00Z: the sample-mode reference instant (BR328.1). */
export const AS_OF = '2026-11-04T00:00:00.000Z';
export const AS_OF_MS = Date.parse(AS_OF);
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

/** The instant `ms` milliseconds before AS_OF, as ISO. */
export const before = (ms: number): string => new Date(AS_OF_MS - ms).toISOString();

export const SPACE = 'github.com/demo-u32/p/default';

export function run(overrides: Partial<RunFacts> = {}): RunFacts {
  return {
    stage: 'requirements-analysis',
    unit: null,
    startedAt: before(DAY),
    completedAt: null,
    awaitingApproval: false,
    awaitingSince: null,
    closedWaits: [],
    ...overrides,
  };
}

/** A finished run with one closed wait of `waitMs`. */
export const finishedRun = (waitMs: number, overrides: Partial<RunFacts> = {}): RunFacts =>
  run({
    startedAt: before(10 * DAY),
    completedAt: before(DAY),
    closedWaits: [
      { start: before(5 * DAY), end: new Date(AS_OF_MS - 5 * DAY + waitMs).toISOString() },
    ],
    ...overrides,
  });

export function finding(overrides: Partial<FindingFacts> = {}): FindingFacts {
  return {
    stage: 'functional-design',
    unit: 'u1-core',
    findingId: 'R-01',
    status: 'Fix requested',
    severity: 'Major',
    occurredAt: before(2 * DAY),
    eventId: 'e1',
    ...overrides,
  };
}

export function intent(slug: string, overrides: Partial<IntentFacts> = {}): IntentFacts {
  return {
    intentKey: `${SPACE}/2610${slug}`,
    spaceKey: SPACE,
    label: slug,
    stateLocation: `aidlc/spaces/default/intents/2610${slug}/aidlc-state.md`,
    runs: [],
    changeRequests: [],
    unnamedApprovals: 0,
    findings: [],
    costCents: null,
    costHasUnpriced: false,
    brokenTraceLinks: null,
    ...overrides,
  };
}

export function space(overrides: Partial<SpaceFacts> = {}): SpaceFacts {
  return { spaceKey: SPACE, label: 'default', decisionRows: [], ...overrides };
}

export function input(
  intents: readonly IntentFacts[],
  spaces: readonly SpaceFacts[] = [space()],
): AnomalyInput {
  return { asOf: AS_OF, intents, spaces };
}
