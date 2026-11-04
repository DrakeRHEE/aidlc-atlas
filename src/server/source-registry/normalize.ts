// Project keys from remote addresses (BR2.3, ADR-005). Pure functions, no I/O.
// Accepted remotes: https://host/path, http://host/path, ssh://[user@]host[:port]/path and
// scp-style [user@]host:path. Normalized key = lower-case host + '/' + path, with scheme,
// user info and port removed and a trailing '.git' or '/' dropped. Path case is kept.
// Remotes without a host (local paths, file://) count as "no remote": key = 'path:' + real path.

export interface ParsedRemote {
  readonly host: string;
  /** Path segments without leading or trailing slashes, case kept. */
  readonly path: string;
}

const URL_FORM = /^(?:https?|ssh):\/\/(?:[^/]*@)?([^/:@\s]+)(?::\d*)?(\/\S*)?$/i;
// Host must be two or more characters so Windows drive paths (C:\x) are not mistaken for it.
const SCP_FORM = /^(?:[^@/:\s]+@)?([^/:@\s]{2,}):(?!\/\/)(\S+)$/;

function cleanPath(raw: string): string {
  let path = raw.replace(/^\/+/, '').replace(/\/+$/, '');
  if (path.toLowerCase().endsWith('.git')) path = path.slice(0, -4);
  return path.replace(/\/+$/, '');
}

/** Parses an accepted remote address; null for anything without a host and a path. */
export function parseRemote(remote: string): ParsedRemote | null {
  const text = remote.trim();
  const match = URL_FORM.exec(text) ?? SCP_FORM.exec(text);
  if (!match?.[1]) return null;
  const path = cleanPath(match[2] ?? '');
  if (path === '') return null;
  return { host: match[1].toLowerCase(), path };
}

/** The normalized host/path key for a remote, or null when it has no host. */
export function normalizeRemote(remote: string): string | null {
  const parsed = parseRemote(remote);
  return parsed ? `${parsed.host}/${parsed.path}` : null;
}

export const PATH_KEY_PREFIX = 'path:';

/** BR2.3: the project key of a workspace. */
export function projectKeyFor(remote: string | null, realRootPath: string): string {
  const normalized = remote === null ? null : normalizeRemote(remote);
  if (normalized !== null) return normalized;
  const trimmed = realRootPath.length > 1 ? realRootPath.replace(/[/\\]+$/, '') : realRootPath;
  return PATH_KEY_PREFIX + trimmed;
}
