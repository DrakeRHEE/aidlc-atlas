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
// - Next auto read = end of the last read + autoIntervalMinutes.
// U31 (BR311, BR312, BR315; reliability-design.md sections 1-4):
// - The snapshot is always built from the SourceResult table: every source's last good result
//   and its state in this read. A source that failed or is still being read keeps its last good
//   data, marked stale; a mode change empties the table (BR311.6).
// - On-time point: 10 s after a read starts, or when every source is done. In one synchronous
//   step the sources without progress for 10 s end as timeout, the done ones go into the table,
//   the ones still moving go on as continuations, and the snapshot is swapped (BR312.2). The read
//   is over there: [다시 읽기] is busy only in that window, and later reads skip the sources
//   still being read (BR312.4). A continuation that ends goes into the table once more (BR312.3)
//   when the generation and the source's token still match (BR312.7).
// - applyResults() is the one synchronous place that changes the table or swaps the snapshot
//   (no await inside); the constructor sets the first ones.
// - Real mode only: each source's cache file is written after the swap, one write queue per
//   source, only when something changed; the start-up load fills the table with cached rows
//   (stale, cause cached) after the server is open. [읽기 캐시 지우기] raises the generation,
//   stops the continuations, waits for the write queues and clears the files (BR315).
// - Error lines keep the error's name, code and kind only (BR318.2).
import { randomUUID } from 'node:crypto';
import type {
  DataMode,
  ReadProgress,
  ReadStatus,
  Settings,
  SourceFailureReason,
  SourceRole,
  SourceStatus,
} from '../../shared/contracts/index.ts';
import { SOURCE_WARNING_THRESHOLD } from '../../shared/contracts/index.ts';
import type {
  LargeFileAllowance,
  ReadCacheStore,
  SourceRegistration,
} from '../app-settings/index.ts';
import { errorFields } from '../error-fields.ts';
import {
  isWorkspaceResult,
  realClock,
  startSourceReads,
  type AuditCursor,
  type ClockPort,
  type GitHistoryCache,
  type ReadOptions,
  type ReadOutcome,
  type SizeAllowance,
  type SourceInput,
  type SourceReaderState,
  type SourceReadHandle,
  type SourceReadResult,
  type SourceRunOutcome,
} from '../record-reader/index.ts';
import type { GitSync, SyncResult } from '../source-registry/git/sync.ts';
import { activeSources } from '../source-registry/register.ts';
import {
  emptySnapshot,
  type Snapshot,
  type SnapshotStore,
  type SourceReadState,
} from '../snapshot/index.ts';
import { snapshotFromTable, type TableEntry } from '../snapshot/load.ts';
import { decodeCache, encodeCache, isTooLarge, type CacheContent } from './cache-codec.ts';
import { errorLine, logLine, type DiscardReason } from './log-events.ts';

export type Trigger =
  'startup' | 'post-startup' | 'button' | 'auto' | 'sources-change' | 'mode-change' | 'cache-clear';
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
    /** U31 (BR314.3): the allowed large files (absent in older test doubles). */
    listLargeFiles?(): readonly LargeFileAllowance[];
    /** U31 (BR311.3): drops a removed source's allowances. */
    removeLargeFilesOf?(sourceId: string): Promise<void>;
  };
  readonly demoSources: () => Promise<readonly SourceInput[]>;
  readonly git: Pick<GitSync, 'sync' | 'cloneDir' | 'isUsable' | 'abort' | 'removeClone'>;
  readonly logger: RereadLogger;
  readonly readOptions?: Omit<ReadOptions, 'state' | 'signal' | 'logger'>;
  /** Replaces readSources (tests inject failures); every source settles with the whole read. */
  readonly read?: (sources: readonly SourceInput[], options: ReadOptions) => Promise<ReadOutcome>;
  /** U31: replaces startSourceReads (tests give hand-driven read handles). */
  readonly startReads?: (
    sources: readonly SourceInput[],
    options: ReadOptions,
  ) => SourceReadHandle[];
  readonly now?: () => Date;
  /** U31: the clock of the on-time point and of the progress clocks. */
  readonly clock?: ClockPort;
  /** U31 (BR312.2): the on-time point after a read starts (default 10 000 ms). */
  readonly onTimeMs?: number;
  /** U31 (BR315): the read cache files (real mode only; absent = no cache). */
  readonly readCache?: ReadCacheStore;
  /** U31 (BR315.2): the largest cache text written (default 64 MiB; tests use a small one). */
  readonly maxCacheBytes?: number;
}

/** U31: one row of the SourceResult table (entities.md SourceResult). */
interface SourceRow {
  readonly source: SourceInput;
  readonly result: SourceReadResult;
  readonly lastGoodAt: string;
  readonly origin: 'read' | 'cache';
}

interface ReadMark {
  readonly read: SourceReadState;
  readonly failureReason: SourceFailureReason | null;
}

/** BR312.7: a read that went on past its on-time point. */
interface Continuation {
  readonly handle: SourceReadHandle;
  readonly generation: number;
  readonly token: number;
  readonly started: number;
}

/** One change applyResults() makes. */
type Change =
  | { readonly kind: 'outcome'; readonly source: SourceInput; readonly outcome: SourceRunOutcome }
  | { readonly kind: 'reading'; readonly sourceId: string }
  | { readonly kind: 'cached'; readonly source: SourceInput; readonly content: CacheContent }
  | { readonly kind: 'sync-failed'; readonly result: SourceReadResult }
  | { readonly kind: 'remove'; readonly sourceId: string }
  | { readonly kind: 'reset' };

/** A source's cache content that fits, with its size in bytes. */
interface CachedLoad {
  readonly content: CacheContent;
  readonly bytes: number;
}

interface ApplyContext {
  readonly mode: DataMode;
  readonly readStartedAt: string;
  readonly readFinishedAt: string;
  /** Build and swap a snapshot of the table after the changes. */
  readonly swap: boolean;
}

export const ON_TIME_MS = 10_000;
const NOT_READ_YET: SourceState = {
  status: 'not-read-yet',
  role: null,
  projectKey: null,
  failureReason: null,
  failureMessage: null,
  lastReadAt: null,
};
const nextTurn = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));
const changedFiles = (o: SourceRunOutcome): boolean => o.fileStats.full + o.fileStats.appended > 0;

/** The legacy `read` option as read handles: each settles when the whole read does. */
function legacyHandles(
  read: NonNullable<RereadDeps['read']>,
  sources: readonly SourceInput[],
  options: ReadOptions,
): SourceReadHandle[] {
  const all = read(sources, options);
  return sources.map((source) => {
    let outcome: SourceRunOutcome | null = null;
    const done = all.then((o): SourceRunOutcome => {
      const result =
        o.results.find((r) => r.source.sourceId === source.sourceId) ??
        ({
          source,
          status: 'failed',
          failureReason: 'read-error',
          issues: [],
          durationMs: 0,
        } as const);
      const prefix = `${source.sourceId}:`;
      const cursors = new Map(
        [...(o.state?.cursors ?? new Map<string, unknown>())].filter(([id]) =>
          id.startsWith(prefix),
        ),
      );
      outcome = {
        result,
        state: { cursors, git: o.state?.git.get(source.sourceId) },
        fileStats: o.fileStats ?? { reused: 0, appended: 0, full: 0 },
        largeFiles: [],
        finishedAt: o.readFinishedAt,
      };
      return outcome;
    });
    return {
      source,
      done,
      isDone: () => outcome !== null,
      peek: () => outcome,
      lastProgressAt: () => 0,
      progress: () => ({ filesSeen: 0, filesDone: 0, bytesSeen: 0, bytesDone: 0 }),
      isStalled: () => false,
      stall: () => undefined,
      abort: () => undefined,
    };
  });
}

export class RereadManager implements SnapshotStore {
  private current: Snapshot;
  private running: Promise<void> | null = null;
  private stopController: AbortController | null = null;
  private pendingSources = false;
  private pendingMode = false;
  /** U31 (BR315.5): a cache clear is between its start and its reset; reads wait for it. */
  private clearing = false;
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
  private readonly clock: ClockPort;
  // U31 (reliability-design.md section 1): the per-source state.
  private readonly sourceResults: Map<string, SourceRow>;
  private readonly readMarks = new Map<string, ReadMark>();
  private readonly readerStates = new Map<string, SourceReaderState>();
  private readonly largeFiles = new Map<string, readonly { relPath: string; size: number }[]>();
  /** Sources whose cursors came from the read cache and were not read to the end since. */
  private readonly fromCache = new Set<string>();
  private readonly continuations = new Map<string, Continuation>();
  private readonly tokens = new Map<string, number>();
  private readonly writeQueues = new Map<string, Promise<void>>();
  private generation = 0;
  private tableMode: DataMode;
  private activeInputs: readonly SourceInput[] = [];
  private onTimeHandles: readonly SourceReadHandle[] = [];
  private lastSyncs: ReadonlyMap<string, SyncResult> = new Map();

  constructor(deps: RereadDeps) {
    this.deps = deps;
    this.now = deps.now ?? (() => new Date());
    this.clock = deps.clock ?? realClock;
    const at = this.now().toISOString();
    this.lastStartedAt = at;
    this.tableMode = deps.settings.getSettings().dataMode;
    this.sourceResults = new Map();
    this.current = emptySnapshot(this.tableMode, { readStartedAt: at, readFinishedAt: at });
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
    const progress = this.progressLines();
    return {
      state: this.running ? 'reading' : this.failed ? 'failed' : 'idle',
      lastStartedAt: this.lastStartedAt,
      lastSuccessAt: this.lastSuccessAt,
      lastFailureAt: this.lastFailureAt,
      autoIntervalMinutes: settings.autoIntervalMinutes,
      unreadableLines: this.current.unreadableLines,
      settingsDataMode: settings.dataMode,
      ...(progress.length > 0 ? { progress } : {}),
    };
  }

  /** State of a registered source from the latest read (not-read-yet until it is read). */
  sourceState(sourceId: string): SourceState {
    return this.states.get(sourceId) ?? NOT_READ_YET;
  }

  /** U31 (BR314.1): the files of a source the latest read left out for their size. */
  largeFilesOf(sourceId: string): readonly { relPath: string; size: number }[] {
    return this.largeFiles.get(sourceId) ?? [];
  }

  /** BR11.2: starts a read, or decides what to do with a request while one is running. */
  request(trigger: Trigger): RequestResult {
    if (this.closed) return 'skipped';
    // A cache clear in progress counts as a running read: what is queued runs after its read.
    if (this.running || this.clearing) {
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
    // loop() catches its own errors; the catch here keeps any later one from going unhandled.
    this.running = this.loop(trigger).catch((err: unknown) =>
      this.logError('re-read loop failed', err),
    );
    return 'started';
  }

  /** BR8.4, BR311.3: a source was removed; drop its data, read, cache file and allowances. */
  sourceRemoved(sourceId: string): void {
    this.states.delete(sourceId);
    // BR312.7: a new token makes this source's continuation and pending writes stale.
    this.tokens.set(sourceId, (this.tokens.get(sourceId) ?? 0) + 1);
    this.dropContinuation(sourceId, 'removed');
    void this.forgetFiles(sourceId);
    if (this.running) {
      this.removedDuringRun.add(sourceId);
      this.deps.git.abort(sourceId);
      this.request('sources-change');
      return;
    }
    this.applyResults([{ kind: 'remove', sourceId }], this.contextNow(false));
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

  /** U31 (BR314.3): a large file was allowed; read the sources again. */
  largeFileAllowed(): RequestResult {
    return this.request('sources-change');
  }

  /** Resolves when no read is running (tests, start-up). */
  async idle(): Promise<void> {
    while (this.running) await this.running;
  }

  /** U31: resolves when no read, continuation or cache write is left (tests). */
  async settled(): Promise<void> {
    for (;;) {
      await this.idle();
      const waits = [
        ...[...this.continuations.values()].map((c) =>
          c.handle.done.then(
            () => undefined,
            () => undefined,
          ),
        ),
        ...this.writeQueues.values(),
      ];
      if (waits.length === 0 && !this.running) return;
      await Promise.all(waits);
      await nextTurn();
    }
  }

  close(): void {
    this.closed = true;
    if (this.autoTimer) clearTimeout(this.autoTimer);
    this.autoTimer = null;
    this.stopController?.abort();
    for (const c of this.continuations.values()) c.handle.abort();
    this.continuations.clear();
  }

  /**
   * U31 (BR315.3, BR315.4): after the server is open, in real mode, cleans `read-cache/` and
   * loads each configured source's cache, then swaps in a snapshot of the cached data (stale,
   * cause cached). A cache that does not fit is deleted and the source is read from the start.
   */
  async loadCache(): Promise<void> {
    const store = this.deps.readCache;
    if (!store || this.deps.settings.getSettings().dataMode !== 'real') return;
    const started = performance.now();
    const generation = this.generation;
    try {
      await store.prepare();
      const regs = [...this.deps.settings.listSources()];
      const swept = await store.sweep(regs.map((r) => r.sourceId));
      if (swept.temp > 0) this.logDiscard(null, 'temp');
      if (swept.orphan > 0) this.logDiscard(null, 'orphan');
      const inputs = activeSources('real', [], regs, (id) => this.deps.git.cloneDir(id));
      const changes: Change[] = [];
      let bytes = 0;
      for (const input of inputs) {
        await nextTurn();
        let found: CachedLoad | null;
        try {
          found = await this.loadOne(store, input);
        } catch (err) {
          // One cache file that cannot be checked, read or deleted skips that source only; it
          // is read from the start like a source without a cache.
          this.logDiscard(input.sourceId, 'unreadable');
          this.logError('read cache file unreadable', err);
          continue;
        }
        if (found) {
          changes.push({ kind: 'cached', source: input, content: found.content });
          bytes += found.bytes;
        }
      }
      if (generation !== this.generation || this.deps.settings.getSettings().dataMode !== 'real') {
        return;
      }
      if (this.activeInputs.length === 0) this.activeInputs = inputs;
      this.applyResults(changes, { ...this.contextNow(true), mode: 'real' });
      this.deps.logger.info(
        logLine('read-cache-loaded', {
          sources: changes.length,
          bytes,
          ms: Math.round(performance.now() - started),
        }),
        'read cache loaded',
      );
    } catch (err) {
      this.logError('read cache load failed', err);
    }
  }

  /**
   * U31 (BR315.5): clears the read cache - busy while a read is in its on-time window. Raises the
   * generation, stops every continuation, waits until every cache write has finished, deletes
   * the files, empties the table and reads every source from the start.
   */
  async clearCache(): Promise<'started' | 'busy'> {
    if (this.running || this.clearing) return 'busy';
    // While clearing, request() treats the clear as a running read (button busy, auto skipped,
    // sources-change and mode-change queued for after the clear's own read).
    this.clearing = true;
    try {
      this.generation += 1;
      for (const id of [...this.continuations.keys()]) this.dropContinuation(id, 'generation');
      await Promise.all([...this.writeQueues.values()]);
      const files = (await this.deps.readCache?.clear()) ?? 0;
      this.deps.logger.info(logLine('read-cache-cleared', { files }), 'read cache cleared');
      // No read can start while clearing; should one be running anyway, let it end first so
      // the reset is the last change before the clear's own read.
      await this.idle();
      this.applyResults([{ kind: 'reset' }], this.contextNow(true));
    } finally {
      this.clearing = false;
    }
    this.request('cache-clear');
    return 'started';
  }

  private async loadOne(store: ReadCacheStore, input: SourceInput): Promise<CachedLoad | null> {
    const answer = await store.load(input.sourceId);
    if (answer.kind === 'none') return null;
    if (answer.kind === 'dropped') {
      this.logDiscard(input.sourceId, answer.reason);
      return null;
    }
    const realPath = (await store.realPathOf(input.location)) ?? '';
    const decoded = decodeCache(answer.text, {
      sourceId: input.sourceId,
      location: input.location,
      realPath,
    });
    if (!decoded.ok) {
      await store.remove(input.sourceId);
      this.logDiscard(input.sourceId, decoded.reason);
      return null;
    }
    return { content: decoded.value, bytes: answer.bytes };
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
    } catch (err) {
      // An error outside one source's read (applying results, removing clones) fails this read
      // as a whole; the last snapshot stays and the next request reads again.
      this.logError('re-read loop failed', err);
      this.failed = true;
      this.lastFailureAt = this.now().toISOString();
    } finally {
      this.running = null;
      this.stopController = null;
      this.onTimeHandles = [];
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
      this.applyResults([{ kind: 'remove', sourceId: id }], this.contextNow(false));
      await this.deps.git
        .removeClone(id)
        .catch((err: unknown) => this.logError('clone removal failed', err));
    }
  }

  /** BR318.2: the name, code and kind of the error only. */
  private logError(msg: string, err: unknown): void {
    this.deps.logger.error(errorLine('reread-error', err), msg);
  }

  private logDiscard(sourceId: string | null, reason: DiscardReason): void {
    this.deps.logger.warn(
      logLine('read-cache-discarded', { sourceId, reason }),
      `read cache dropped: ${reason}`,
    );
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

  /** BR311.6: a new mode stops every continuation and empties the table (no swap yet). */
  private enterMode(mode: DataMode): void {
    if (mode === this.tableMode) return;
    this.generation += 1;
    for (const id of [...this.continuations.keys()]) this.dropContinuation(id, 'generation');
    this.applyResults([{ kind: 'reset' }], { ...this.contextNow(false), mode });
  }

  private readOptionsFor(signal: AbortSignal): ReadOptions {
    const allowLarge = new Map<string, Map<string, SizeAllowance>>();
    for (const a of this.deps.settings.listLargeFiles?.() ?? []) {
      const own = allowLarge.get(a.sourceId) ?? new Map<string, SizeAllowance>();
      own.set(a.relPath, { size: a.size });
      allowLarge.set(a.sourceId, own);
    }
    return {
      ...this.deps.readOptions,
      sourceStates: this.readerStates,
      verify: this.fromCache,
      allowLarge,
      clock: this.clock,
      signal,
      logger: this.deps.logger,
    };
  }

  private startHandles(inputs: readonly SourceInput[], signal: AbortSignal): SourceReadHandle[] {
    const options = this.readOptionsFor(signal);
    if (this.deps.startReads) return this.deps.startReads(inputs, options);
    if (this.deps.read) return legacyHandles(this.deps.read, inputs, options);
    return startSourceReads(inputs, options);
  }

  /** BR312.2: resolves at the on-time point (every handle done, or onTimeMs after the start). */
  private async onTimePoint(handles: readonly SourceReadHandle[]): Promise<void> {
    let timer: unknown = null;
    const due = new Promise<void>((resolve) => {
      timer = this.clock.setTimer(resolve, this.deps.onTimeMs ?? ON_TIME_MS);
    });
    try {
      await Promise.race([Promise.all(handles.map((h) => h.done)), due]);
    } finally {
      this.clock.clearTimer(timer);
    }
  }

  private async execute(trigger: Trigger): Promise<void> {
    const mode: DataMode = this.deps.settings.getSettings().dataMode;
    const stop = new AbortController();
    this.stopController = stop;
    const startedAt = this.now().toISOString();
    this.lastStartedAt = startedAt;
    const started = performance.now();
    this.enterMode(mode);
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
      // BR312.4: a source still being read from an earlier read is not read again.
      const toRead = inputs.filter((i) => !this.continuations.has(i.sourceId));
      const handles = this.startHandles(toRead, stop.signal);
      this.onTimeHandles = handles;
      await this.onTimePoint(handles);
      if (this.pendingMode || stop.signal.aborted) {
        for (const h of handles) h.abort();
        this.logRun(trigger, mode, started, handles, [], true);
        return;
      }
      this.onTime({
        trigger,
        mode,
        started,
        startedAt,
        regs,
        candidates,
        syncs,
        handles,
        syntheticFailures,
      });
    } catch (err) {
      this.logError('re-read failed', err);
      this.failed = true;
      this.lastFailureAt = this.now().toISOString();
    }
  }

  /** BR312.2: the on-time step - one synchronous pass (no await from here to the swap). */
  private onTime(run: {
    readonly trigger: Trigger;
    readonly mode: DataMode;
    readonly started: number;
    readonly startedAt: string;
    readonly regs: readonly SourceRegistration[];
    readonly candidates: readonly SourceInput[];
    readonly syncs: ReadonlyMap<string, SyncResult>;
    readonly handles: readonly SourceReadHandle[];
    readonly syntheticFailures: readonly SourceReadResult[];
  }): void {
    const at = this.clock.now();
    const removed = (id: string): boolean => this.removedDuringRun.has(id);
    // First every source without progress for the stall time ends as timeout (same tick rule).
    for (const h of run.handles) if (!h.isDone() && h.isStalled(at)) this.stalled(h, at);
    const finished = run.handles.filter((h) => h.peek() !== null && !removed(h.source.sourceId));
    const going = run.handles.filter((h) => h.peek() === null);
    const changes: Change[] = [
      ...finished.map((h) => ({ kind: 'outcome' as const, source: h.source, outcome: h.peek()! })),
      ...run.syntheticFailures
        .filter((r) => !removed(r.source.sourceId))
        .map((result) => ({ kind: 'sync-failed' as const, result })),
      ...going
        .filter((h) => !removed(h.source.sourceId))
        .map((h) => ({ kind: 'reading' as const, sourceId: h.source.sourceId })),
    ];
    for (const h of going) if (removed(h.source.sourceId)) h.abort();
    this.lastSyncs = run.syncs;
    this.activeInputs = run.candidates.filter((c) => !removed(c.sourceId));
    const finishedAt = this.now().toISOString();
    this.applyResults(changes, {
      mode: run.mode,
      readStartedAt: run.startedAt,
      readFinishedAt: finishedAt,
      swap: true,
    });
    const results = [
      ...finished.map((h) => h.peek()!.result),
      ...run.syntheticFailures.filter((r) => !removed(r.source.sourceId)),
    ];
    const live = going.filter((h) => !removed(h.source.sourceId));
    const active = this.activeInputs.length;
    const allFailed =
      active > 0 &&
      live.length === 0 &&
      this.continuations.size === 0 &&
      results.length === active &&
      results.every((r) => r.status === 'failed');
    if (allFailed) {
      this.failed = true;
      this.lastFailureAt = this.now().toISOString();
    } else {
      this.failed = false;
      this.lastSuccessAt = finishedAt;
    }
    this.logRun(run.trigger, run.mode, run.started, run.handles, results, false);
    this.deps.logger.info(
      logLine('reread-on-time', {
        doneSources: finished.length,
        continuingSources: live.length,
        ms: Math.round(performance.now() - run.started),
      }),
      'reread on-time point',
    );
    for (const h of finished) this.afterOutcome(h, run.mode);
    for (const h of live) this.continueReading(h);
  }

  /** BR312.1: ends a handle as stalled now and logs how long it had no progress. */
  private stalled(handle: SourceReadHandle, at: number): void {
    handle.stall();
    this.deps.logger.warn(
      logLine('source-stalled', {
        sourceId: handle.source.sourceId,
        sinceProgressMs: Math.max(0, Math.round(at - handle.lastProgressAt())),
      }),
      'source stalled',
    );
  }

  /** After a swap: large-file lines and the cache write of a finished source. */
  private afterOutcome(handle: SourceReadHandle, mode: DataMode): void {
    const outcome = handle.peek();
    if (!outcome) return;
    for (const file of outcome.largeFiles) {
      this.deps.logger.warn(
        logLine('large-file-skipped', { sourceId: handle.source.sourceId, bytes: file.size }),
        'large file left out',
      );
    }
    if (mode === 'real' && changedFiles(outcome)) this.scheduleWrite(handle.source);
  }

  /** BR312.3, BR312.7: a read past its on-time point goes on and is applied when it ends. */
  private continueReading(handle: SourceReadHandle): void {
    const id = handle.source.sourceId;
    const continuation: Continuation = {
      handle,
      generation: this.generation,
      token: this.tokens.get(id) ?? 0,
      started: performance.now(),
    };
    this.continuations.set(id, continuation);
    handle.done
      .then(
        (outcome) => this.continuationEnded(continuation, outcome),
        (err: unknown) => this.continuationFailed(continuation, err),
      )
      .catch((err: unknown) => this.logError('continuation failed', err));
  }

  private isCurrent(c: Continuation): boolean {
    const id = c.handle.source.sourceId;
    return (
      !this.closed &&
      this.continuations.get(id) === c &&
      c.generation === this.generation &&
      c.token === (this.tokens.get(id) ?? 0) &&
      this.activeInputs.some((i) => i.sourceId === id)
    );
  }

  private continuationEnded(c: Continuation, outcome: SourceRunOutcome): void {
    const id = c.handle.source.sourceId;
    if (!this.isCurrent(c)) {
      if (this.continuations.get(id) === c) this.continuations.delete(id);
      this.logDropped(id, c.generation !== this.generation ? 'generation' : 'removed');
      return;
    }
    this.continuations.delete(id);
    const mode = this.tableMode;
    this.applyResults([{ kind: 'outcome', source: c.handle.source, outcome }], {
      mode,
      readStartedAt: this.current.readStartedAt,
      readFinishedAt: outcome.finishedAt,
      swap: true,
    });
    this.deps.logger.info(
      logLine('reread-continuation-done', {
        sourceId: id,
        result: outcome.result.status,
        ms: Math.round(performance.now() - c.started),
      }),
      'continuation done',
    );
    this.afterOutcome(c.handle, mode);
  }

  /** BR312.7: an error inside a continuation ends that source as failed (read-error). */
  private continuationFailed(c: Continuation, err: unknown): void {
    this.logError('continuation failed', err);
    const id = c.handle.source.sourceId;
    if (!this.isCurrent(c)) {
      if (this.continuations.get(id) === c) this.continuations.delete(id);
      return;
    }
    this.continuations.delete(id);
    const failed: SourceRunOutcome = {
      result: {
        source: c.handle.source,
        status: 'failed',
        failureReason: 'read-error',
        issues: [],
        durationMs: 0,
      },
      state: this.readerStates.get(id) ?? { cursors: new Map() },
      fileStats: { reused: 0, appended: 0, full: 0 },
      largeFiles: this.largeFilesOf(id),
      finishedAt: this.now().toISOString(),
    };
    this.applyResults([{ kind: 'outcome', source: c.handle.source, outcome: failed }], {
      mode: this.tableMode,
      readStartedAt: this.current.readStartedAt,
      readFinishedAt: failed.finishedAt,
      swap: true,
    });
  }

  private dropContinuation(sourceId: string, why: 'generation' | 'removed'): void {
    const c = this.continuations.get(sourceId);
    if (!c) return;
    this.continuations.delete(sourceId);
    c.handle.abort();
    this.logDropped(sourceId, why);
  }

  private logDropped(sourceId: string, why: 'generation' | 'removed'): void {
    this.deps.logger.info(
      logLine('reread-continuation-dropped', { sourceId, why }),
      'continuation dropped',
    );
  }

  private contextNow(swap: boolean): ApplyContext {
    const at = this.now().toISOString();
    return { mode: this.tableMode, readStartedAt: at, readFinishedAt: at, swap };
  }

  /**
   * U31 (BR312.7, reliability-design.md section 2): the one place that changes the SourceResult
   * table and swaps the snapshot. Synchronous: no await between the table change, the snapshot
   * build and the swap, so an on-time swap and a continuation swap never interleave.
   */
  private applyResults(changes: readonly Change[], ctx: ApplyContext): void {
    for (const change of changes) {
      switch (change.kind) {
        case 'reset':
          this.sourceResults.clear();
          this.readMarks.clear();
          this.readerStates.clear();
          this.largeFiles.clear();
          this.fromCache.clear();
          this.tableMode = ctx.mode;
          break;
        case 'remove':
          this.sourceResults.delete(change.sourceId);
          this.readMarks.delete(change.sourceId);
          this.readerStates.delete(change.sourceId);
          this.largeFiles.delete(change.sourceId);
          this.fromCache.delete(change.sourceId);
          this.activeInputs = this.activeInputs.filter((i) => i.sourceId !== change.sourceId);
          break;
        case 'reading':
          this.readMarks.set(change.sourceId, { read: 'reading', failureReason: null });
          break;
        case 'sync-failed':
          if (change.result.status === 'failed') {
            this.readMarks.set(change.result.source.sourceId, {
              read: 'failed',
              failureReason: change.result.failureReason,
            });
          }
          break;
        case 'cached': {
          const row = this.cachedRow(change.source, change.content);
          if (row) this.sourceResults.set(change.source.sourceId, row);
          break;
        }
        case 'outcome': {
          const row = this.outcomeRow(change.source, change.outcome);
          if (row) this.sourceResults.set(change.source.sourceId, row);
          break;
        }
      }
    }
    if (!ctx.swap) return;
    const built = snapshotFromTable(this.tableEntries(), {
      snapshotId: randomUUID(),
      dataMode: ctx.mode,
      readStartedAt: ctx.readStartedAt,
      readFinishedAt: ctx.readFinishedAt,
    });
    this.current = built.snapshot;
    this.refreshStates(built.roles, built.projectKeys, built.table.statuses, ctx.readFinishedAt);
  }

  /**
   * Part of applyResults: a finished read's marks and reader state; the new table row for an ok
   * read (applyResults puts it in the table), null for a failed one (its last good row stays).
   */
  private outcomeRow(source: SourceInput, outcome: SourceRunOutcome): SourceRow | null {
    const id = source.sourceId;
    this.readerStates.set(id, outcome.state);
    this.largeFiles.set(id, outcome.largeFiles);
    if (outcome.result.status !== 'ok') {
      this.readMarks.set(id, { read: 'failed', failureReason: outcome.result.failureReason });
      return null;
    }
    this.readMarks.set(id, { read: 'ok', failureReason: null });
    this.fromCache.delete(id);
    return { source, result: outcome.result, lastGoodAt: outcome.finishedAt, origin: 'read' };
  }

  /**
   * Part of applyResults (BR315.3): a cached source's cursors and its row; a cached row never
   * replaces data a read already gave (null then, and for a cache without data).
   */
  private cachedRow(source: SourceInput, content: CacheContent): SourceRow | null {
    const id = source.sourceId;
    if (this.readMarks.has(id) || this.readerStates.has(id)) return null;
    this.readerStates.set(id, { cursors: content.cursors, git: content.git });
    this.fromCache.add(id);
    if (content.lastGood === null) return null;
    this.readMarks.set(id, { read: 'cached', failureReason: null });
    return {
      source,
      result: { ...content.lastGood.result, source } as SourceReadResult,
      lastGoodAt: content.lastGood.at,
      origin: 'cache',
    };
  }

  private tableEntries(): TableEntry[] {
    const entries: TableEntry[] = [];
    for (const input of this.activeInputs) {
      const mark = this.readMarks.get(input.sourceId);
      if (!mark) continue;
      const row = this.sourceResults.get(input.sourceId);
      entries.push({
        source: input,
        read: mark.read,
        failureReason: mark.failureReason,
        result: row?.result ?? null,
        lastGoodAt: row?.lastGoodAt ?? null,
      });
    }
    return entries;
  }

  /** GET /sources: each registered source's status from the latest table. */
  private refreshStates(
    roles: ReadonlyMap<string, SourceRole | null>,
    projectKeys: ReadonlyMap<string, string>,
    statuses: ReadonlyMap<string, 'ok' | 'failed' | 'reading'>,
    at: string,
  ): void {
    const next = new Map<string, SourceState>();
    for (const reg of this.deps.settings.listSources()) {
      const shown = statuses.get(reg.sourceId);
      const before = this.states.get(reg.sourceId);
      if (!shown) {
        next.set(reg.sourceId, { ...(before ?? NOT_READ_YET), status: 'not-read-yet', role: null });
        continue;
      }
      const mark = this.readMarks.get(reg.sourceId);
      const sync = this.lastSyncs.get(reg.sourceId);
      const row = this.sourceResults.get(reg.sourceId);
      const failureReason =
        shown === 'failed'
          ? (mark?.failureReason ?? null)
          : shown === 'ok'
            ? (sync?.reason ?? null)
            : null;
      next.set(reg.sourceId, {
        status: shown,
        role: roles.get(reg.sourceId) ?? null,
        projectKey: projectKeys.get(reg.sourceId) ?? null,
        failureReason,
        failureMessage: sync?.message ?? null,
        // The time of the shown data: this read's for ok, the last good one otherwise.
        lastReadAt:
          shown === 'ok'
            ? (row?.lastGoodAt ?? at)
            : (before?.lastReadAt ?? row?.lastGoodAt ?? null),
      });
    }
    this.states = next;
  }

  /** BR315.2: the cache payload of one source now (its row, audit cursors and Git cache). */
  private cachePayload(source: SourceInput): Omit<CacheContent, 'realPath' | 'savedAt'> {
    const id = source.sourceId;
    const row = this.sourceResults.get(id);
    const state = this.readerStates.get(id);
    const cursors = new Map<string, AuditCursor>();
    for (const [key, cursor] of state?.cursors ?? []) {
      if ((cursor as { kind?: unknown }).kind === 'audit') cursors.set(key, cursor as AuditCursor);
    }
    return {
      sourceId: id,
      location: source.location,
      lastGood: row ? { at: row.lastGoodAt, result: row.result } : null,
      cursors,
      git: state?.git as GitHistoryCache | undefined,
    };
  }

  /**
   * BR315.2, BR315.5 (security-design.md SC-6): one write queue per source. The write holds the
   * generation and the source's token from now; read-cache.ts asks them again right before its
   * rename, so a clear or a removal in between keeps the file from coming back.
   */
  private scheduleWrite(source: SourceInput): void {
    const store = this.deps.readCache;
    if (!store || this.tableMode !== 'real') return;
    const id = source.sourceId;
    const payload = this.cachePayload(source);
    const generation = this.generation;
    const token = this.tokens.get(id) ?? 0;
    const isCurrent = (): boolean =>
      !this.closed &&
      generation === this.generation &&
      token === (this.tokens.get(id) ?? 0) &&
      this.deps.settings.getSettings().dataMode === 'real' &&
      this.deps.settings.listSources().some((r) => r.sourceId === id);
    const previous = this.writeQueues.get(id) ?? Promise.resolve();
    const next = previous
      .then(async () => {
        await nextTurn();
        if (!isCurrent()) return;
        const started = performance.now();
        const realPath = (await store.realPathOf(source.location)) ?? source.location;
        const text = encodeCache({ ...payload, realPath, savedAt: this.now().toISOString() });
        if (isTooLarge(text, this.deps.maxCacheBytes)) {
          await store.remove(id);
          this.logDiscard(id, 'cache-too-large');
          return;
        }
        if ((await store.write(id, text, isCurrent)) === 'written') {
          this.deps.logger.info(
            logLine('read-cache-written', {
              sourceId: id,
              bytes: Buffer.byteLength(text, 'utf8'),
              ms: Math.round(performance.now() - started),
            }),
            'read cache written',
          );
        }
      })
      .catch((err: unknown) => {
        // BR315.2: a failed write is one line; the read and the screen go on unchanged.
        this.deps.logger.warn(
          logLine('read-cache-write-failed', { sourceId: id, ...errorFields(err) }),
          'read cache write failed',
        );
      });
    this.writeQueues.set(id, next);
    void next.then(() => {
      if (this.writeQueues.get(id) === next) this.writeQueues.delete(id);
    });
  }

  /** BR311.3: after a removal, the source's pending writes, then its file and allowances go. */
  private async forgetFiles(sourceId: string): Promise<void> {
    try {
      await (this.writeQueues.get(sourceId) ?? Promise.resolve());
      await this.deps.readCache?.remove(sourceId);
      await this.deps.settings.removeLargeFilesOf?.(sourceId);
    } catch (err) {
      this.logError('source files removal failed', err);
    }
  }

  /** BR312.6: one progress line per source still being read. */
  private progressLines(): ReadProgress[] {
    const lines: ReadProgress[] = [];
    for (const h of this.onTimeHandles) {
      if (!h.isDone())
        lines.push({ sourceId: h.source.sourceId, phase: 'on-time', ...h.progress() });
    }
    for (const c of this.continuations.values()) {
      lines.push({
        sourceId: c.handle.source.sourceId,
        phase: 'continuing',
        ...c.handle.progress(),
      });
    }
    return lines;
  }

  private logRun(
    trigger: Trigger,
    mode: DataMode,
    started: number,
    handles: readonly SourceReadHandle[],
    results: readonly SourceReadResult[],
    discarded: boolean,
  ): void {
    const durationMs = Math.round(performance.now() - started);
    const roles = new Map(this.current.sources.map((s) => [s.sourceId, s.role] as const));
    const sources = results.map((r) => ({
      sourceId: r.source.sourceId,
      status: r.status,
      ...(r.status === 'failed' ? { reason: r.failureReason } : {}),
      // U15 (BR107.5): a plugin folder source never has a role.
      role:
        roles.get(r.source.sourceId) ??
        (isWorkspaceResult(r) && mode === 'demo' ? 'primary' : null),
    }));
    const files = { reused: 0, appended: 0, full: 0 };
    for (const h of handles) {
      const outcome = h.peek();
      if (!outcome || outcome.result.status !== 'ok') continue;
      files.reused += outcome.fileStats.reused;
      files.appended += outcome.fileStats.appended;
      files.full += outcome.fileStats.full;
    }
    this.deps.logger.info(
      {
        event: 'reread',
        trigger,
        mode,
        durationMs,
        sources,
        files,
        unreadable: discarded ? 0 : this.current.unreadableLines,
        ...(discarded ? { discarded: true } : {}),
      },
      `reread trigger=${trigger} mode=${mode} sources=${sources.length} ms=${durationMs}${discarded ? ' discarded' : ''}`,
    );
  }
}
