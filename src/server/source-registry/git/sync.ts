// Git hosting sync into the app data folder (BR12.2-BR12.4, NFR1.18, NFR5.3, NFR6.9, NFR6.21).
// - New clone: into repos/.tmp-<sourceId>-<random>/, then the completion marker, then rename
//   to repos/<sourceId>/. A failed or stopped clone removes its .tmp-* folder at once.
// - Fetch: only into a clone that has the marker. The writable fs removes the marker right
//   before the first write, so failures during the network phase leave the previous clone
//   usable ("not up to date"). After fetch + checkout of the remote default branch the marker
//   is written again. A clone without the marker is never read; the next sync clones anew.
// - Every fs call checks the sync's stop signal (no data 30 s, total 5 min, local work 2 min,
//   mode change, removal) and throws GitSyncAborted, so a stopped sync stops writing.
// - One sync (or removal) per source at a time (lock), at most 3 syncs at once (limiter).
// - Tokens: read only inside onAuth from process.env[tokenEnvVar]; sent as Basic auth by the
//   library; never written anywhere. onAuthFailure cancels (auth-failed), no retries.
import { randomBytes } from 'node:crypto';
import * as nodeFs from 'node:fs/promises';
import { mkdir, readdir, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import git from 'isomorphic-git';
import { SOURCE_ID_PATTERN, type SourceFailureReason } from '../../../shared/contracts/index.ts';
import { redactSecrets, secretValues } from '../../app-settings/secret-guard.ts';
import {
  createGitHttp,
  DEFAULT_MAX_BYTES,
  GitSyncFailure,
  IDLE_TIMEOUT_MS,
  SYNC_MESSAGES,
} from './http.ts';

export const MARKER = '.atlas-sync-ok';
export const TOTAL_TIMEOUT_MS = 5 * 60_000;
export const LOCAL_TIMEOUT_MS = 2 * 60_000;
export const MAX_PARALLEL_SYNCS = 3;

export const SYNC_RESULT_MESSAGES = {
  ...SYNC_MESSAGES,
  total: '전체 시간 초과(5분)',
  local: '로컬 처리 시간 초과(2분)',
  stopped: '중단됨',
  auth: '인증 실패',
} as const;

export class GitSyncAborted extends Error {
  constructor() {
    super('Git sync stopped');
    this.name = 'GitSyncAborted';
  }
}

/** A small semaphore: at most `max` tasks run at once, the rest wait in order. */
export function createLimiter(max: number) {
  let active = 0;
  const waiting: Array<() => void> = [];
  return async <T>(task: () => Promise<T>): Promise<T> => {
    if (active >= max) await new Promise<void>((resolve) => waiting.push(resolve));
    active += 1;
    try {
      return await task();
    } finally {
      active -= 1;
      waiting.shift()?.();
    }
  };
}

export interface GitSource {
  readonly sourceId: string;
  /** Registered https address (no user info). */
  readonly location: string;
  readonly tokenEnvVar: string | null;
}

export interface SyncResult {
  readonly sourceId: string;
  readonly result: 'clone' | 'fetch' | 'failed';
  readonly reason?: SourceFailureReason;
  readonly message?: string;
  readonly bytes: number;
  readonly durationMs: number;
  /** True when repos/<sourceId>/ holds a complete clone (marker present) to read. */
  readonly usable: boolean;
}

export interface SyncLogger {
  info(obj: object, msg: string): void;
  warn(obj: object, msg: string): void;
}

export interface GitSyncOptions {
  readonly dataDir: string;
  readonly logger: SyncLogger;
  readonly env?: NodeJS.ProcessEnv;
  readonly maxBytes?: number;
  readonly idleMs?: number;
  readonly totalMs?: number;
  readonly localMs?: number;
  readonly fetchImpl?: typeof fetch;
}

/** BR12.4: gitlab hosts use 'oauth2', others (github.com, GitHub Enterprise) 'x-access-token'. */
export function authUsername(location: string): string {
  return new URL(location).host.toLowerCase().includes('gitlab') ? 'oauth2' : 'x-access-token';
}

const exists = async (path: string): Promise<boolean> => {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
};

/** The fs isomorphic-git writes a clone with: stop checks on every call, first-write hook. */
function writableFs(signal: AbortSignal, onFirstWrite: () => Promise<void>) {
  let wrote = false;
  const check = (): void => {
    if (signal.aborted) throw new GitSyncAborted();
  };
  const beforeWrite = async (): Promise<void> => {
    check();
    if (!wrote) {
      wrote = true;
      await onFirstWrite();
    }
    check();
  };
  const read =
    <A extends unknown[], R>(fn: (...a: A) => Promise<R>) =>
    async (...args: A): Promise<R> => {
      check();
      return fn(...args);
    };
  const write =
    <A extends unknown[], R>(fn: (...a: A) => Promise<R>) =>
    async (...args: A): Promise<R> => {
      await beforeWrite();
      return fn(...args);
    };
  /** Writes that change nothing when the target is already there (mkdir) or gone (unlink). */
  const writeIf =
    <R>(
      changes: (path: string) => Promise<boolean>,
      fn: (path: string, ...rest: never[]) => Promise<R>,
    ) =>
    async (path: string, ...rest: never[]): Promise<R> => {
      check();
      if (await changes(path)) await beforeWrite();
      return fn(path, ...rest);
    };
  return {
    promises: {
      readFile: read(nodeFs.readFile as (...a: unknown[]) => Promise<unknown>),
      readdir: read(nodeFs.readdir as (...a: unknown[]) => Promise<unknown>),
      stat: read(nodeFs.stat as (...a: unknown[]) => Promise<unknown>),
      lstat: read(nodeFs.lstat as (...a: unknown[]) => Promise<unknown>),
      readlink: read(nodeFs.readlink as (...a: unknown[]) => Promise<unknown>),
      writeFile: write(nodeFs.writeFile as (...a: unknown[]) => Promise<unknown>),
      symlink: write(nodeFs.symlink as (...a: unknown[]) => Promise<unknown>),
      chmod: write(nodeFs.chmod as (...a: unknown[]) => Promise<unknown>),
      rmdir: write(nodeFs.rmdir as (...a: unknown[]) => Promise<unknown>),
      rm: write(nodeFs.rm as (...a: unknown[]) => Promise<unknown>),
      mkdir: writeIf(async (p) => !(await exists(p)), nodeFs.mkdir as never),
      unlink: writeIf(exists, nodeFs.unlink as never),
    },
  };
}

export interface GitSync {
  sync(source: GitSource, signal?: AbortSignal): Promise<SyncResult>;
  cloneDir(sourceId: string): string;
  /** True when the clone exists and is complete (marker present). */
  isUsable(sourceId: string): Promise<boolean>;
  /** Stops a running sync of this source (it will be removed). */
  abort(sourceId: string): void;
  /** BR8.4 / NFR5.3: deletes repos/<sourceId>/ (after any running sync of it ends). */
  removeClone(sourceId: string): Promise<void>;
  /** Removes repos/.tmp-* left by an earlier process (start-up). */
  cleanupTemp(): Promise<void>;
}

export function createGitSync(options: GitSyncOptions): GitSync {
  const repos = join(options.dataDir, 'repos');
  const env = options.env ?? process.env;
  const limit = createLimiter(MAX_PARALLEL_SYNCS);
  const locks = new Map<string, Promise<unknown>>();
  const running = new Map<string, AbortController>();
  // Syncs waiting on the lock or limiter, and the ones aborted before they started.
  const pending = new Map<string, number>();
  const cancelled = new Set<string>();
  const cloneDir = (id: string): string => join(repos, id);

  const withLock = <T>(id: string, task: () => Promise<T>): Promise<T> => {
    const previous = locks.get(id) ?? Promise.resolve();
    const next = previous.then(task, task);
    locks.set(
      id,
      next.catch(() => undefined),
    );
    return next;
  };

  const ensureRepos = async (): Promise<void> => {
    await mkdir(repos, { recursive: true, mode: 0o700 });
  };

  const removeTemps = async (id?: string): Promise<void> => {
    let names: string[];
    try {
      names = await readdir(repos);
    } catch {
      return;
    }
    const prefix = id ? `.tmp-${id}-` : '.tmp-';
    for (const name of names) {
      if (name.startsWith(prefix)) await rm(join(repos, name), { recursive: true, force: true });
    }
  };

  const syncOnce = async (
    source: GitSource,
    outer: AbortSignal | undefined,
  ): Promise<SyncResult> => {
    const started = performance.now();
    const stop = new AbortController();
    running.set(source.sourceId, stop);
    if (cancelled.delete(source.sourceId)) stop.abort();
    const total = AbortSignal.timeout(options.totalMs ?? TOTAL_TIMEOUT_MS);
    const local = new AbortController();
    let localTimer: ReturnType<typeof setTimeout> | undefined;
    const signals = [stop.signal, total, local.signal, ...(outer ? [outer] : [])];
    const signal = AbortSignal.any(signals);
    const client = createGitHttp({
      origin: source.location,
      signal,
      maxBytes: options.maxBytes ?? DEFAULT_MAX_BYTES,
      idleMs: options.idleMs ?? IDLE_TIMEOUT_MS,
      ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {}),
    });
    const startLocalTimer = (): void => {
      localTimer ??= setTimeout(() => local.abort(), options.localMs ?? LOCAL_TIMEOUT_MS);
    };
    const auth = {
      onAuth: () => {
        const token = source.tokenEnvVar ? env[source.tokenEnvVar] : undefined;
        return token ? { username: authUsername(source.location), password: token } : undefined;
      },
      onAuthFailure: () => ({ cancel: true }),
    };
    const dir = cloneDir(source.sourceId);
    const marker = join(dir, MARKER);
    let mode: 'clone' | 'fetch' = 'clone';
    let tmp: string | null = null;
    try {
      await ensureRepos();
      if ((await exists(dir)) && !(await exists(marker))) {
        await rm(dir, { recursive: true, force: true }); // interrupted local write: start over
      }
      if (await exists(marker)) {
        mode = 'fetch';
        const fs = writableFs(signal, async () => {
          startLocalTimer();
          await rm(marker, { force: true });
        });
        const fetched = await git.fetch({
          fs,
          http: client,
          dir,
          url: source.location,
          singleBranch: true,
          tags: false,
          ...auth,
        });
        const branch =
          (await git.currentBranch({ fs, dir })) ??
          fetched.defaultBranch?.replace('refs/heads/', '') ??
          'main';
        if (fetched.fetchHead) {
          await git.writeRef({
            fs,
            dir,
            ref: `refs/heads/${branch}`,
            value: fetched.fetchHead,
            force: true,
          });
          await git.checkout({ fs, dir, ref: branch, force: true });
        }
        if (signal.aborted) throw new GitSyncAborted();
        await writeFile(marker, '', { mode: 0o600 });
      } else {
        tmp = join(repos, `.tmp-${source.sourceId}-${randomBytes(4).toString('hex')}`);
        const fs = writableFs(signal, async () => startLocalTimer());
        await git.clone({
          fs,
          http: client,
          dir: tmp,
          url: source.location,
          singleBranch: true,
          noTags: true,
          ...auth,
        });
        if (signal.aborted) throw new GitSyncAborted();
        await writeFile(join(tmp, MARKER), '', { mode: 0o600 });
        await rename(tmp, dir);
        tmp = null;
      }
      return {
        sourceId: source.sourceId,
        result: mode,
        bytes: client.bytesReceived(),
        durationMs: Math.round(performance.now() - started),
        usable: true,
      };
    } catch (err) {
      const failure = classify(err, client, {
        stop: stop.signal,
        total,
        local: local.signal,
        outer,
      });
      return {
        sourceId: source.sourceId,
        result: 'failed',
        reason: failure.reason,
        message: redactSecrets(failure.message, secretValues([source.tokenEnvVar], env)),
        bytes: client.bytesReceived(),
        durationMs: Math.round(performance.now() - started),
        usable: await exists(marker),
      };
    } finally {
      clearTimeout(localTimer);
      running.delete(source.sourceId);
      if (tmp) await rm(tmp, { recursive: true, force: true }).catch(() => undefined);
    }
  };

  const log = (source: GitSource, r: SyncResult): void => {
    options.logger.info(
      {
        event: 'git-sync',
        sourceId: r.sourceId,
        host: new URL(source.location).host,
        result: r.result,
        ...(r.reason ? { reason: r.reason, message: r.message } : {}),
        bytes: r.bytes,
        durationMs: r.durationMs,
      },
      `git-sync source=${r.sourceId} result=${r.result}${r.reason ? ` reason=${r.reason}` : ''}`,
    );
  };

  return {
    sync: (source, signal) => {
      const id = source.sourceId;
      pending.set(id, (pending.get(id) ?? 0) + 1);
      return withLock(id, () =>
        limit(async () => {
          const result = await syncOnce(source, signal);
          log(source, result);
          return result;
        }),
      ).finally(() => {
        const left = (pending.get(id) ?? 1) - 1;
        if (left > 0) pending.set(id, left);
        else {
          pending.delete(id);
          cancelled.delete(id);
        }
      });
    },
    cloneDir,
    isUsable: (id) => exists(join(cloneDir(id), MARKER)),
    abort: (id) => {
      const active = running.get(id);
      if (active) active.abort();
      // A queued sync of a removed source must not download the clone first (BR8.4).
      if ((pending.get(id) ?? 0) > (active ? 1 : 0)) cancelled.add(id);
    },
    removeClone: (id) =>
      withLock(id, async () => {
        if (!SOURCE_ID_PATTERN.test(id)) return;
        await removeTemps(id);
        const dir = cloneDir(id);
        if (!(await exists(dir))) return;
        const [realRepos, realDir] = await Promise.all([realpath(repos), realpath(dir)]);
        if (!realDir.startsWith(realRepos + sep)) {
          options.logger.warn(
            { event: 'clone-not-removed', sourceId: id },
            'clone folder is outside repos/; not removed',
          );
          return;
        }
        // rm does not follow symbolic links inside the clone, so outside files stay.
        await rm(realDir, { recursive: true, force: true });
      }),
    cleanupTemp: () => removeTemps(),
  };
}

interface Signals {
  readonly stop: AbortSignal;
  readonly total: AbortSignal;
  readonly local: AbortSignal;
  readonly outer: AbortSignal | undefined;
}

function classify(
  err: unknown,
  client: ReturnType<typeof createGitHttp>,
  s: Signals,
): GitSyncFailure {
  if (err instanceof GitSyncFailure) return err;
  const own = client.failure();
  if (own) return own;
  if (s.local.aborted) return new GitSyncFailure('timeout', SYNC_RESULT_MESSAGES.local);
  if (s.total.aborted) return new GitSyncFailure('timeout', SYNC_RESULT_MESSAGES.total);
  if (s.stop.aborted || s.outer?.aborted)
    return new GitSyncFailure('read-error', SYNC_RESULT_MESSAGES.stopped);
  const code = (err as { code?: unknown }).code;
  const statusCode = (err as { data?: { statusCode?: unknown } }).data?.statusCode;
  const last = client.lastStatus();
  if (
    code === 'UserCanceledError' ||
    statusCode === 401 ||
    statusCode === 403 ||
    last === 401 ||
    last === 403
  ) {
    return new GitSyncFailure('auth-failed', SYNC_RESULT_MESSAGES.auth);
  }
  return new GitSyncFailure('read-error', (err as Error).message ?? String(err));
}
