// Re-read management (BR7.2, BR8.4, BR10.5, BR11.1-BR11.3, NFR1.14, NFR6.10, NFR6.13, NFR6.14,
// NFR6.16, reliability-design.md state machine and "removing a source during a run").
// - One read at a time. While reading: button -> busy (409), auto -> skipped, sources change
//   -> run once more afterwards (however many arrive), mode change -> stop signal to the
//   running read (no new file reads, Git requests cancelled), its result is discarded and the
//   new mode is read right after. `stopping` is internal; /status shows `reading`.
// - The mode and the source list are fixed when a read starts (BR8.4).
// - startup never touches the network: Git hosting sources are read from existing complete
//   clones only (others are "not read yet"); post-startup, button, auto, mode and sources
//   changes sync Git hosting sources first (3 at a time, inside GitSync).
// - Failure (BR11.3): an exception, or every active source failed. Same mode -> previous
//   snapshot and cursors stay; other mode -> that mode's empty snapshot (with failedSources).
// - The new snapshot is swapped in once, at the end (this is the only place that swaps).
// - Next auto read = end of the last read + autoIntervalMinutes.
import { randomUUID } from 'node:crypto';
import type {
  DataMode,
  ReadStatus,
  Settings,
  SourceFailure,
  SourceFailureReason,
  SourceRole,
  SourceStatus,
} from '../../shared/contracts/index.ts';
import { SOURCE_WARNING_THRESHOLD } from '../../shared/contracts/index.ts';
import type { SourceRegistration } from '../app-settings/index.ts';
import {
  isWorkspaceResult,
  readSources,
  type ReaderState,
  type ReadOptions,
  type ReadOutcome,
  type SourceInput,
  type SourceReadResult,
} from '../record-reader/index.ts';
import type { GitSync, SyncResult } from '../source-registry/git/sync.ts';
import { activeSources } from '../source-registry/register.ts';
import { emptySnapshot, type Snapshot, type SnapshotStore } from '../snapshot/index.ts';
import { snapshotFromOutcome } from '../snapshot/load.ts';

export type Trigger =
  'startup' | 'post-startup' | 'button' | 'auto' | 'sources-change' | 'mode-change';
export type RequestResult = 'started' | 'busy' | 'skipped' | 'queued';

export interface SourceState {
  readonly status: SourceStatus;
  readonly role: SourceRole | null;
  readonly projectKey: string | null;
  readonly failureReason: SourceFailureReason | null;
  readonly failureMessage: string | null;
  readonly lastReadAt: string | null;
}

export interface RereadLogger {
  info(obj: object, msg: string): void;
  warn(obj: object, msg: string): void;
  error(obj: object, msg: string): void;
}

export interface RereadDeps {
  readonly settings: {
    getSettings(): Settings;
    listSources(): readonly SourceRegistration[];
  };
  readonly demoSources: () => Promise<readonly SourceInput[]>;
  readonly git: Pick<GitSync, 'sync' | 'cloneDir' | 'isUsable' | 'abort' | 'removeClone'>;
  readonly logger: RereadLogger;
  readonly readOptions?: Omit<ReadOptions, 'state' | 'signal' | 'logger'>;
  /** Replaces readSources (tests inject failures). */
  readonly read?: (sources: readonly SourceInput[], options: ReadOptions) => Promise<ReadOutcome>;
  readonly now?: () => Date;
}

export class RereadManager implements SnapshotStore {
  private current: Snapshot;
  private readerState: ReaderState | undefined;
  private running: Promise<void> | null = null;
  private stopController: AbortController | null = null;
  private pendingSources = false;
  private pendingMode = false;
  private readonly removedDuringRun = new Set<string>();
  private states = new Map<string, SourceState>();
  private failed = false;
  private lastStartedAt: string;
  private lastSuccessAt: string | null = null;
  private lastFailureAt: string | null = null;
  private autoTimer: ReturnType<typeof setTimeout> | null = null;
  private closed = false;
  private readonly deps: RereadDeps;
  private readonly now: () => Date;

  constructor(deps: RereadDeps) {
    this.deps = deps;
    this.now = deps.now ?? (() => new Date());
    const at = this.now().toISOString();
    this.lastStartedAt = at;
    this.current = emptySnapshot(deps.settings.getSettings().dataMode, {
      readStartedAt: at,
      readFinishedAt: at,
    });
  }

  /** SnapshotStore: the current snapshot (frozen; requests read it without locks). */
  get(): Snapshot {
    return this.current;
  }

  isReading(): boolean {
    return this.running !== null;
  }

  status(): ReadStatus {
    const settings = this.deps.settings.getSettings();
    return {
      state: this.running ? 'reading' : this.failed ? 'failed' : 'idle',
      lastStartedAt: this.lastStartedAt,
      lastSuccessAt: this.lastSuccessAt,
      lastFailureAt: this.lastFailureAt,
      autoIntervalMinutes: settings.autoIntervalMinutes,
      unreadableLines: this.current.unreadableLines,
      settingsDataMode: settings.dataMode,
    };
  }

  /** State of a registered source from the latest read (not-read-yet until it is read). */
  sourceState(sourceId: string): SourceState {
    return (
      this.states.get(sourceId) ?? {
        status: 'not-read-yet',
        role: null,
        projectKey: null,
        failureReason: null,
        failureMessage: null,
        lastReadAt: null,
      }
    );
  }

  /** BR11.2: starts a read, or decides what to do with a request while one is running. */
  request(trigger: Trigger): RequestResult {
    if (this.closed) return 'skipped';
    if (this.running) {
      if (trigger === 'button') return 'busy';
      if (trigger === 'auto') return 'skipped';
      if (trigger === 'mode-change') {
        this.pendingMode = true;
        this.stopController?.abort();
      } else {
        this.pendingSources = true;
      }
      return 'queued';
    }
    this.running = this.loop(trigger);
    return 'started';
  }

  /** BR8.4: a source was removed; drop it from the running read and delete its clone. */
  sourceRemoved(sourceId: string): void {
    this.states.delete(sourceId);
    if (this.running) {
      this.removedDuringRun.add(sourceId);
      this.deps.git.abort(sourceId);
      this.request('sources-change');
      return;
    }
    void this.deps.git
      .removeClone(sourceId)
      .catch((err: unknown) => this.logError('clone removal failed', err));
    this.request('sources-change');
  }

  /** BR7.2: a mode change starts a read; an interval change reschedules the auto read. */
  settingsChanged(previous: Settings, next: Settings): void {
    if (previous.dataMode !== next.dataMode) this.request('mode-change');
    else if (previous.autoIntervalMinutes !== next.autoIntervalMinutes && !this.running)
      this.scheduleAuto();
  }

  /** Resolves when no read is running (tests, start-up). */
  async idle(): Promise<void> {
    while (this.running) await this.running;
  }

  close(): void {
    this.closed = true;
    if (this.autoTimer) clearTimeout(this.autoTimer);
    this.autoTimer = null;
    this.stopController?.abort();
  }

  private async loop(first: Trigger): Promise<void> {
    let trigger: Trigger | null = first;
    try {
      while (trigger && !this.closed) {
        await this.execute(trigger);
        await this.removePendingClones();
        if (this.pendingMode) trigger = 'mode-change';
        else if (this.pendingSources) trigger = 'sources-change';
        else trigger = null;
        this.pendingMode = false;
        this.pendingSources = false;
      }
    } finally {
      this.running = null;
      this.stopController = null;
      this.scheduleAuto();
    }
  }

  private scheduleAuto(): void {
    if (this.autoTimer) clearTimeout(this.autoTimer);
    this.autoTimer = null;
    if (this.closed) return;
    const minutes = this.deps.settings.getSettings().autoIntervalMinutes;
    this.autoTimer = setTimeout(() => {
      this.autoTimer = null;
      this.request('auto');
    }, minutes * 60_000);
    this.autoTimer.unref?.();
  }

  private async removePendingClones(): Promise<void> {
    for (const id of [...this.removedDuringRun]) {
      this.removedDuringRun.delete(id);
      await this.deps.git
        .removeClone(id)
        .catch((err: unknown) => this.logError('clone removal failed', err));
    }
  }

  private logError(msg: string, err: unknown): void {
    const e = err instanceof Error ? err : new Error(String(err));
    this.deps.logger.error({ err: { name: e.name, message: e.message } }, msg);
  }

  private async syncGit(
    trigger: Trigger,
    regs: readonly SourceRegistration[],
    signal: AbortSignal,
  ): Promise<Map<string, SyncResult>> {
    const out = new Map<string, SyncResult>();
    if (trigger === 'startup') return out; // NFR6.10: no network at start-up
    // Only Git hosting sources are synced; local and U15 plugin folder sources are read in place.
    const gitRegs = regs.filter((r) => r.kind === 'git-hosting');
    const results = await Promise.all(
      gitRegs.map((r) =>
        this.deps.git.sync(
          { sourceId: r.sourceId, location: r.location, tokenEnvVar: r.tokenEnvVar },
          signal,
        ),
      ),
    );
    for (const r of results) out.set(r.sourceId, r);
    return out;
  }

  private async execute(trigger: Trigger): Promise<void> {
    const mode: DataMode = this.deps.settings.getSettings().dataMode;
    const stop = new AbortController();
    this.stopController = stop;
    const startedAt = this.now().toISOString();
    this.lastStartedAt = startedAt;
    const started = performance.now();
    const regs = mode === 'real' ? [...this.deps.settings.listSources()] : [];
    if (regs.length > SOURCE_WARNING_THRESHOLD) {
      this.deps.logger.warn(
        { event: 'too-many-sources', count: regs.length },
        `${regs.length} sources registered; re-reading may be slow`,
      );
    }
    try {
      const syncs = await this.syncGit(trigger, regs, stop.signal);
      const demo = mode === 'demo' ? await this.deps.demoSources() : [];
      const candidates = activeSources(mode, demo, regs, (id) => this.deps.git.cloneDir(id));
      const inputs: SourceInput[] = [];
      const syntheticFailures: SourceReadResult[] = [];
      for (const input of candidates) {
        if (input.kind !== 'git-hosting' || (await this.deps.git.isUsable(input.sourceId))) {
          inputs.push(input);
          continue;
        }
        const sync = syncs.get(input.sourceId);
        if (sync?.reason) {
          syntheticFailures.push({
            source: input,
            status: 'failed',
            failureReason: sync.reason,
            issues: [],
            durationMs: sync.durationMs,
          });
        }
      }
      const read = this.deps.read ?? readSources;
      const outcome = await read(inputs, {
        ...this.deps.readOptions,
        ...(this.readerState ? { state: this.readerState } : {}),
        signal: stop.signal,
        logger: this.deps.logger,
      });
      if (this.pendingMode || stop.signal.aborted) {
        this.logRun(trigger, mode, started, outcome, [], true);
        return;
      }
      const removed = (id: string): boolean => this.removedDuringRun.has(id);
      const results = [...outcome.results, ...syntheticFailures].filter(
        (r) => !removed(r.source.sourceId),
      );
      const filtered: ReadOutcome = { ...outcome, results };
      const active = candidates.filter((c) => !removed(c.sourceId)).length;
      const allFailed =
        active > 0 && results.length === active && results.every((r) => r.status === 'failed');
      const built = snapshotFromOutcome(filtered, { dataMode: mode, snapshotId: randomUUID() });
      const finishedAt = outcome.readFinishedAt;
      const kept = regs.filter((r) => !removed(r.sourceId));
      this.updateStates(kept, results, built.roles, built.projectKeys, syncs, finishedAt);
      if (allFailed) {
        this.markFailed(mode, filtered, built.snapshot.failedSources);
      } else {
        // Always swap in the snapshot just built: non-audit files (state, intents, outputs,
        // rules, documents, Git history) change without moving any audit cursor.
        this.current = built.snapshot;
        this.readerState = withoutSources(outcome.state, this.removedDuringRun);
        this.failed = false;
        this.lastSuccessAt = finishedAt;
      }
      this.logRun(trigger, mode, started, outcome, results, false, built.roles);
    } catch (err) {
      this.logError('re-read failed', err);
      this.failed = true;
      this.lastFailureAt = this.now().toISOString();
    }
  }

  private markFailed(
    mode: DataMode,
    outcome: ReadOutcome,
    failedSources: readonly SourceFailure[],
  ): void {
    this.failed = true;
    this.lastFailureAt = this.now().toISOString();
    if (this.current.dataMode !== mode) {
      this.current = emptySnapshot(mode, outcome, failedSources);
      this.readerState = undefined;
    }
  }

  private updateStates(
    regs: readonly SourceRegistration[],
    results: readonly SourceReadResult[],
    roles: ReadonlyMap<string, SourceRole | null>,
    projectKeys: ReadonlyMap<string, string>,
    syncs: ReadonlyMap<string, SyncResult>,
    at: string,
  ): void {
    const next = new Map<string, SourceState>();
    const byId = new Map(results.map((r) => [r.source.sourceId, r]));
    for (const reg of regs) {
      const r = byId.get(reg.sourceId);
      const sync = syncs.get(reg.sourceId);
      if (!r) {
        next.set(reg.sourceId, {
          ...this.sourceState(reg.sourceId),
          status: 'not-read-yet',
          role: null,
        });
        continue;
      }
      next.set(reg.sourceId, {
        status: r.status,
        role: roles.get(reg.sourceId) ?? null,
        projectKey: projectKeys.get(reg.sourceId) ?? null,
        failureReason: r.status === 'failed' ? r.failureReason : (sync?.reason ?? null),
        failureMessage: sync?.message ?? null,
        lastReadAt: r.status === 'ok' ? at : (this.states.get(reg.sourceId)?.lastReadAt ?? null),
      });
    }
    this.states = next;
  }

  private logRun(
    trigger: Trigger,
    mode: DataMode,
    started: number,
    outcome: ReadOutcome,
    results: readonly SourceReadResult[],
    discarded: boolean,
    roles?: ReadonlyMap<string, SourceRole | null>,
  ): void {
    const durationMs = Math.round(performance.now() - started);
    const sources = results.map((r) => ({
      sourceId: r.source.sourceId,
      status: r.status,
      ...(r.status === 'failed' ? { reason: r.failureReason } : {}),
      // U15 (BR107.5): a plugin folder source never has a role.
      role:
        roles?.get(r.source.sourceId) ??
        (isWorkspaceResult(r) && mode === 'demo' ? 'primary' : null),
    }));
    this.deps.logger.info(
      {
        event: 'reread',
        trigger,
        mode,
        durationMs,
        sources,
        files: outcome.fileStats ?? { reused: 0, appended: 0, full: 0 },
        unreadable: discarded ? 0 : this.current.unreadableLines,
        ...(discarded ? { discarded: true } : {}),
      },
      `reread trigger=${trigger} mode=${mode} sources=${sources.length} ms=${durationMs}${discarded ? ' discarded' : ''}`,
    );
  }
}

/** BR8.4: drops cursors and Git caches of sources removed while the read ran. */
function withoutSources(
  state: ReaderState | undefined,
  removed: ReadonlySet<string>,
): ReaderState | undefined {
  if (!state || removed.size === 0) return state;
  const owned = (key: string): boolean => {
    for (const id of removed) if (key === id || key.startsWith(`${id}:`)) return true;
    return false;
  };
  return {
    ...state,
    cursors: new Map([...state.cursors].filter(([key]) => !owned(key))),
    git: new Map([...state.git].filter(([key]) => !owned(key))),
  };
}
