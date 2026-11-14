// U31 log lines (observability-design.md section 1, NFR6.320, NFR6.321, security-design.md
// SC-9, SC-10): every line name this unit writes and its fields, in one table, so the tests
// match the lines against it. Values are ids, reason names, counts, bytes and milliseconds
// only - never a path, record text, a message or a stack. Error lines carry errorFields()
// (name, code, kind) and nothing else.
import { errorFields } from '../error-fields.ts';

export const LOG_EVENTS = {
  // The re-read manager.
  'reread-on-time': ['doneSources', 'continuingSources', 'ms'],
  'reread-continuation-done': ['sourceId', 'result', 'ms'],
  'reread-continuation-dropped': ['sourceId', 'why'],
  'source-stalled': ['sourceId', 'sinceProgressMs'],
  'large-file-skipped': ['sourceId', 'bytes'],
  'read-cache-loaded': ['sources', 'bytes', 'ms'],
  'read-cache-discarded': ['sourceId', 'reason'],
  'read-cache-written': ['sourceId', 'bytes', 'ms'],
  'read-cache-write-failed': ['sourceId', 'name', 'code', 'kind'],
  'read-cache-cleared': ['files'],
  'reread-error': ['name', 'code', 'kind'],
  // The server entry (main.ts).
  'unhandled-rejection': ['name', 'code', 'kind'],
  'uncaught-exception': ['name', 'code', 'kind'],
  'server-start-failed': ['name', 'code', 'kind'],
  // The read cache folder (app-settings/read-cache.ts) and the record reader write these two
  // and one more with fixed fields of their own.
  'read-cache-dir-narrowed': ['from', 'to'],
  'read-cache-disabled': ['why'],
  'source-read-failed': ['sourceId', 'name', 'code', 'kind'],
} as const satisfies Readonly<Record<string, readonly string[]>>;

export type LogEvent = keyof typeof LOG_EVENTS;
type FieldOf<E extends LogEvent> = (typeof LOG_EVENTS)[E][number];

/**
 * Why a read-cache file was dropped or cleaned (read-cache-discarded `reason`); unreadable = the
 * file could not be checked, read or deleted, so only that source is skipped.
 */
export type DiscardReason =
  | 'version-mismatch'
  | 'invalid'
  | 'path-mismatch'
  | 'cache-too-large'
  | 'orphan'
  | 'temp'
  | 'unreadable';

/** One log object of the table: the event name and exactly its fields. */
export function logLine<E extends LogEvent>(
  event: E,
  fields: { readonly [K in FieldOf<E>]: string | number | null },
): { readonly event: E } & { readonly [K in FieldOf<E>]: string | number | null } {
  return { event, ...fields };
}

/** An error line of the table: the event name and the error's name, code and kind only. */
export function errorLine<
  E extends 'reread-error' | 'unhandled-rejection' | 'uncaught-exception' | 'server-start-failed',
>(
  event: E,
  error: unknown,
): {
  readonly event: E;
  readonly name: string | null;
  readonly code: string | null;
  readonly kind: string;
} {
  return { event, ...errorFields(error) };
}
