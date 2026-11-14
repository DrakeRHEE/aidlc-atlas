// U31 re-read manager test world (unit-test-instructions.md "모킹"): hand-driven read handles
// over real demo read results, a hand-driven clock for the on-time point, made-up settings with
// local sources (real mode) or the demo sources, and a memory log. No real file is read by the
// handles; the tests decide when each source finishes, stalls or keeps moving.
import { join } from 'node:path';
import type { Settings } from '../../../../src/shared/contracts/index.ts';
import type {
  LargeFileAllowance,
  ReadCacheStore,
  SourceRegistration,
} from '../../../../src/server/app-settings/index.ts';
import {
  isWorkspaceResult,
  readSources,
  type ReadOptions,
  type SourceInput,
  type SourceReadHandle,
  type SourceReadResult,
  type SourceRunOutcome,
} from '../../../../src/server/record-reader/index.ts';
import { RereadManager, type RereadDeps } from '../../../../src/server/reread/manager.ts';
import { DEMO_ROOT } from '../../../u1-walking-skeleton/server/helpers/demo.ts';
import { memoryLogger } from '../../../u1-walking-skeleton/server/helpers/log.ts';
import { manualClock } from './reader-fs.ts';

export const STALL_MS = 10_000;

/** Real results of two demo workspaces (read once), to give the fake handles data. */
export async function demoResults(): Promise<{
  orders: SourceReadResult;
  insights: SourceReadResult;
}> {
  const outcome = await readSources(
    ['orders', 'insights'].map((n) => ({
      sourceId: `demo:${n}`,
      kind: 'demo-fixture' as const,
      location: join(DEMO_ROOT, n),
    })),
    { claudeHome: join(DEMO_ROOT, 'no-claude') },
  );
  return { orders: outcome.results[0]!, insights: outcome.results[1]! };
}

/** `base` as the ok result of `source` (its own source and workspace source id). */
export function resultFor(source: SourceInput, base: SourceReadResult): SourceReadResult {
  if (!isWorkspaceResult(base)) throw new Error('expected a workspace result');
  return { ...base, source, workspace: { ...base.workspace, sourceId: source.sourceId } };
}

export interface FakeHandle extends SourceReadHandle {
  /** Ends the read with this result. */
  finish(result: SourceReadResult, extra?: Partial<SourceRunOutcome>): void;
  /** Counts as progress now (the stall time moves). */
  tick(): void;
  /** Rejects the read's promise (an error inside a continuation). */
  explode(error: unknown): void;
  setProgress(values: ReturnType<SourceReadHandle['progress']>): void;
  readonly aborted: () => boolean;
}

export function fakeHandle(source: SourceInput, now: () => number, iso: () => string): FakeHandle {
  let outcome: SourceRunOutcome | null = null;
  let aborted = false;
  let last = now();
  let values = { filesSeen: 0, filesDone: 0, bytesSeen: 0, bytesDone: 0 };
  let resolve!: (o: SourceRunOutcome) => void;
  let reject!: (e: unknown) => void;
  const done = new Promise<SourceRunOutcome>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  const settle = (result: SourceReadResult, extra: Partial<SourceRunOutcome> = {}): void => {
    if (outcome) return;
    outcome = {
      result,
      state: { cursors: new Map() },
      fileStats: { reused: 0, appended: 0, full: 1 },
      largeFiles: [],
      finishedAt: iso(),
      ...extra,
    };
    resolve(outcome);
  };
  return {
    source,
    done,
    isDone: () => outcome !== null,
    peek: () => outcome,
    lastProgressAt: () => last,
    progress: () => values,
    isStalled: (at) => outcome === null && at - last >= STALL_MS,
    stall: () =>
      settle({ source, status: 'failed', failureReason: 'timeout', issues: [], durationMs: 1 }),
    abort: () => {
      aborted = true;
    },
    finish: settle,
    tick: () => {
      last = now();
    },
    explode: (error) => reject(error),
    setProgress: (v) => {
      values = v;
    },
    aborted: () => aborted,
  };
}

export interface WorldOptions {
  readonly mode?: Settings['dataMode'];
  readonly regs?: SourceRegistration[];
  readonly demo?: readonly SourceInput[];
  readonly readCache?: ReadCacheStore;
  readonly extra?: Partial<RereadDeps>;
}

/** A manager over fake handles; `starts` records each read's sources and options. */
export function managerWorld(options: WorldOptions = {}) {
  const time = manualClock(1_000_000);
  const log = memoryLogger('debug');
  let settings: Settings = {
    language: 'ko',
    theme: 'light',
    dataMode: options.mode ?? 'demo',
    autoIntervalMinutes: 5,
  };
  let regs: SourceRegistration[] = [...(options.regs ?? [])];
  let allowances: LargeFileAllowance[] = [];
  const starts: Array<{ ids: string[]; options: ReadOptions; handles: FakeHandle[] }> = [];
  const iso = () => new Date(Date.UTC(2026, 10, 14) + time.now()).toISOString();
  const manager = new RereadManager({
    settings: {
      getSettings: () => settings,
      listSources: () => regs,
      listLargeFiles: () => allowances,
      removeLargeFilesOf: async (id) => {
        allowances = allowances.filter((a) => a.sourceId !== id);
      },
    },
    demoSources: async () => options.demo ?? [],
    git: {
      sync: async () => {
        throw new Error('network must not be used');
      },
      cloneDir: (id) => `/clones/${id}`,
      isUsable: async () => false,
      abort: () => undefined,
      removeClone: async () => undefined,
    },
    logger: log.logger,
    clock: time.clock,
    now: () => new Date(Date.parse(iso())),
    startReads: (sources, readOptions) => {
      const handles = sources.map((s) => fakeHandle(s, time.now, iso));
      starts.push({ ids: sources.map((s) => s.sourceId), options: readOptions, handles });
      return handles;
    },
    ...(options.readCache ? { readCache: options.readCache } : {}),
    ...options.extra,
  });
  return {
    manager,
    time,
    log,
    starts,
    /** The handles of the latest read, by source id. */
    latest: (id: string): FakeHandle => {
      const read = starts.at(-1);
      const handle = read?.handles.find((h) => h.source.sourceId === id);
      if (!handle) throw new Error(`no handle for ${id} in the latest read`);
      return handle;
    },
    setMode: (mode: Settings['dataMode']) => {
      const before = settings;
      settings = { ...settings, dataMode: mode };
      manager.settingsChanged(before, settings);
    },
    setRegs: (next: SourceRegistration[]) => {
      regs = [...next];
    },
    setAllowances: (next: LargeFileAllowance[]) => {
      allowances = [...next];
    },
    allowances: () => allowances,
  };
}

/** Lets the manager's awaits run (a few loop turns). */
export async function turns(n = 10): Promise<void> {
  for (let i = 0; i < n; i += 1) await new Promise((r) => setImmediate(r));
}

export const local = (n: number, location: string): SourceRegistration => ({
  sourceId: `local-${String(n).padStart(12, '0')}`,
  kind: 'local',
  location,
  tokenEnvVar: null,
  registeredAt: `2026-11-0${n}T00:00:00.000Z`,
});

export const inputOf = (reg: SourceRegistration): SourceInput => ({
  sourceId: reg.sourceId,
  kind: reg.kind,
  location: reg.location,
  registeredAt: reg.registeredAt,
});
