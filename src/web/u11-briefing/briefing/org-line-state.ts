// U44 dashboard line state (functional-design functional-spec.md section 6.2, rules.md BR446.2,
// BR446.6; entities.md OrgBriefingLine; logical-components.md LC-20). Pure: the org GET answer
// and whether the request failed in, the line's state out - one row of the 6.2 table each:
//   loading (no answer yet: the line keeps one line's height), unavailable (the request failed),
//   hidden (off: switched off in real mode, or no sample in sample mode), make (ready), generating,
//   summary, summary-dropped, not-made (every sentence dropped) and failed.
// [브리핑 보기] is there in every state with a briefing to open (make and after); the team link is
// there whenever no briefing was made (AC3.8.3: unavailable, hidden, make, generating, not-made,
// failed). dataChanged means something only beside a made briefing (the three done states).
import type { BriefingState } from '../../../shared/contracts/index.ts';

export type OrgLineStateName =
  | 'loading'
  | 'unavailable'
  | 'hidden'
  | 'make'
  | 'generating'
  | 'summary'
  | 'summary-dropped'
  | 'not-made'
  | 'failed';

export interface OrgLine {
  readonly state: OrgLineStateName;
  readonly dataChanged: boolean;
  readonly showOpen: boolean;
  readonly showTeamLink: boolean;
  /** The summary sentence of a `summary` line (a model answer: a React text child only). */
  readonly summary?: string;
  /** The dropped sentence count of a `not-made` line. */
  readonly dropped?: number;
}

const line = (state: OrgLineStateName, showOpen: boolean, showTeamLink: boolean): OrgLine => ({
  state,
  dataChanged: false,
  showOpen,
  showTeamLink,
});

/** BR446.2: the line of the current org answer (null while the first answer is on its way). */
export function orgLineOf(answer: BriefingState | null, failed: boolean): OrgLine {
  if (answer === null) {
    return failed ? line('unavailable', false, true) : line('loading', false, false);
  }
  if (answer.state === 'off') return line('hidden', false, true);
  if (answer.state === 'generating') return line('generating', true, true);
  if (answer.state === 'failed') return line('failed', true, true);
  const briefing = answer.state === 'done' ? answer.briefing : undefined;
  // ready, and blocked (a GET never answers it; the card shows its warning) make one.
  if (briefing === undefined) return line('make', true, true);
  const dataChanged = answer.dataChanged === true;
  if (briefing.allDropped) {
    return { ...line('not-made', true, true), dataChanged, dropped: briefing.droppedCount };
  }
  if (briefing.summary === null) return { ...line('summary-dropped', true, false), dataChanged };
  return { ...line('summary', true, false), dataChanged, summary: briefing.summary.text };
}
