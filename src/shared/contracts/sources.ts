// C3 sources, settings and re-read shapes (contract-summary.md C3, U2 functional design).
// Additions to C3 made by U2 (additive changes): rejection reason `invalid-path`, the 200
// answer for a repeated registration, `role: null`, and the display-only fields marked below.
import type { DataMode, SourceFailureReason } from './common.ts';

/** U15 (C31) adds plugin-folder: a folder of AI-DLC plugins (never a workspace). */
export type RegisteredSourceKind = 'local' | 'git-hosting' | 'plugin-folder';
export type SourceRole = 'primary' | 'standby';
/** U31 (C57, BR311.8) adds reading: still being read, or shown from the read cache. */
export type SourceStatus = 'ok' | 'failed' | 'not-read-yet' | 'reading';

/** U31 (C57, BR314.1): one record file over 64 MiB that the automatic read left out. */
export interface LargeFile {
  /** Relative to the source root, POSIX separators. */
  readonly relPath: string;
  readonly size: number;
}
export type Language = 'ko' | 'en';
export type Theme = 'light' | 'dark';

/** Pattern of a token environment variable name (C3, NFR2.9). */
export const TOKEN_ENV_VAR_PATTERN = /^AIDLC_ATLAS_[A-Z0-9_]+$/;
/** Pattern of a registered source id: kind prefix + 12 hex digits (entities.md; U15 C31 plugin). */
export const SOURCE_ID_PATTERN = /^(?:local|git|plugin)-[0-9a-f]{12}$/;
export const MAX_LOCATION_LENGTH = 2048;
export const MIN_AUTO_INTERVAL_MINUTES = 1;
export const MAX_AUTO_INTERVAL_MINUTES = 1440;
/** NFR1.17: registering more sources than this shows a warning (registration still works). */
export const SOURCE_WARNING_THRESHOLD = 20;

export interface Source {
  readonly sourceId: string;
  readonly kind: RegisteredSourceKind;
  readonly location: string;
  /** Name of the environment variable holding the token, never the token itself. */
  readonly tokenEnvVar: string | null;
  readonly projectKey: string | null;
  readonly role: SourceRole | null;
  readonly status: SourceStatus;
  /**
   * For a failed source, why it failed. For an `ok` Git hosting source read from its previous
   * clone, why the last sync failed (the screen then shows "not up to date", BR12.2).
   */
  readonly failureReason: SourceFailureReason | null;
  /** Added by U2: the sentence that tells failures with the same reason apart (NFR2.13). */
  readonly failureMessage: string | null;
  readonly lastReadAt: string | null;
  /** Added by U2: when the source was registered (UTC ISO 8601). */
  readonly registeredAt: string;
  /**
   * Added by U15 (C31, BR113.2): true on the read-only sample plugin folder row of demo mode
   * (never saved, cannot be removed). Absent on registered sources.
   */
  readonly sample?: boolean;
  /** U31 (C57, BR314.3): files left out for their size; absent when there are none. */
  readonly largeFiles?: readonly LargeFile[];
}

/** Required Source field names in answer order (C3, C31 contract tests). */
export const SOURCE_REQUIRED_FIELDS = [
  'sourceId',
  'kind',
  'location',
  'tokenEnvVar',
  'projectKey',
  'role',
  'status',
  'failureReason',
  'failureMessage',
  'lastReadAt',
  'registeredAt',
] as const;

export interface Settings {
  readonly language: Language;
  readonly theme: Theme;
  readonly dataMode: DataMode;
  readonly autoIntervalMinutes: number;
}

export interface RegisterSourceRequest {
  readonly kind: RegisteredSourceKind;
  readonly location: string;
  readonly tokenEnvVar?: string;
}

/** details.reason of a 400 answer to POST /sources. */
export type SourceRejectReason =
  'invalid-path' | 'not-found' | 'no-aidlc-records' | 'invalid-url' | 'invalid-token-var';

/** details.fields entry of a 400 answer (field-level reasons for the form). */
export interface FieldReason {
  readonly field: string;
  readonly reason: string;
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'ko',
  theme: 'light',
  dataMode: 'demo',
  autoIntervalMinutes: 5,
};
