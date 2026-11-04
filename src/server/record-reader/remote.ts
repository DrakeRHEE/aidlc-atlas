// Project remote address (BR2.1, BR2.2, BR2.8, NFR2.8).
// Order: atlas-workspace.json marker -> the root's own .git/config origin -> none.
// No Git program is ever run: .git/config is read as plain text, so repository settings
// such as core.fsmonitor, hooks or aliases can never execute.
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { addIssue, isOutsideRoot, readInsideRoot, type SourceContext } from './context.ts';
import { isNotFound } from './safe-fs.ts';
import type { RemoteSource } from './types.ts';

export const MARKER_FILE = 'atlas-workspace.json';
const MAX_REMOTE_LENGTH = 2048;
const MAX_DISPLAY_NAME_LENGTH = 100;

export interface RemoteInfo {
  readonly remote: string | null;
  readonly remoteSource: RemoteSource;
  readonly markerDisplayName: string | null;
}

const URL_REMOTE = /^(?:https?|ssh):\/\/(?:[^/]*@)?[^/:@\s]+(?::\d*)?(?:\/\S*)?$/i;
const SCP_REMOTE = /^(?:[^@/:\s]+@)?([^/:@\s]{2,}):(?!\/\/)\S+$/;

/** True for the remote forms BR2.3 accepts: https, http, ssh URLs and scp-style user@host:path. */
export function isAcceptedRemoteFormat(remote: string): boolean {
  return URL_REMOTE.test(remote) || SCP_REMOTE.test(remote);
}

/** BR2.8: removes user info (user, password, token) from a remote address. */
export function stripUserInfo(remote: string): string {
  const trimmed = remote.trim();
  const scheme = /^([a-z][a-z0-9+.-]*:\/\/)([^/]*@)/i.exec(trimmed);
  if (scheme) return scheme[1] + trimmed.slice(scheme[0].length);
  if (!trimmed.includes('://')) return trimmed.replace(/^[^@/:\s]+@(?=[^/:\s]+:)/, '');
  return trimmed;
}

type MarkerParse =
  | { readonly ok: true; readonly remote: string; readonly displayName: string | null }
  | { readonly ok: false };

/** BR2.2: validates atlas-workspace.json; anything malformed is rejected as a whole. */
export function parseMarker(text: string): MarkerParse {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false };
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return { ok: false };
  const marker = value as Record<string, unknown>;
  if (marker.schemaVersion !== 1) return { ok: false };
  const remote = marker.remote;
  if (typeof remote !== 'string' || remote.length > MAX_REMOTE_LENGTH) return { ok: false };
  if (!isAcceptedRemoteFormat(remote.trim())) return { ok: false };
  const displayName = marker.displayName;
  if (displayName !== undefined) {
    if (typeof displayName !== 'string' || displayName.length > MAX_DISPLAY_NAME_LENGTH) {
      return { ok: false };
    }
  }
  const name =
    typeof displayName === 'string' && displayName.trim() !== '' ? displayName.trim() : null;
  return { ok: true, remote: stripUserInfo(remote), displayName: name };
}

/** Extracts `url` from the [remote "origin"] section of a Git config file's text. */
export function parseGitConfigOriginUrl(text: string): string | null {
  let inOrigin = false;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('[')) {
      inOrigin = /^\[\s*remote\s+"origin"\s*\]$/i.test(line);
      continue;
    }
    if (!inOrigin) continue;
    const match = /^url\s*=\s*(.*)$/i.exec(line);
    if (!match) continue;
    const value = (match[1] ?? '').replace(/^"(.*)"$/, '$1').trim();
    return value === '' ? null : value;
  }
  return null;
}

async function readTextOrNull(ctx: SourceContext, path: string): Promise<string | null> {
  try {
    return await ctx.fs.readFile(path);
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
}

const resolveFrom = (base: string, target: string): string =>
  isAbsolute(target) ? target : resolve(base, target);

/**
 * NFR2.8: finds the config file of the Git repository whose top level is the workspace root.
 * A .git folder is used directly; a .git file (worktree) is followed through gitdir and
 * commondir. Only a final folder literally named .git qualifies, so submodules and parent
 * repositories are never used.
 */
async function findGitConfigPath(ctx: SourceContext): Promise<string | null> {
  const dotGit = join(ctx.root, '.git');
  let info;
  try {
    info = await ctx.fs.stat(dotGit);
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
  let gitDir = dotGit;
  if (info.isFile) {
    const first = (await ctx.fs.readFile(dotGit)).split(/\r?\n/, 1)[0] ?? '';
    const match = /^gitdir:\s*(.+)$/.exec(first.trim());
    if (!match?.[1]) return null;
    gitDir = resolveFrom(ctx.root, match[1].trim());
    const common = await readTextOrNull(ctx, join(gitDir, 'commondir'));
    if (common !== null && common.trim() !== '') gitDir = resolveFrom(gitDir, common.trim());
  } else if (!info.isDirectory) {
    return null;
  }
  const real = await ctx.fs.realpath(gitDir);
  if (basename(real) !== '.git') return null;
  return join(real, 'config');
}

async function readGitOrigin(ctx: SourceContext): Promise<string | null> {
  try {
    const configPath = await findGitConfigPath(ctx);
    if (configPath === null || basename(dirname(configPath)) !== '.git') return null;
    const text = await readTextOrNull(ctx, configPath);
    return text === null ? null : parseGitConfigOriginUrl(text);
  } catch (err) {
    // A Git folder we cannot follow means "no remote" (NFR2.8); unreadable files and
    // broken links are expected here, so they do not fail the whole source.
    if (isNotFound(err) || (err as { code?: unknown }).code === 'EACCES') return null;
    throw err;
  }
}

/** BR2.1: marker first, then the root's own Git origin, else none. */
export async function readRemote(ctx: SourceContext): Promise<RemoteInfo> {
  let markerText: string | null;
  try {
    markerText = await readInsideRoot(ctx, join(ctx.root, MARKER_FILE));
  } catch (err) {
    if (!isNotFound(err) && !isOutsideRoot(err)) throw err;
    // A marker that is a symbolic link pointing outside the workspace is not trusted.
    if (isOutsideRoot(err)) addIssue(ctx, MARKER_FILE, 'invalid-marker');
    markerText = null;
  }
  if (markerText !== null) {
    const marker = parseMarker(markerText);
    if (marker.ok) {
      return {
        remote: marker.remote,
        remoteSource: 'marker',
        markerDisplayName: marker.displayName,
      };
    }
    addIssue(ctx, MARKER_FILE, 'invalid-marker');
  }
  const origin = await readGitOrigin(ctx);
  if (origin !== null) {
    return { remote: stripUserInfo(origin), remoteSource: 'git', markerDisplayName: null };
  }
  return { remote: null, remoteSource: 'none', markerDisplayName: null };
}
