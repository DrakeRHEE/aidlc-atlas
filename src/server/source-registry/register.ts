// Source registration (BR8.1-BR8.3, BR8.5, BR8.6, NFR2.12). Registering never contacts a
// Git host; connecting happens at re-read time.
import { createHash } from 'node:crypto';
import { realpath, stat } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import {
  MAX_LOCATION_LENGTH,
  TOKEN_ENV_VAR_PATTERN,
  type FieldReason,
  type RegisteredSourceKind,
  type SourceRejectReason,
  type SourceRole,
} from '../../shared/contracts/index.ts';
import type { SourceInput, SourceKind } from '../record-reader/index.ts';

export interface RegistrationInput {
  readonly kind: RegisteredSourceKind;
  readonly location: string;
  readonly tokenEnvVar?: string | null;
}

export interface ValidRegistration {
  readonly sourceId: string;
  readonly kind: RegisteredSourceKind;
  /** Local: real path. Git hosting: normalized https address. */
  readonly location: string;
  readonly tokenEnvVar: string | null;
}

export type Validation =
  | { readonly ok: true; readonly registration: ValidRegistration }
  | { readonly ok: false; readonly reason: SourceRejectReason; readonly fields: FieldReason[] };

const reject = (reason: SourceRejectReason, field: string): Validation => ({
  ok: false,
  reason,
  fields: [{ field, reason }],
});

/** 'local-' / 'git-' + the first 12 hex digits of SHA-256(kind + normalized location). */
export function sourceIdFor(kind: RegisteredSourceKind, location: string): string {
  const digest = createHash('sha256').update(`${kind}\n${location}`).digest('hex').slice(0, 12);
  return `${kind === 'local' ? 'local' : 'git'}-${digest}`;
}

/** BR8.2: https only, no user info, query or fragment; host lower-cased, trailing slash dropped. */
export function normalizeGitUrl(location: string): string | null {
  if (location.length > MAX_LOCATION_LENGTH || /[\s\0]/.test(location)) return null;
  let url: URL;
  try {
    url = new URL(location);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  if (url.search || url.hash || location.includes('?') || location.includes('#')) return null;
  if (url.pathname === '/' || url.pathname === '') return null;
  return `https://${url.host.toLowerCase()}${url.pathname.replace(/\/+$/, '')}`;
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch (err) {
    const code = (err as { code?: unknown }).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return false;
    throw err;
  }
}

/** BR8.1, BR8.2: checks a registration; local folders must exist and hold aidlc/spaces/. */
export async function validateRegistration(input: RegistrationInput): Promise<Validation> {
  const token =
    input.tokenEnvVar === undefined || input.tokenEnvVar === '' ? null : input.tokenEnvVar;
  if (input.kind === 'local') {
    const path = input.location;
    if (!isAbsolute(path) || path.length > MAX_LOCATION_LENGTH || path.includes('\0')) {
      return reject('invalid-path', 'location');
    }
    if (!(await isDirectory(path))) return reject('not-found', 'location');
    if (!(await isDirectory(join(path, 'aidlc', 'spaces'))))
      return reject('no-aidlc-records', 'location');
    const real = await realpath(path);
    return {
      ok: true,
      registration: {
        sourceId: sourceIdFor('local', real),
        kind: 'local',
        location: real,
        tokenEnvVar: null,
      },
    };
  }
  const url = normalizeGitUrl(input.location);
  if (url === null) return reject('invalid-url', 'location');
  if (token !== null && !TOKEN_ENV_VAR_PATTERN.test(token))
    return reject('invalid-token-var', 'tokenEnvVar');
  return {
    ok: true,
    registration: {
      sourceId: sourceIdFor('git-hosting', url),
      kind: 'git-hosting',
      location: url,
      tokenEnvVar: token,
    },
  };
}

export interface RoleCandidate {
  readonly sourceId: string;
  readonly kind: SourceKind;
  readonly registeredAt?: string | undefined;
  readonly projectKey: string | null;
  /** True when the source produced records this read. */
  readonly ok: boolean;
}

const kindRank = (kind: SourceKind): number => (kind === 'git-hosting' ? 1 : 0);

/**
 * BR8.6: per project key, the first ok source by priority (local before Git hosting, then
 * earlier registration, then list order) is primary; other ok sources are standby; failed
 * or unread sources have no role. A failed primary therefore promotes the next one.
 */
export function assignRoles(candidates: readonly RoleCandidate[]): Map<string, SourceRole | null> {
  const roles = new Map<string, SourceRole | null>();
  const ordered = candidates
    .map((c, index) => ({ c, index }))
    .sort(
      (a, b) =>
        kindRank(a.c.kind) - kindRank(b.c.kind) ||
        (a.c.registeredAt ?? '').localeCompare(b.c.registeredAt ?? '') ||
        a.index - b.index,
    );
  const taken = new Set<string>();
  for (const { c } of ordered) {
    if (!c.ok || c.projectKey === null) {
      roles.set(c.sourceId, null);
      continue;
    }
    roles.set(c.sourceId, taken.has(c.projectKey) ? 'standby' : 'primary');
    taken.add(c.projectKey);
  }
  return roles;
}

export interface ActiveRegistration {
  readonly sourceId: string;
  readonly kind: RegisteredSourceKind;
  readonly location: string;
  readonly registeredAt: string;
}

/**
 * BR8.5: the sources one read uses. demo -> the demo sources only; real -> the registered
 * ones (Git hosting sources are read from their clone folder under repos/).
 */
export function activeSources(
  mode: 'demo' | 'real',
  demo: readonly SourceInput[],
  registered: readonly ActiveRegistration[],
  cloneDirOf: (sourceId: string) => string,
): SourceInput[] {
  if (mode === 'demo') return [...demo];
  return registered.map((r) => ({
    sourceId: r.sourceId,
    kind: r.kind,
    location: r.kind === 'local' ? r.location : cloneDirOf(r.sourceId),
    registeredAt: r.registeredAt,
  }));
}
