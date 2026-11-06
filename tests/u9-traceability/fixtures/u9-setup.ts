// U9 service and route test setup (unit-test-instructions.md): a temporary workspace written in
// the real AI-DLC shape (intents.json, state files, trace records - made-up values), the real
// readSources snapshot over it, a swappable store, a DirectoryQuery double answering from the
// store, and the U1 + U9 routes on Fastify (inject). Options shorten the watch and idle times.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { createApp } from '../../../src/server/http/app.ts';
import type { SafeFs, SourceInput } from '../../../src/server/record-reader/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { loadSnapshot } from '../../../src/server/snapshot/load.ts';
import { u1Routes } from '../../../src/server/u1-walking-skeleton/routes.ts';
import { createU9, type U9Unit } from '../../../src/server/u9-traceability/register.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { mutableStore } from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';

export const HOST = '127.0.0.1:4780';

/** One made-up intent: its folder name, list status, stage marks and trace files. */
export interface IntentSpec {
  readonly dirName: string;
  readonly status?: string;
  /** [stage, mark] lines of Stage Progress (default: the chain stages all 'x'). */
  readonly stages?: readonly (readonly [string, string])[];
  /** Files relative to the intent folder. */
  readonly files?: Readonly<Record<string, string>>;
}

export const CHAIN_STAGES_DONE: readonly (readonly [string, string])[] = [
  ['requirements-analysis', 'x'],
  ['user-stories', 'x'],
  ['functional-design', 'x'],
  ['code-generation', 'x'],
  ['build-and-test', 'x'],
];

/** A state file the reader accepts (State Version 8) with the given Stage Progress lines. */
export function stateMd(stages: readonly (readonly [string, string])[]): string {
  return [
    '# AI-DLC State Tracking',
    '',
    '## Project Information',
    '- **Project**: 지어낸 시험 인텐트',
    '- **Scope**: feature',
    '- **Start Date**: 2026-10-01T00:00:00Z',
    '- **State Version**: 8',
    '',
    '## Stage Progress',
    '### CONSTRUCTION PHASE',
    ...stages.map(([stage, mark]) => `- [${mark}] ${stage} — ${mark === 'S' ? 'SKIP' : 'EXECUTE'}`),
    '',
    '## Current Status',
    '- **Status**: Running',
    '',
  ].join('\n');
}

const writeAt = (path: string, content: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};

export function writeIntent(root: string, space: string, intent: IntentSpec): void {
  const dir = join(root, 'aidlc', 'spaces', space, 'intents', intent.dirName);
  writeAt(join(dir, 'aidlc-state.md'), stateMd(intent.stages ?? CHAIN_STAGES_DONE));
  for (const [rel, content] of Object.entries(intent.files ?? {})) writeAt(join(dir, rel), content);
}

/** Writes a workspace with one space and its intents.json. */
export function writeWorkspace(
  root: string,
  intents: readonly IntentSpec[],
  space = 'default',
): void {
  const list = intents.map((intent, i) => ({
    uuid: `0199${String(i).padStart(4, '0')}-0000-7000-8000-000000000000`,
    slug: intent.dirName.replace(/^\d+-/, ''),
    dirName: intent.dirName,
    scope: 'feature',
    status: intent.status ?? 'in-flight',
  }));
  writeAt(
    join(root, 'aidlc', 'spaces', space, 'intents', 'intents.json'),
    JSON.stringify(list, null, 2),
  );
  for (const intent of intents) writeIntent(root, space, intent);
}

export const SOURCE_ID = 'local:u9-test';

export function sourceOf(root: string): SourceInput {
  return { sourceId: SOURCE_ID, kind: 'local', location: root };
}

/** The real reader's snapshot of a temporary workspace (real mode). */
export async function readWorkspace(
  root: string,
  snapshotId: string,
  timeoutMs?: number,
): Promise<Snapshot> {
  const timeout = timeoutMs === undefined ? {} : { timeoutMs };
  return (await loadSnapshot([sourceOf(root)], { dataMode: 'real', snapshotId, ...timeout }))
    .snapshot;
}

export interface U9App {
  readonly app: FastifyInstance;
  readonly store: ReturnType<typeof mutableStore>;
  readonly u9: U9Unit;
  readonly log: MemoryLog;
  cleanup(): Promise<void>;
}

export interface U9AppOptions {
  readonly fsFor?: (source: SourceInput) => SafeFs;
  readonly watchMs?: number;
  readonly idleMs?: number;
  readonly intentTimeoutMs?: number;
  readonly slowMs?: number;
  readonly listSlowMs?: number;
  readonly level?: string;
}

export async function u9App(snapshot: Snapshot, options: U9AppOptions = {}): Promise<U9App> {
  const store = mutableStore(snapshot);
  const log = memoryLogger(options.level ?? 'debug');
  const u9 = createU9({
    store,
    directory: { listIntents: async () => [...store.get().intents] },
    logger: log.logger,
    ...options,
  });
  const app = await createApp({
    port: 4780,
    logger: log.logger,
    routes: [{ plugin: u1Routes, options: { store, appVersion: '0.1.0' } }, u9.routes],
  });
  return {
    app,
    store,
    u9,
    log,
    cleanup: async () => {
      await u9.close();
      await app.close();
    },
  };
}

export interface Answer {
  readonly status: number;
  readonly body: {
    data?: unknown;
    meta?: Record<string, unknown>;
    error?: { code: string; details?: Record<string, unknown> };
  };
  readonly headers: Record<string, unknown>;
  readonly text: string;
}

export async function call(app: FastifyInstance, url: string): Promise<Answer> {
  const res = await app.inject({ method: 'GET', url, headers: { host: HOST } });
  let body: Answer['body'] = {};
  try {
    body = res.body ? (JSON.parse(res.body) as Answer['body']) : {};
  } catch {
    body = {};
  }
  return { status: res.statusCode, body, headers: res.headers, text: res.body };
}

export interface TempWorkspace {
  readonly root: string;
  cleanup(): void;
}

export function tempWorkspace(
  intents: readonly IntentSpec[],
  prefix = 'atlas-u9-ws-',
): TempWorkspace {
  const root = mkdtempSync(join(tmpdir(), prefix));
  writeWorkspace(root, intents);
  return { root, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

/** The intentKey of an intent folder in a snapshot of one workspace. */
export function keyOf(snapshot: Snapshot, dirName: string): string {
  const found = snapshot.intents.find((i) => i.intentKey.endsWith(`/${dirName}`));
  if (!found) throw new Error(`no intent ${dirName}`);
  return found.intentKey;
}

export const enc = encodeURIComponent;
