// U31 (BR313.1, BR314.1, BR314.2, security-design.md SC-11): the size limits of the record reader,
// in one place. Pure constants and one pure rule; no imports.
const KIB = 1024;
const MIB = 1024 * KIB;

/** BR314.1: a record file over this size is left out of the automatic read (64 MiB). */
export const MAX_RECORD_FILE_BYTES = 64 * MIB;
/** BR314.2: the absolute limit of a file parsed in one piece, even when allowed (256 MiB). */
export const MAX_WHOLE_PARSE_BYTES = 256 * MIB;
/** BR313.1: an audit file's new bytes are read in pieces of this size (4 MiB). */
export const AUDIT_CHUNK_BYTES = 4 * MIB;
/** BR313.1: each piece is filled by reads of this size; each one is a progress step (1 MiB). */
export const AUDIT_SUB_READ_BYTES = 1 * MIB;
/** BR313.1: an audit line longer than this is one broken line and is skipped (4 MiB). */
export const MAX_AUDIT_LINE_BYTES = 4 * MIB;
/** BR313.2: the bytes before the read offset that the cursor checks (16 KiB). */
export const TAIL_DIGEST_BYTES = 16 * KIB;

/** BR314.3: a person's "read this file" allowance, bound to the size it had then. */
export interface SizeAllowance {
  readonly size: number;
}

/**
 * BR314.1 / BR314.2: the byte limit of one file. Without an allowance 64 MiB; with one, twice the
 * allowed size, and for a file parsed in one piece never more than 256 MiB.
 */
export function fileLimit(allowance: SizeAllowance | undefined, wholeParse: boolean): number {
  if (allowance === undefined) return MAX_RECORD_FILE_BYTES;
  const doubled = allowance.size * 2;
  return wholeParse ? Math.min(doubled, MAX_WHOLE_PARSE_BYTES) : doubled;
}
