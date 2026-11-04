// BR26.2: an answer chosen on the approval screen shows once - merged into the approval.
// Within one audit file (one clone), a QUESTION_REPLIED joins the nearest approval
// (GATE_APPROVED, PLAN_APPROVAL_RECORDED, SUMMARY_CONFIRMATION_RECORDED) less than 10 minutes
// away whose Person Reply, split at the two characters '\n', ends with the same text as the
// Reply; a reply starting with 'Request Changes' joins the nearest GATE_REJECTED. The real
// format writes some approvals a moment before their reply (PLAN_APPROVAL_RECORDED and its
// QUESTION_REPLIED share a second), so the window looks both ways. Every reply joins one
// approval at most. Work is O(n x k) for k entries inside the window (scalability-design.md).
import { MERGE_WINDOW_MS } from '../../../shared/contracts/index.ts';
import type { AuditEntry } from '../../record-reader/index.ts';

export const APPROVAL_EVENTS: ReadonlySet<string> = new Set([
  'GATE_APPROVED',
  'PLAN_APPROVAL_RECORDED',
  'SUMMARY_CONFIRMATION_RECORDED',
]);
const REJECTED = 'GATE_REJECTED';
const REQUEST_CHANGES = 'Request Changes';

/** The last '\n'-separated piece of a Person Reply, trimmed (the button that was chosen). */
export function lastReplyPiece(personReply: string): string {
  const pieces = personReply.split('\\n');
  return (pieces[pieces.length - 1] ?? '').trim();
}

function matches(reply: AuditEntry, approval: AuditEntry): boolean {
  const answer = (reply.fields.Reply ?? '').trim();
  if (answer === '') return false;
  if (approval.event === REJECTED) return answer.startsWith(REQUEST_CHANGES);
  if (!APPROVAL_EVENTS.has(approval.event)) return false;
  const personReply = approval.fields['Person Reply'];
  return personReply !== undefined && lastReplyPiece(personReply) === answer;
}

/**
 * Merges the replies of one file (entries in file order). Returns reply recordId -> approval
 * recordId.
 */
export function mergeGateReplies(fileEntries: readonly AuditEntry[]): Map<string, string> {
  const merged = new Map<string, string>();
  const times = fileEntries.map((e) => Date.parse(e.timestamp));
  fileEntries.forEach((reply, i) => {
    if (reply.event !== 'QUESTION_REPLIED') return;
    const t = times[i]!;
    let best: { id: string; distance: number; steps: number } | null = null;
    const consider = (j: number): boolean => {
      const candidate = fileEntries[j];
      if (!candidate) return false;
      const distance = Math.abs(times[j]! - t);
      if (distance >= MERGE_WINDOW_MS) return false;
      if (matches(reply, candidate)) {
        const steps = Math.abs(j - i);
        if (!best || distance < best.distance || (distance === best.distance && steps < best.steps))
          best = { id: candidate.recordId, distance, steps };
      }
      return true;
    };
    for (let j = i + 1; j < fileEntries.length && consider(j); j += 1);
    for (let j = i - 1; j >= 0 && consider(j); j -= 1);
    const chosen = best as { id: string } | null;
    if (chosen) merged.set(reply.recordId, chosen.id);
  });
  return merged;
}
