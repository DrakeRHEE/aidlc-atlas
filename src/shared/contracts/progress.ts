// U14 C29 intent progress (contract-summary.md C29, FR8.2): GET /api/v1/intents/progress?keys=
// answers one row per known intentKey with the done and counted stages of its Stage Progress
// checklist. Unknown keys are left out of the answer (not an error). The list rows and the
// detail header of a complete intent show "✓ 완료 · 끝난 단계 n / m" from these numbers.

/** One C29 row: only these four fields (NFR2.52 - no stage names, people or paths). */
export interface IntentProgress {
  readonly intentKey: string;
  /** The shared rule: toStatusGroup(status) === 'complete'. */
  readonly completed: boolean;
  /** Checklist lines marked x or X whose mode is not SKIP (any letter case). */
  readonly doneStages: number;
  /** Checklist lines minus the skipped ones (mode SKIP, any case, or mark S or s). */
  readonly totalStages: number;
}

/** Field order of the C29 row (tests compare answers against it). */
export const INTENT_PROGRESS_REQUIRED_FIELDS = [
  'intentKey',
  'completed',
  'doneStages',
  'totalStages',
] as const;

/** At most this many comma-separated keys per request (the U5 batch rule). */
export const MAX_PROGRESS_KEYS = 50;

/** The whole keys value is at most this many characters. */
export const MAX_PROGRESS_KEYS_LENGTH = 8_000;
