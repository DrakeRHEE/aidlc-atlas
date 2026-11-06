// U9 assembly (C13: one route plugin passed to createApp by main.ts; infrastructure-specification
// "연결"): the TraceIndex over the current snapshot and U3's C11 door, and the C15-C17 routes.
// Nothing is read here; the 1 s watch starts with start() after the server listens, and
// close() stops it, aborts the work under way and waits for it. Only src/server/main.ts (and
// the tests) import this file.
import type { RoutePlugin } from '../http/app.ts';
import type { SafeFs, SourceInput } from '../record-reader/index.ts';
import type { SnapshotStore } from '../snapshot/index.ts';
import { TraceIndex, type TraceDirectoryDoor, type TraceLogger } from './index.ts';
import { u9Routes } from './routes.ts';

export interface U9Options {
  readonly store: SnapshotStore;
  /** U3's C11 door (u3.directory). */
  readonly directory: TraceDirectoryDoor;
  readonly logger: TraceLogger;
  /** main.ts passes options.readOptions?.fsFor (tests); default the real file system. */
  readonly fsFor?: (source: SourceInput) => SafeFs;
  /** Snapshot watch period (default 1 s) and idle wait before the list build (default 5 s). */
  readonly watchMs?: number;
  readonly idleMs?: number;
  /** Clock for elapsed times (tests). */
  readonly now?: () => number;
  /** Tests: one intent's read limit, slow-log limits. */
  readonly intentTimeoutMs?: number;
  readonly slowMs?: number;
  readonly listSlowMs?: number;
}

export interface U9Unit {
  readonly routes: RoutePlugin;
  readonly index: TraceIndex;
  start(): void;
  close(): Promise<void>;
}

export function createU9(options: U9Options): U9Unit {
  const index = new TraceIndex(options);
  return {
    routes: { plugin: u9Routes, options: { index, logger: options.logger } },
    index,
    start: () => index.start(),
    close: () => index.close(),
  };
}
