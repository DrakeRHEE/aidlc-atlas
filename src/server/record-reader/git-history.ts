// Git history of a workspace (BR12.1, BR12.5, BR12.6, NFR1.20, NFR1.21, NFR2.14, NFR2.15, NFR5.2).
// - isomorphic-git only (no git program, so no hook, core.fsmonitor or alias ever runs).
// - The fs handed to the library only reads; every write function throws ReadOnlyFsError,
//   and every call first checks the abort signal (5 s budget per source), throwing
//   GitReadAborted so a slow history read really stops instead of running on in the background.
// - One pass over the history per source collects the first commit of every target file and
//   the commits that changed each version stamp file (no per-file `log`).
// - Cache per source: found authors are kept for good; null results are checked again only
//   when HEAD moves (from the old HEAD when it is an ancestor, else a full pass).
import git from 'isomorphic-git';
import { posix } from 'node:path';
import type {
  CommitAuthor,
  GitLookupReason,
  StampHistoryEntry,
} from '../../shared/contracts/index.ts';
import { gitReadOps, isNotFound } from './safe-fs.ts';

export const GIT_BUDGET_MS = 5_000;

export class ReadOnlyFsError extends Error {
  readonly code = 'EROFS';
  constructor(op: string) {
    super(`read-only Git access: ${op} is not allowed`);
    this.name = 'ReadOnlyFsError';
  }
}

export class GitReadAborted extends Error {
  constructor() {
    super('Git history reading stopped (time budget or stop signal)');
    this.name = 'GitReadAborted';
  }
}

export interface GitFsOptions {
  /** Called at the start of every fs call with the operation name (tests count calls). */
  readonly onCall?: (op: string, path: unknown) => void;
  /** Read operations to use instead of the real ones (tests: slow fs). */
  readonly ops?: Partial<typeof gitReadOps>;
}

const WRITE_OPS = ['writeFile', 'mkdir', 'rmdir', 'unlink', 'rename', 'symlink', 'chmod', 'rm'];

/** NFR5.2 / NFR2.15: the fs isomorphic-git gets for a local repository. */
export function createReadOnlyGitFs(signal: AbortSignal, options: GitFsOptions = {}) {
  const ops = { ...gitReadOps, ...options.ops };
  const guard =
    <A extends unknown[], R>(name: string, fn: (...args: A) => Promise<R>) =>
    async (...args: A): Promise<R> => {
      options.onCall?.(name, args[0]);
      if (signal.aborted) throw new GitReadAborted();
      return fn(...args);
    };
  const refuse = (op: string) => async (): Promise<never> => {
    options.onCall?.(op, undefined);
    throw new ReadOnlyFsError(op);
  };
  const promises = {
    readFile: guard('readFile', (p: string, o?: { encoding?: BufferEncoding }) =>
      ops.readFile(p, o),
    ),
    readdir: guard('readdir', (p: string) => ops.readdir(p)),
    stat: guard('stat', (p: string) => ops.stat(p)),
    lstat: guard('lstat', (p: string) => ops.lstat(p)),
    readlink: guard('readlink', (p: string) => ops.readlink(p)),
    ...(Object.fromEntries(WRITE_OPS.map((op) => [op, refuse(op)])) as Record<
      'writeFile' | 'mkdir' | 'rmdir' | 'unlink' | 'rename' | 'symlink' | 'chmod' | 'rm',
      () => Promise<never>
    >),
  };
  return { promises };
}

export type ReadOnlyGitFs = ReturnType<typeof createReadOnlyGitFs>;

export interface AuthorResult {
  readonly author: CommitAuthor | null;
  readonly reason?: GitLookupReason;
}

export interface GitHistoryCache {
  readonly head: string | null;
  readonly authors: ReadonlyMap<string, AuthorResult>;
  readonly stamps: ReadonlyMap<string, readonly StampHistoryEntry[]>;
}

export type GitHistoryResult = GitHistoryCache;

export interface GitHistoryOptions {
  readonly root: string;
  /** Workspace-relative POSIX paths whose first commit author is wanted. */
  readonly targets: readonly string[];
  /** Workspace-relative stamp files whose change history is wanted. */
  readonly stampPaths: readonly string[];
  readonly cache?: GitHistoryCache;
  readonly budgetMs?: number;
  readonly signal?: AbortSignal;
  readonly fs?: GitFsOptions;
}

interface TreeEntry {
  readonly oid: string;
  readonly type: string;
}

interface CommitInfo {
  readonly oid: string;
  readonly tree: string;
  readonly parents: readonly string[];
  readonly author: CommitAuthor;
  readonly time: number;
}

const allWith = (paths: readonly string[], reason: GitLookupReason): Map<string, AuthorResult> =>
  new Map(paths.map((p) => [p, { author: null, reason }]));

async function repoState(fs: ReturnType<typeof createReadOnlyGitFs>, root: string) {
  try {
    const info = await fs.promises.lstat!(posix.join(root, '.git'));
    const s = info as { isDirectory(): boolean; isFile(): boolean };
    if (s.isFile()) return 'worktree' as const;
    if (!s.isDirectory()) return 'no-git' as const;
  } catch (err) {
    if (isNotFound(err)) return 'no-git' as const;
    throw err;
  }
  try {
    await fs.promises.stat!(posix.join(root, '.git', 'shallow'));
    return 'shallow' as const;
  } catch (err) {
    if (isNotFound(err)) return 'ok' as const;
    throw err;
  }
}

/** Reads the first-commit authors and stamp histories of one workspace. Never throws. */
export async function readGitHistory(options: GitHistoryOptions): Promise<GitHistoryResult> {
  const budget = new AbortController();
  const timer = setTimeout(() => budget.abort(), options.budgetMs ?? GIT_BUDGET_MS);
  const signal = options.signal ? AbortSignal.any([budget.signal, options.signal]) : budget.signal;
  const fs = createReadOnlyGitFs(signal, options.fs);
  const { targets, stampPaths, cache } = options;
  const dir = options.root;
  const cacheObj = {};
  let head: string | null = cache?.head ?? null;
  try {
    const state = await repoState(fs, dir);
    if (state !== 'ok') return { head: null, authors: allWith(targets, state), stamps: new Map() };
    head = await git.resolveRef({ fs, dir, ref: 'HEAD' });
    const known = new Map<string, AuthorResult>();
    const needed: string[] = [];
    for (const path of targets) {
      const hit = cache?.authors.get(path);
      if (hit?.author || (hit && cache?.head === head)) known.set(path, hit);
      else needed.push(path);
    }
    const stampsChanged = cache?.head !== head || stampPaths.some((p) => !cache?.stamps.has(p));
    if (needed.length === 0 && !stampsChanged) {
      return { head, authors: known, stamps: cache!.stamps };
    }
    const incremental =
      cache?.head != null &&
      needed.every((p) => cache.authors.get(p)?.reason === 'not-committed') &&
      stampPaths.every((p) => cache.stamps.has(p)) &&
      (await git.isDescendent({
        fs,
        dir,
        oid: head,
        ancestor: cache.head,
        depth: -1,
        cache: cacheObj,
      }));
    const stopAt = incremental ? cache!.head : null;
    const walk = await walkHistory(fs, dir, head, stopAt, needed, stampPaths, cacheObj);
    for (const path of needed) {
      const author = walk.authors.get(path);
      known.set(path, author ? { author } : { author: null, reason: 'not-committed' });
    }
    const stamps = new Map<string, readonly StampHistoryEntry[]>();
    for (const path of stampPaths) {
      const older = incremental ? (cache?.stamps.get(path) ?? []) : [];
      stamps.set(path, [...older, ...(walk.stamps.get(path) ?? [])]);
    }
    return { head, authors: known, stamps };
  } catch (err) {
    const reason: GitLookupReason =
      signal.aborted || err instanceof GitReadAborted ? 'git-timeout' : 'git-unreadable';
    const authors = new Map<string, AuthorResult>();
    for (const path of targets) {
      const hit = cache?.authors.get(path);
      authors.set(path, hit?.author ? hit : { author: null, reason });
    }
    // A failed lookup is not cached as a final answer: keep the old head so it runs again.
    return { head: cache?.head ?? null, authors, stamps: cache?.stamps ?? new Map() };
  } finally {
    clearTimeout(timer);
  }
}

async function walkHistory(
  fs: ReturnType<typeof createReadOnlyGitFs>,
  dir: string,
  head: string,
  stopAt: string | null,
  paths: readonly string[],
  stampPaths: readonly string[],
  cacheObj: object,
) {
  const commits = new Map<string, CommitInfo>();
  const order: string[] = [];
  const queue = [head];
  const readInfo = async (oid: string): Promise<CommitInfo> => {
    const known = commits.get(oid);
    if (known) return known;
    const { commit } = await git.readCommit({ fs, dir, oid, cache: cacheObj });
    return {
      oid,
      tree: commit.tree,
      parents: commit.parent,
      author: { name: commit.author.name, email: commit.author.email },
      time: commit.committer.timestamp,
    };
  };
  while (queue.length > 0) {
    const oid = queue.shift()!;
    if (commits.has(oid) || oid === stopAt) continue;
    const info = await readInfo(oid);
    commits.set(oid, info);
    order.push(oid);
    queue.push(...info.parents);
  }
  const trees = new Map<string, Map<string, TreeEntry>>();
  const readTree = async (oid: string): Promise<Map<string, TreeEntry>> => {
    let entries = trees.get(oid);
    if (!entries) {
      const { tree } = await git.readTree({ fs, dir, oid, cache: cacheObj });
      entries = new Map(tree.map((e) => [e.path, { oid: e.oid, type: e.type }]));
      trees.set(oid, entries);
    }
    return entries;
  };
  const oidAt = async (treeOid: string, path: string): Promise<string | null> => {
    let current = treeOid;
    const parts = path.split('/');
    for (let i = 0; i < parts.length; i += 1) {
      const entry = (await readTree(current)).get(parts[i]!);
      if (!entry) return null;
      if (i === parts.length - 1) return entry.oid;
      if (entry.type !== 'tree') return null;
      current = entry.oid;
    }
    return null;
  };
  // Oldest first: committer time, then discovery order reversed (parents after children).
  const ascending = order
    .map((oid, index) => ({ info: commits.get(oid)!, index }))
    .sort((a, b) => a.info.time - b.info.time || b.index - a.index)
    .map((x) => x.info);
  const authors = new Map<string, CommitAuthor>();
  const stamps = new Map<string, StampHistoryEntry[]>();
  const wanted = new Set(paths);
  for (const info of ascending) {
    const parentOid = info.parents[0];
    const parentTree = parentOid ? (await readInfo(parentOid)).tree : null;
    for (const path of wanted) {
      const now = await oidAt(info.tree, path);
      if (now === null) continue;
      const before = parentTree ? await oidAt(parentTree, path) : null;
      if (now !== before) {
        authors.set(path, info.author);
        wanted.delete(path);
      }
    }
    for (const path of stampPaths) {
      const now = await oidAt(info.tree, path);
      if (now === null) continue;
      const before = parentTree ? await oidAt(parentTree, path) : null;
      if (now === before) continue;
      const { blob } = await git.readBlob({ fs, dir, oid: now, cache: cacheObj });
      const version = stampVersion(Buffer.from(blob).toString('utf8'));
      if (version === null) continue;
      const list = stamps.get(path) ?? [];
      list.push({
        commit: info.oid,
        committedAt: new Date(info.time * 1000).toISOString(),
        frameworkVersion: version,
      });
      stamps.set(path, list);
    }
  }
  return { authors, stamps };
}

/** frameworkVersion of an aidlc-stamp.json text, or null. */
export function stampVersion(text: string): string | null {
  try {
    const value = JSON.parse(text) as { frameworkVersion?: unknown };
    return typeof value.frameworkVersion === 'string' ? value.frameworkVersion : null;
  } catch {
    return null;
  }
}
