// U9 TraceIndex (BR92.1, BR92.3; performance-design.md sections 2-5; reliability-design.md
// sections 2-3; observability-design.md): the trace chains and the list summary over the
// current snapshot. Nothing is read at start-up or on a re-read (ADR-004).
//   - Detail: an intent's chain is read and built on its first request and kept in an LRU (20
//     chains and 50,000 coverage lines at most). Requests for the same intent while it is read
//     share one promise; the result goes into the cache first, then leaves the reading map.
//   - Per snapshot one slot: a new snapshotId (seen by a request or by the 1 s watch) aborts the
//     old slot's signal, empties the LRU and the list summary; the per-intent summary reuse map
//     stays (signature = file paths, sizes and times + the stage progress lines).
//   - List summary (ADR-004 supplement): built while idle - 5 s after the last snapshot change
//     (also 5 s after start()) - or on the first /trace/intents request, never put into the LRU;
//     it yields to the event loop after every intent.
//   - Each source has its own trace limiter (4 jobs); each intent read has a 10 s limit on top
//     of the snapshot signal (AbortSignal.any), so a slow intent leaves read issues and never
//     stops the source.
//   - One snapshot per answer: a request reads the id, awaits, compares; an AbortError or a
//     changed id starts again, five times at most, then 409.
import { createHash } from 'node:crypto';
import {
  lookupKey,
  RETRY,
  withStableSnapshot,
  type Snapshot,
  type SnapshotStore,
} from '../snapshot/index.ts';
import {
  createSafeFs,
  createTraceLimiter,
  isAbortError,
  readIntentTrace,
  statIntentTrace,
  TRACE_READS_PER_SOURCE,
  TRACE_TIMEOUT_MS,
  traceAbortError,
  type RootedFs,
  type SafeFs,
  type SourceInput,
  type TraceFileStat,
  type TraceLimiter,
  type TraceTarget,
} from '../record-reader/index.ts';
import { HttpError } from '../http/errors.ts';
import {
  toStatusGroup,
  type FrGauge,
  type IntentSummary,
  type NfrGauge,
  type StageChecklistItem,
  type TraceListRow,
} from '../../shared/contracts/index.ts';
import { buildChain, summarizeChain, type ChainSummary, type TraceChain } from './chain/index.ts';
import {
  decideTraceState,
  deriveCodeGenReadUncertain,
  isCodeGenTraceabilityPath,
} from './trace-state.ts';

export const DETAIL_CACHE_SIZE = 20;
export const DETAIL_CACHE_LINES = 50_000;
export const WATCH_MS = 1_000;
export const IDLE_MS = 5_000;
export const SLOW_MS = 1_000;
export const LIST_SLOW_MS = 5_000;
/**
 * Intents summarized side by side while the list is built: twice the per-source limiter, so
 * its four places stay busy while an intent is being judged, and few large intents are held at
 * once (NFR1.35 peak).
 */
export const LIST_CONCURRENCY = 8;

/** The pino methods U9 uses. */
export interface TraceLogger {
  debug(obj: object, msg: string): void;
  info(obj: object, msg: string): void;
  warn(obj: object, msg: string): void;
}

/** The part of U3's C11 DirectoryQuery U9 uses (names of the list rows). */
export interface TraceDirectoryDoor {
  listIntents(): Promise<IntentSummary[]>;
}

export interface TraceIndexOptions {
  readonly store: SnapshotStore;
  readonly directory: TraceDirectoryDoor;
  readonly logger?: TraceLogger;
  /** File access per source (tests; main.ts passes readOptions.fsFor). Default the real fs. */
  readonly fsFor?: (source: SourceInput) => SafeFs;
  readonly watchMs?: number;
  readonly idleMs?: number;
  /** One intent's read limit (default 10 s). */
  readonly intentTimeoutMs?: number;
  readonly slowMs?: number;
  readonly listSlowMs?: number;
  readonly readsPerSource?: number;
  readonly detailCacheSize?: number;
  readonly detailCacheLines?: number;
  /** Clock for elapsed times (tests); default performance.now. */
  readonly now?: () => number;
}

/** The list summary of one intent (BR92.3; U20 adds the code-generation boolean, NFR6.204). */
export interface IntentTraceSummary {
  readonly hasTrace: boolean;
  readonly topFr: FrGauge;
  readonly subFr: FrGauge;
  readonly nfr: NfrGauge;
  readonly brokenCount: number;
  /** U20 (BR123.1): any read files[].relativePath is a unit's code-generation traceability file. */
  readonly hasCodeGenTraceability: boolean;
  /** U26 (BR241.5, NFR1.263): the same read's issues may hide a code-generation file. */
  readonly codeGenReadUncertain: boolean;
}

/** U26: the two read-time judgement inputs every cache structure carries side by side. */
interface CodeGenFlags {
  readonly hasCodeGenTraceability: boolean;
  readonly codeGenReadUncertain: boolean;
}

/**
 * The read-time inputs of the judgement over one read (BR123.1, BR241.5; NFR1.261): computed
 * once where the whole records are still at hand - the issue list is the full one, not the 200
 * a C15 answer carries - and never again on a cache hit.
 */
function codeGenFlagsOf(
  records: {
    readonly files: readonly { readonly relativePath: string }[];
    readonly issues: readonly unknown[];
  },
  intentDirRelative: string,
): CodeGenFlags {
  return {
    hasCodeGenTraceability: records.files.some((f) => isCodeGenTraceabilityPath(f.relativePath)),
    codeGenReadUncertain: deriveCodeGenReadUncertain(records.issues, intentDirRelative),
  };
}

/** 409 after five snapshot changes in a row (the route logs trace-retry-exhausted). */
export class TraceRetryError extends HttpError {
  constructor() {
    super(409, 'READ_IN_PROGRESS');
  }
}

interface IntentPlace {
  readonly target: TraceTarget;
  readonly source: SourceInput;
  readonly checklist: readonly StageChecklistItem[];
}

interface Slot {
  readonly snapshot: Snapshot;
  readonly controller: AbortController;
  places: Map<string, IntentPlace> | null;
  readonly fsBySource: Map<string, Promise<RootedFs>>;
  list: TraceListRow[] | null;
  listPromise: Promise<TraceListRow[]> | null;
  readonly reading: Map<string, Promise<ChainWithCodeGen>>;
}

interface CachedChain {
  readonly snapshotId: string;
  readonly chain: TraceChain;
  /** U20 (NFR6.204): carried beside the chain - chain/** types stay untouched (BR123.3). */
  readonly hasCodeGenTraceability: boolean;
  /** U26 (NFR1.263): carried the same way, so an LRU hit answers what the read did. */
  readonly codeGenReadUncertain: boolean;
}

/** U20: a chain answered with the booleans the judgement needs (completed stays answer-time). */
export interface ChainWithCodeGen {
  readonly chain: TraceChain;
  readonly hasCodeGenTraceability: boolean;
  /** U26 (BR241.5). */
  readonly codeGenReadUncertain: boolean;
}

const ZERO_FR: FrGauge = {
  numerator: 0,
  denominator: 0,
  notApplicable: 0,
  cannotJudge: 0,
  inProgress: 0,
  broken: 0,
};
const ZERO_NFR: NfrGauge = {
  numerator: 0,
  denominator: 0,
  notMet: 0,
  unverified: 0,
  notApplicable: 0,
  unknown: 0,
};
const EMPTY_SUMMARY: IntentTraceSummary = {
  hasTrace: false,
  topFr: ZERO_FR,
  subFr: ZERO_FR,
  nfr: ZERO_NFR,
  brokenCount: 0,
  hasCodeGenTraceability: false,
  codeGenReadUncertain: false,
};

const summaryOf = (chain: ChainSummary, flags: CodeGenFlags): IntentTraceSummary => ({
  hasTrace: chain.hasTrace,
  topFr: chain.gauges.topFr,
  subFr: chain.gauges.subFr,
  nfr: chain.gauges.nfr,
  brokenCount: chain.brokenCount,
  hasCodeGenTraceability: flags.hasCodeGenTraceability,
  codeGenReadUncertain: flags.codeGenReadUncertain,
});

/** performance-design.md section 4: the reuse signature of an intent's trace records. */
export function signatureOf(
  stats: readonly TraceFileStat[],
  checklist: readonly StageChecklistItem[],
): string {
  const hash = createHash('sha256');
  for (const s of stats) hash.update(`${s.relativePath}\u0000${s.size}\u0000${s.mtimeMs}\n`);
  hash.update('\u0001');
  for (const c of checklist) hash.update(`${c.stage}\u0000${c.mark}\u0000${c.mode ?? ''}\n`);
  return hash.digest('base64url');
}

const collator = new Intl.Collator('ko', { sensitivity: 'base', numeric: true });
const yieldToLoop = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

export class TraceIndex {
  private readonly options: TraceIndexOptions;
  private slot: Slot | null = null;
  private readonly lru = new Map<string, CachedChain>();
  private lruLines = 0;
  private readonly reuse = new Map<string, { signature: string; summary: IntentTraceSummary }>();
  private readonly limiters = new Map<string, TraceLimiter>();
  private readonly inflight = new Set<Promise<unknown>>();
  private watch: ReturnType<typeof setInterval> | null = null;
  private idle: ReturnType<typeof setTimeout> | null = null;
  private lastSeen: string | null = null;
  private closed = false;
  /** Counters for tests: chains read and built (detail and list), list builds. */
  readonly counts = { detailReads: 0, listReads: 0, listBuilds: 0, reused: 0 };

  constructor(options: TraceIndexOptions) {
    this.options = options;
  }

  private now(): number {
    return this.options.now?.() ?? performance.now();
  }

  /** Detail chains kept now (tests). */
  get cachedChains(): number {
    return this.lru.size;
  }

  get cachedLines(): number {
    return this.lruLines;
  }

  /** Intent summaries kept for reuse (tests). */
  get reusedSummaries(): number {
    return this.reuse.size;
  }

  // ---- snapshot slots -------------------------------------------------------------------

  private slotFor(snapshot: Snapshot): Slot {
    if (this.slot?.snapshot.snapshotId !== snapshot.snapshotId) this.reset(snapshot);
    return this.slot!;
  }

  /** A new snapshot: abort the old slot's work, drop the per-snapshot caches (not the reuse map). */
  private reset(snapshot: Snapshot): void {
    this.slot?.controller.abort();
    this.slot = {
      snapshot,
      controller: new AbortController(),
      places: null,
      fsBySource: new Map(),
      list: null,
      listPromise: null,
      reading: new Map(),
    };
    this.lru.clear();
    this.lruLines = 0;
  }

  private placeOf(slot: Slot, intentKey: string): IntentPlace | undefined {
    if (slot.places === null) {
      const places = new Map<string, IntentPlace>();
      for (const ws of slot.snapshot.workspaces) {
        const kind = slot.snapshot.sources.find((s) => s.sourceId === ws.sourceId)?.kind ?? 'local';
        const source: SourceInput = { sourceId: ws.sourceId, kind, location: ws.rootPath };
        for (const space of ws.spaces) {
          for (const record of space.intents) {
            places.set(`${ws.projectKey}/${space.name}/${record.dirName}`, {
              target: {
                sourceId: ws.sourceId,
                workspaceRoot: ws.rootPath,
                intentDirRelative: `aidlc/spaces/${space.name}/intents/${record.dirName}`,
              },
              source,
              checklist: record.stageChecklist ?? [],
            });
          }
        }
      }
      slot.places = places;
    }
    return slot.places.get(intentKey);
  }

  private limiterOf(sourceId: string): TraceLimiter {
    let limiter = this.limiters.get(sourceId);
    if (!limiter) {
      limiter = createTraceLimiter(this.options.readsPerSource ?? TRACE_READS_PER_SOURCE);
      this.limiters.set(sourceId, limiter);
    }
    return limiter;
  }

  private fsOf(slot: Slot, place: IntentPlace): Promise<RootedFs> {
    let fs = slot.fsBySource.get(place.source.sourceId);
    if (!fs) {
      const sourceId = place.source.sourceId;
      const made = createSafeFs(place.target.workspaceRoot, this.options.fsFor?.(place.source));
      // A failed root lookup is not kept: the next request of this snapshot tries again.
      made.catch(() => {
        if (slot.fsBySource.get(sourceId) === made) slot.fsBySource.delete(sourceId);
      });
      slot.fsBySource.set(sourceId, made);
      fs = made;
    }
    return fs;
  }

  private track<T>(promise: Promise<T>): Promise<T> {
    this.inflight.add(promise);
    const done = (): void => {
      this.inflight.delete(promise);
    };
    promise.then(done, done);
    return promise;
  }

  // ---- reading one intent ---------------------------------------------------------------

  private async readRecords(slot: Slot, place: IntentPlace) {
    const signal = slot.controller.signal;
    const fs = await this.fsOf(slot, place);
    if (signal.aborted) throw traceAbortError();
    return readIntentTrace(place.target, {
      fs,
      limiter: this.limiterOf(place.source.sourceId),
      signal,
      timeoutMs: this.options.intentTimeoutMs ?? TRACE_TIMEOUT_MS,
    });
  }

  /** Detail: read and build the whole chain (trace-built / trace-slow log lines). */
  private async readChain(slot: Slot, intentKey: string) {
    const place = this.placeOf(slot, intentKey);
    if (!place) return null;
    const started = this.now();
    const records = await this.readRecords(slot, place);
    const read = this.now();
    // U20 (BR123.1, NFR1.201): judged over the files actually read, before the chain result
    // drops the file list. O(files) path comparison once per read. U26 (BR241.5, NFR1.261):
    // the read uncertainty beside it, over the whole issue list (the chain keeps only 200).
    const flags = codeGenFlagsOf(records, place.target.intentDirRelative);
    const chain = buildChain(records, place.checklist, place.target.intentDirRelative);
    const computed = this.now();
    this.counts.detailReads += 1;
    const line = {
      event: 'trace-built',
      files: records.files.length,
      rows: records.matrix.rows.length,
      issues: records.issues.length,
      readMs: Math.round(read - started),
      computeMs: Math.round(computed - read),
    };
    this.options.logger?.debug(line, 'trace-built');
    if (computed - started > (this.options.slowMs ?? SLOW_MS)) {
      this.options.logger?.warn({ ...line, event: 'trace-slow' }, 'trace-slow');
    }
    return {
      chain,
      ...flags,
      signature: signatureOf(records.stats, place.checklist),
    };
  }

  /** List: read and judge only (no rows kept, nothing put into the detail LRU). */
  private async readSummary(slot: Slot, place: IntentPlace) {
    const records = await this.readRecords(slot, place);
    this.counts.listReads += 1;
    // U20 (BR123.1): same read-time judgement as the detail path, so C15 and C17 agree.
    // U26 (BR241.5): the read uncertainty from the same whole issue list.
    const flags = codeGenFlagsOf(records, place.target.intentDirRelative);
    return {
      summary: summaryOf(summarizeChain(records, place.checklist), flags),
      signature: signatureOf(records.stats, place.checklist),
    };
  }

  private remember(intentKey: string, entry: CachedChain): void {
    const old = this.lru.get(intentKey);
    if (old) {
      this.lru.delete(intentKey);
      this.lruLines -= old.chain.lineCount;
    }
    this.lru.set(intentKey, entry);
    this.lruLines += entry.chain.lineCount;
    const size = this.options.detailCacheSize ?? DETAIL_CACHE_SIZE;
    const lines = this.options.detailCacheLines ?? DETAIL_CACHE_LINES;
    while (this.lru.size > 1 && (this.lru.size > size || this.lruLines > lines)) {
      const [oldestKey, oldest] = this.lru.entries().next().value as [string, CachedChain];
      this.lru.delete(oldestKey);
      this.lruLines -= oldest.chain.lineCount;
    }
  }

  private cached(slot: Slot, intentKey: string): ChainWithCodeGen | null {
    const hit = this.lru.get(intentKey);
    if (!hit || hit.snapshotId !== slot.snapshot.snapshotId) return null;
    // Most recently used last.
    this.lru.delete(intentKey);
    this.lru.set(intentKey, hit);
    return {
      chain: hit.chain,
      hasCodeGenTraceability: hit.hasCodeGenTraceability,
      codeGenReadUncertain: hit.codeGenReadUncertain,
    };
  }

  /** One snapshot's chain of one intent (throws AbortError when the snapshot changes). */
  private chainOf(slot: Slot, intentKey: string): Promise<ChainWithCodeGen> {
    const hit = this.cached(slot, intentKey);
    if (hit) return Promise.resolve(hit);
    const pending = slot.reading.get(intentKey);
    if (pending) return pending;
    const work = this.readChain(slot, intentKey).then(
      (result) => {
        const chain =
          result?.chain ??
          buildChain(
            {
              files: [],
              unitFolders: [],
              matrix: { relativePath: null, rows: [] },
              issues: [],
              stats: [],
            },
            [],
            '',
          );
        // An unknown place reads nothing: an empty chain (none) with both flags false.
        const flags: CodeGenFlags = {
          hasCodeGenTraceability: result?.hasCodeGenTraceability ?? false,
          codeGenReadUncertain: result?.codeGenReadUncertain ?? false,
        };
        if (this.slot === slot && !slot.controller.signal.aborted) {
          this.remember(intentKey, { snapshotId: slot.snapshot.snapshotId, chain, ...flags });
          if (result) {
            // U26 (BR241.4): the detail -> list cross path carries the uncertainty too.
            this.reuse.set(intentKey, {
              signature: result.signature,
              summary: summaryOf(chain, flags),
            });
          }
        }
        slot.reading.delete(intentKey);
        return { chain, ...flags };
      },
      (err: unknown) => {
        slot.reading.delete(intentKey);
        throw err;
      },
    );
    slot.reading.set(intentKey, work);
    return this.track(work);
  }

  /** C15 / C16: the current snapshot's chain of one intent (404 for an unknown intent). */
  async view(intentKey: string): Promise<ChainWithCodeGen & { snapshot: Snapshot }> {
    return withStableSnapshot(
      async () => {
        const snapshot = this.options.store.get();
        if (!lookupKey(snapshot.index.intentByKey, intentKey)) {
          throw new HttpError(404, 'NOT_FOUND');
        }
        let answer: ChainWithCodeGen;
        try {
          answer = await this.chainOf(this.slotFor(snapshot), intentKey);
        } catch (err) {
          if (isAbortError(err)) return RETRY;
          throw err;
        }
        if (this.options.store.get().snapshotId !== snapshot.snapshotId) return RETRY;
        return { ...answer, snapshot };
      },
      { exhausted: () => new TraceRetryError() },
    );
  }

  // ---- the list summary -----------------------------------------------------------------

  private async summarize(slot: Slot, intentKey: string): Promise<IntentTraceSummary> {
    const hit = this.cached(slot, intentKey);
    // U26 (BR241.4): the list's LRU-hit path carries the cached uncertainty.
    if (hit) return summaryOf(hit.chain, hit);
    const place = this.placeOf(slot, intentKey);
    if (!place) return EMPTY_SUMMARY;
    const signal = slot.controller.signal;
    try {
      const previous = this.reuse.get(intentKey);
      if (previous) {
        const fs = await this.fsOf(slot, place);
        const stats = await statIntentTrace(place.target, {
          fs,
          limiter: this.limiterOf(place.source.sourceId),
          signal,
        });
        if (signatureOf(stats, place.checklist) === previous.signature) {
          this.counts.reused += 1;
          return previous.summary;
        }
      }
      const result = await this.readSummary(slot, place);
      if (!signal.aborted) this.reuse.set(intentKey, result);
      return result.summary;
    } catch (err) {
      if (isAbortError(err) && signal.aborted) throw err;
      // reliability-design.md section 2: one intent failing leaves its row without trace. The
      // line names the event only (no key, path or value, observability-design.md).
      this.options.logger?.warn({ event: 'trace-summary-failed' }, 'trace-summary-failed');
      return EMPTY_SUMMARY;
    }
  }

  private async buildList(slot: Slot): Promise<TraceListRow[]> {
    const started = this.now();
    const signal = slot.controller.signal;
    const names = new Map(
      (await this.options.directory.listIntents()).map((i) => [i.intentKey, i]),
    );
    if (signal.aborted) throw traceAbortError();
    const intents = slot.snapshot.intents;
    const summaries: IntentTraceSummary[] = new Array<IntentTraceSummary>(intents.length);
    let next = 0;
    const worker = async (): Promise<void> => {
      while (next < intents.length) {
        const i = next;
        next += 1;
        summaries[i] = await this.summarize(slot, intents[i]!.intentKey);
        await yieldToLoop();
        if (signal.aborted) throw traceAbortError();
      }
    };
    // Every worker settles before the build does, so close() never leaves a read running.
    const settled = await Promise.allSettled(
      Array.from({ length: Math.min(LIST_CONCURRENCY, intents.length) }, worker),
    );
    const failed = settled.find((s) => s.status === 'rejected');
    if (failed) throw (failed as PromiseRejectedResult).reason;
    const keys = new Set(intents.map((i) => i.intentKey));
    for (const key of [...this.reuse.keys()]) if (!keys.has(key)) this.reuse.delete(key);
    const rows = intents.map((intent, i): TraceListRow => {
      const named = names.get(intent.intentKey) ?? intent;
      const summary = summaries[i] ?? EMPTY_SUMMARY;
      const base = {
        intentKey: intent.intentKey,
        label: named.label,
        orgName: named.orgName ?? null,
        projectName: named.projectName,
        spaceName: named.spaceName,
        hasTrace: summary.hasTrace,
        completed: toStatusGroup(intent.status) === 'complete',
      };
      // U20 (BR123.2, C38): always filled; completed is this snapshot's judgement (the same
      // toStatusGroup the row itself carries), so the C17 row and the C15 answer agree.
      // U26 (BR241.2): the stored read uncertainty is passed on, never recomputed here.
      const traceState = decideTraceState({
        completed: base.completed,
        hasTrace: summary.hasTrace,
        hasCodeGenTraceability: summary.hasCodeGenTraceability,
        codeGenReadUncertain: summary.codeGenReadUncertain,
      });
      return summary.hasTrace
        ? {
            ...base,
            topFr: summary.topFr,
            subFr: summary.subFr,
            nfrMet: summary.nfr,
            brokenCount: summary.brokenCount,
            traceState,
          }
        : { ...base, brokenCount: 0, traceState };
    });
    rows.sort(
      (a, b) =>
        b.brokenCount - a.brokenCount ||
        collator.compare(a.label, b.label) ||
        (a.intentKey < b.intentKey ? -1 : a.intentKey > b.intentKey ? 1 : 0),
    );
    this.counts.listBuilds += 1;
    const ms = Math.round(this.now() - started);
    const line = { event: 'trace-list-built', intents: rows.length, ms };
    this.options.logger?.debug(line, 'trace-list-built');
    if (ms > (this.options.listSlowMs ?? LIST_SLOW_MS)) {
      this.options.logger?.warn({ ...line, event: 'trace-list-slow' }, 'trace-list-slow');
    }
    return rows;
  }

  /** The list summary of one snapshot: built once, shared by every waiting request. */
  private listOf(slot: Slot): Promise<TraceListRow[]> {
    if (slot.list) return Promise.resolve(slot.list);
    if (slot.listPromise) return slot.listPromise;
    const work = this.buildList(slot).then(
      (rows) => {
        if (this.slot === slot && !slot.controller.signal.aborted) slot.list = rows;
        slot.listPromise = null;
        return rows;
      },
      (err: unknown) => {
        slot.listPromise = null;
        throw err;
      },
    );
    slot.listPromise = work;
    return this.track(work);
  }

  /** C17: the current snapshot's list summary (waits for a build that is under way). */
  async list(): Promise<{ rows: TraceListRow[]; snapshot: Snapshot }> {
    return withStableSnapshot(
      async () => {
        const snapshot = this.options.store.get();
        let rows: TraceListRow[];
        try {
          rows = await this.listOf(this.slotFor(snapshot));
        } catch (err) {
          if (isAbortError(err)) return RETRY;
          throw err;
        }
        if (this.options.store.get().snapshotId !== snapshot.snapshotId) return RETRY;
        return { rows, snapshot };
      },
      { exhausted: () => new TraceRetryError() },
    );
  }

  /** Builds the list summary of the current snapshot now (the idle build; tests call it). */
  prebuild(): Promise<TraceListRow[]> {
    return this.listOf(this.slotFor(this.options.store.get()));
  }

  // ---- idle watch -----------------------------------------------------------------------

  private check(): void {
    if (this.closed) return;
    const snapshot = this.options.store.get();
    if (snapshot.snapshotId === this.lastSeen) return;
    this.lastSeen = snapshot.snapshotId;
    if (this.slot && this.slot.snapshot.snapshotId !== snapshot.snapshotId) this.reset(snapshot);
    if (this.idle) clearTimeout(this.idle);
    const id = snapshot.snapshotId;
    this.idle = setTimeout(() => {
      this.idle = null;
      if (this.closed || this.options.store.get().snapshotId !== id) return;
      // An aborted or failed idle build is simply done again later or on request.
      this.prebuild().catch(() => undefined);
    }, this.options.idleMs ?? IDLE_MS);
    this.idle.unref();
  }

  /** Starts the 1 s snapshot watch (after the server listens). */
  start(): void {
    if (this.watch || this.closed) return;
    this.watch = setInterval(() => this.check(), this.options.watchMs ?? WATCH_MS);
    this.watch.unref();
    this.check();
  }

  /** Stops the watch and the idle timer, aborts the work under way and waits for it. */
  async close(): Promise<void> {
    this.closed = true;
    if (this.watch) clearInterval(this.watch);
    if (this.idle) clearTimeout(this.idle);
    this.watch = null;
    this.idle = null;
    this.slot?.controller.abort();
    await Promise.allSettled([...this.inflight]);
  }
}
