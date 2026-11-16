// U40 phase progress (BR401.2, BR401.3; NFR2.401, NFR6.401): the one place that maps a recorded
// phase name onto the five AI-DLC phases, shared by the intent detail's phase strip (U1) and
// the gantt's phase groups (U4) - U1 cannot import U4, so the match lives here once. Pure and
// total: nothing throws, whatever the record says.
//   canonicalPhase  - trim() + toLowerCase(), then one of the five ids, else null
//   phaseStripModel - always the five phases in their fixed order; a phase the record does not
//                     name is Skipped (a classic scope has no ideation), an unknown status is
//                     Pending, and a name outside the five is dropped and only counted. The
//                     record's own text never leaves this function (the strip draws the ids).

export const PHASE_IDS = [
  'initialization',
  'ideation',
  'inception',
  'construction',
  'operation',
] as const;

export type PhaseId = (typeof PHASE_IDS)[number];

/** The four statuses of the state file's `## Phase Progress` lines. */
export const PHASE_STATUSES = ['Pending', 'Active', 'Verified', 'Skipped'] as const;

export type PhaseStatus = (typeof PHASE_STATUSES)[number];

export interface PhaseStripItem {
  readonly phase: PhaseId;
  readonly status: PhaseStatus;
}

export interface PhaseStripModel {
  /** The five phases, in order. */
  readonly items: readonly PhaseStripItem[];
  /** How many recorded names were not one of the five (left out of the strip). */
  readonly dropped: number;
}

/** One of the five phase ids for a recorded name (case and outer spaces ignored), else null. */
export function canonicalPhase(name: string | null | undefined): PhaseId | null {
  const key = (name ?? '').trim().toLowerCase();
  return (PHASE_IDS as readonly string[]).includes(key) ? (key as PhaseId) : null;
}

const statusOf = (value: string): PhaseStatus =>
  (PHASE_STATUSES as readonly string[]).includes(value) ? (value as PhaseStatus) : 'Pending';

/** BR401.2, BR401.3: the five strip items of an intent's recorded phase progress. */
export function phaseStripModel(phaseProgress: Readonly<Record<string, string>>): PhaseStripModel {
  const found = new Map<PhaseId, PhaseStatus>();
  let dropped = 0;
  for (const [name, status] of Object.entries(phaseProgress)) {
    const phase = canonicalPhase(name);
    if (phase === null) dropped += 1;
    else if (!found.has(phase)) found.set(phase, statusOf(status));
  }
  return {
    items: PHASE_IDS.map((phase) => ({ phase, status: found.get(phase) ?? 'Skipped' })),
    dropped,
  };
}
