// C3 sources, settings and re-read shapes (contract-summary.md C3, U2 functional design).
// Additions to C3 made by U2 (additive changes): rejection reason `invalid-path`, the 200
// answer for a repeated registration, `role: null`, and the display-only fields marked below.
import type { DataMode, SourceFailureReason } from './common.ts';

export type RegisteredSourceKind = 'local' | 'git-hosting';
export type SourceRole = 'primary' | 'standby';
export type SourceStatus = 'ok' | 'failed' | 'not-read-yet';
export type Language = 'ko' | 'en';
export type Theme = 'light' | 'dark';

/** Pattern of a token environment variable name (C3, NFR2.9). */
export const TOKEN_ENV_VAR_PATTERN = /^AIDLC_ATLAS_[A-Z0-9_]+$/;
/** Pattern of a registered source id: kind prefix + 12 hex digits (entities.md). */
export const SOURCE_ID_PATTERN = /^(?:local|git)-[0-9a-f]{12}$/;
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
}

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
