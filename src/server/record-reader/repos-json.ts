// repos.json bundles at the workspace root (BR17.1, BR17.2, NFR2.21, NFR5.5, NFR11.4).
// - <root>/repos.json is JSONC: comments are blanked by one linear pass (a small state
//   machine, no regular expressions); an unclosed comment or string makes the file broken.
// - Size limits: repos.json 1 MB and 1,000 entries, each repository's .git/config 256 KB.
//   Over a limit, a broken file or a wrong shape counts one ReadIssue(unreadable-file) and the
//   workspace is read as if there were no bundle.
// - Each entry's name must be one path segment (U1 BR1.8); unsafe names are skipped with a
//   ReadIssue(unsafe-path). The address is the entry's url, else the origin of
//   <root>/<name>/.git/config read as plain text (Git never runs, so core.fsmonitor, hooks and
//   aliases cannot execute). User info is removed at once (BR2.8); addresses are not
//   normalized here (OrgDirectory does that, U1 BR2.4).
import { join } from 'node:path';
import { addIssue, isOutsideRoot, readInsideRoot, type SourceContext } from './context.ts';
import { isSafeSegment } from './intents.ts';
import { parseGitConfigOriginUrl, stripUserInfo } from './remote.ts';
import { isNotFound } from './safe-fs.ts';

export const REPOS_FILE = 'repos.json';
export const MAX_REPOS_FILE_BYTES = 1024 * 1024;
export const MAX_REPOS_ENTRIES = 1000;
export const MAX_GIT_CONFIG_BYTES = 256 * 1024;
const MAX_URL_LENGTH = 2048;

type ScanState = 'code' | 'string' | 'escape' | 'line-comment' | 'block-comment';

const QUOTE = 0x22;
const BACKSLASH = 0x5c;
const SLASH = 0x2f;
const STAR = 0x2a;

/**
 * Replaces // and /* *\/ comments with a space (a block comment keeps its newlines), leaving
 * string contents alone. Returns null when the text ends inside a string or a block comment.
 * One pass over the text, O(n); code between comments is copied as slices.
 */
export function stripJsonComments(text: string): string | null {
  let out = '';
  let state: ScanState = 'code';
  let segmentStart = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i);
    switch (state) {
      case 'code':
        if (ch === QUOTE) state = 'string';
        else if (ch === SLASH && text.charCodeAt(i + 1) === SLASH) {
          out += text.slice(segmentStart, i);
          state = 'line-comment';
          i += 1;
        } else if (ch === SLASH && text.charCodeAt(i + 1) === STAR) {
          out += text.slice(segmentStart, i);
          state = 'block-comment';
          i += 1;
        }
        break;
      case 'string':
        if (ch === BACKSLASH) state = 'escape';
        else if (ch === QUOTE) state = 'code';
        break;
      case 'escape':
        state = 'string';
        break;
      // Comment bodies are skipped with indexOf (native, still one linear pass, no regular
      // expressions) so a 5 MB comment stays fast under coverage instrumentation too.
      case 'line-comment': {
        const newline = text.indexOf('\n', i);
        if (newline === -1) {
          i = text.length;
          break;
        }
        out += ' ';
        segmentStart = newline; // the newline itself is copied with the next code segment
        state = 'code';
        i = newline;
        break;
      }
      case 'block-comment': {
        const close = text.indexOf('*/', i);
        const end = close === -1 ? text.length : close;
        for (let nl = text.indexOf('\n', i); nl !== -1 && nl < end; nl = text.indexOf('\n', nl + 1))
          out += '\n';
        if (close === -1) {
          i = text.length;
          break;
        }
        out += ' ';
        i = close + 1;
        segmentStart = close + 2;
        state = 'code';
        break;
      }
    }
  }
  if (state === 'string' || state === 'escape' || state === 'block-comment') return null;
  if (state === 'code') out += text.slice(segmentStart);
  return out;
}

export interface RepoEntry {
  readonly name: string;
  readonly url: string | null;
}

/** BR17.1 shape: { org?: string, repos: [{ name, url?, branch? }] }; null when broken. */
export function parseRepoBundle(text: string): RepoEntry[] | null {
  const json = stripJsonComments(text);
  if (json === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const bundle = value as Record<string, unknown>;
  if (bundle.org !== undefined && typeof bundle.org !== 'string') return null;
  if (!Array.isArray(bundle.repos) || bundle.repos.length > MAX_REPOS_ENTRIES) return null;
  const entries: RepoEntry[] = [];
  for (const item of bundle.repos as unknown[]) {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) return null;
    const repo = item as Record<string, unknown>;
    if (typeof repo.name !== 'string') return null;
    if (repo.url !== undefined && typeof repo.url !== 'string') return null;
    if (repo.branch !== undefined && typeof repo.branch !== 'string') return null;
    const url = typeof repo.url === 'string' ? repo.url.trim() : '';
    entries.push({ name: repo.name, url: url === '' ? null : url });
  }
  return entries;
}

async function statSize(ctx: SourceContext, path: string): Promise<number | null> {
  try {
    const info = await ctx.fs.stat(path);
    return info.isFile ? info.size : null;
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
}

/** Reads a small file inside the root; null when it is missing, too big, or points outside. */
async function readLimited(
  ctx: SourceContext,
  relative: string,
  maxBytes: number,
): Promise<string | null> {
  const path = join(ctx.root, relative);
  const size = await statSize(ctx, path);
  if (size === null) return null;
  if (size > maxBytes) {
    addIssue(ctx, relative, 'unreadable-file');
    return null;
  }
  try {
    return await readInsideRoot(ctx, path);
  } catch (err) {
    if (isNotFound(err)) return null;
    if (isOutsideRoot(err)) {
      addIssue(ctx, relative, 'unsafe-path');
      return null;
    }
    if ((err as { code?: unknown }).code === 'EACCES') {
      addIssue(ctx, relative, 'unreadable-file');
      return null;
    }
    throw err;
  }
}

async function addressOf(ctx: SourceContext, entry: RepoEntry): Promise<string | null> {
  if (entry.url !== null) {
    return entry.url.length > MAX_URL_LENGTH ? null : stripUserInfo(entry.url);
  }
  const config = await readLimited(ctx, `${entry.name}/.git/config`, MAX_GIT_CONFIG_BYTES);
  if (config === null) return null;
  const origin = parseGitConfigOriginUrl(config);
  return origin === null || origin.length > MAX_URL_LENGTH ? null : stripUserInfo(origin);
}

/**
 * BR17.1: repository addresses of the workspace's repos.json bundle in file order, without
 * entries that have no address. An empty list when there is no repos.json.
 */
export async function readRepoBundle(ctx: SourceContext): Promise<string[]> {
  const text = await readLimited(ctx, REPOS_FILE, MAX_REPOS_FILE_BYTES);
  if (text === null) return [];
  const entries = parseRepoBundle(text);
  if (entries === null) {
    addIssue(ctx, REPOS_FILE, 'unreadable-file');
    return [];
  }
  const addresses: string[] = [];
  for (const entry of entries) {
    if (!isSafeSegment(entry.name)) {
      addIssue(ctx, REPOS_FILE, 'unsafe-path');
      continue;
    }
    const address = await addressOf(ctx, entry);
    if (address !== null) addresses.push(address);
  }
  return addresses;
}
