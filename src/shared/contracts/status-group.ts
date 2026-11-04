// BR5.6 status display groups. The API sends the raw status; the server (counts) and the
// web UI (icon + label) group it with this one rule.

export type StatusGroup = 'in-progress' | 'complete' | 'archived' | 'other';

/** Normalizes like the AI-DLC engine (trim, lower case) and maps to a display group. */
export function toStatusGroup(status: string): StatusGroup {
  switch (status.trim().toLowerCase()) {
    case 'in-flight':
      return 'in-progress';
    case 'complete':
      return 'complete';
    case 'archived':
      return 'archived';
    default:
      return 'other';
  }
}
