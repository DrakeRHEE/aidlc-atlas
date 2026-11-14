// U31 read cache format (BR315.2, BR315.4, security-design.md SC-4, SC-11): one source's last good
// result, its audit cursors and its Git history cache as JSON text, and back. Pure: text in, a
// checked new object or a reason out; no file system, no network and no clock (ESLint B2).
//   - Maps are written as [key, value] arrays (the time values are ISO text already).
//   - JSON.parse runs without a reviver (a reviver over 64 MiB is too slow, NFR1.316); the
//     checker then copies only the known fields of every object into new objects, so an unknown
//     field never reaches the result. Free-key maps (cursor ids, audit fields, phase progress,
//     authors, stamps) refuse the keys __proto__, constructor and prototype.
//   - Any type, range or shape that does not fit makes the whole file invalid: a broken cache
//     never reaches the screen (the source is then read from the start).
//   - Text cursors are not stored: their parsed values have one shape per file kind and those
//     small files are read again cheaply. Audit cursors carry the big part (the entries).
import type {
  AuditCursor,
  GitHistoryCache,
  ReadIssueReason,
  SourceKind,
  SourceReadResult,
} from '../record-reader/index.ts';

/** The cache format version; another version is discarded (version-mismatch). */
export const CACHE_VERSION = 1;
/** BR315.2: a source's cache over this many bytes is not written (64 MiB). */
export const MAX_CACHE_BYTES = 64 * 1024 * 1024;

export type CacheDropReason = 'version-mismatch' | 'invalid' | 'path-mismatch';

/** One source's cache content (entities.md ReadCacheFile). */
export interface CacheContent {
  readonly sourceId: string;
  /** The source's configured location (SourceInput.location). */
  readonly location: string;
  /** The real path of that location when the cache was saved. */
  readonly realPath: string;
  /** UTC ISO 8601. */
  readonly savedAt: string;
  /** The last good result and when it was read to the end; null when there is none yet. */
  readonly lastGood: { readonly at: string; readonly result: SourceReadResult } | null;
  /** The source's audit cursors by cursor id. */
  readonly cursors: ReadonlyMap<string, AuditCursor>;
  readonly git: GitHistoryCache | undefined;
}

export type DecodeResult =
  | { readonly ok: true; readonly value: CacheContent }
  | { readonly ok: false; readonly reason: CacheDropReason };

export interface CacheExpectation {
  readonly sourceId: string;
  readonly location: string;
  readonly realPath: string;
}

/** Serializes one source's cache (see the header). */
export function encodeCache(content: CacheContent): string {
  const git = content.git
    ? {
        head: content.git.head,
        authors: [...content.git.authors],
        stamps: [...content.git.stamps],
      }
    : null;
  return JSON.stringify({
    version: CACHE_VERSION,
    sourceId: content.sourceId,
    location: content.location,
    realPath: content.realPath,
    savedAt: content.savedAt,
    lastGood: content.lastGood,
    cursors: [...content.cursors],
    git,
  });
}

/** BR315.2: the text's UTF-8 size is over the cache limit. */
export function isTooLarge(text: string, limit: number = MAX_CACHE_BYTES): boolean {
  // Every character is at least one UTF-8 byte, so a long text needs no byte count.
  return text.length > limit || Buffer.byteLength(text, 'utf8') > limit;
}

// ---- the checker -------------------------------------------------------------------------

class Invalid extends Error {
  constructor() {
    super('invalid read cache');
    this.name = 'InvalidReadCache';
  }
}

type Check<T> = (value: unknown) => T;

const fail = (): never => {
  throw new Invalid();
};
const FORBIDDEN_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);
const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const str: Check<string> = (v) => (typeof v === 'string' ? v : fail());
const num: Check<number> = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : fail());
const int: Check<number> = (v) =>
  Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : fail();
const bool: Check<boolean> = (v) => (typeof v === 'boolean' ? v : fail());
const iso: Check<string> = (v) =>
  typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : fail();
const nullable =
  <T>(check: Check<T>): Check<T | null> =>
  (v) =>
    v === null ? null : check(v);
const oneOf =
  <T extends string>(values: readonly T[]): Check<T> =>
  (v) =>
    typeof v === 'string' && (values as readonly string[]).includes(v) ? (v as T) : fail();
const arr =
  <T>(check: Check<T>): Check<T[]> =>
  (v) => {
    if (!Array.isArray(v)) return fail();
    const out = new Array<T>(v.length);
    for (let i = 0; i < v.length; i += 1) out[i] = check(v[i]);
    return out;
  };
const key: Check<string> = (v) => (typeof v === 'string' && !FORBIDDEN_KEYS.has(v) ? v : fail());
/** A free-key object (keys checked, values checked), copied into a new plain object. */
const rec =
  <T>(check: Check<T>): Check<Record<string, T>> =>
  (v) => {
    if (!isPlain(v)) return fail();
    const out: Record<string, T> = {};
    for (const k of Object.keys(v)) out[key(k)] = check(v[k]);
    return out;
  };
/** [key, value] pairs into a Map. */
const pairs =
  <T>(check: Check<T>): Check<Map<string, T>> =>
  (v) => {
    if (!Array.isArray(v)) return fail();
    const out = new Map<string, T>();
    for (const pair of v) {
      if (!Array.isArray(pair) || pair.length !== 2) return fail();
      out.set(key(pair[0]), check(pair[1]));
    }
    return out;
  };

type Shape = Readonly<Record<string, Check<unknown>>>;
type Out<S extends Shape> = { -readonly [K in keyof S]: ReturnType<S[K]> };

/** An object with these required and optional fields; only they are copied. */
function obj<R extends Shape, O extends Shape = Record<never, never>>(
  required: R,
  optional?: O,
): Check<Out<R> & Partial<Out<O>>> {
  const requiredKeys = Object.keys(required);
  const optionalKeys = optional ? Object.keys(optional) : [];
  return (v) => {
    if (!isPlain(v)) return fail();
    const out: Record<string, unknown> = {};
    for (const k of requiredKeys) {
      if (!Object.hasOwn(v, k)) return fail();
      out[k] = required[k]!(v[k]);
    }
    for (const k of optionalKeys) {
      if (Object.hasOwn(v, k) && v[k] !== undefined) out[k] = optional![k]!(v[k]);
    }
    return out as Out<R> & Partial<Out<O>>;
  };
}

// ---- the record shapes (record-reader types and shared contracts C9, C30) ----------------

const ISSUE_REASONS = [
  'broken-line',
  'unreadable-file',
  'unsupported-format',
  'invalid-marker',
  'unsafe-path',
  'duplicate-project',
  'duplicate-intent',
  'too-large',
  'invalid-json',
  'matrix-row-shape',
  'too-many-files',
] as const satisfies readonly ReadIssueReason[];
// A reason added to ReadIssueReason without this list fails the type check here.
const ALL_REASONS: Exclude<ReadIssueReason, (typeof ISSUE_REASONS)[number]> extends never
  ? true
  : false = true;
const SOURCE_KINDS = [
  'demo-fixture',
  'demo-self',
  'local',
  'git-hosting',
  'plugin-folder',
  'demo-plugin-folder',
] as const satisfies readonly SourceKind[];
const ALL_KINDS: Exclude<SourceKind, (typeof SOURCE_KINDS)[number]> extends never ? true : false =
  true;
const PHASE_STATUSES = ['Pending', 'Active', 'Verified', 'Skipped'] as const;
const STATE_STATUSES = ['ok', 'missing', 'unsupported', 'unreadable'] as const;
const LOOKUP_REASONS = [
  'no-git',
  'shallow',
  'worktree',
  'not-committed',
  'git-timeout',
  'git-unreadable',
] as const;
const PLUGIN_ISSUE_REASONS = [
  'manifest-invalid-json',
  'manifest-missing-field',
  'manifest-too-large',
  'contribution-invalid',
  'symlink-outside-root',
  'folder-unreadable',
  'compose-invalid',
  'graph-invalid',
  'harness-invalid',
  'records-disagree',
] as const;
const CONTRIBUTION_KEYS = [
  'stages',
  'overlays',
  'agents',
  'scopes',
  'sensors',
  'knowledge',
  'tools',
  'memory',
] as const;

const issue = obj({
  sourceId: str,
  filePath: str,
  line: nullable(int),
  reason: oneOf(ISSUE_REASONS),
});
const entry = obj({
  recordId: str,
  cloneId: str,
  stage: nullable(str),
  timestamp: str,
  event: str,
  fields: rec(str),
  line: int,
});
const author = obj({ name: str, email: str });
const auditFileShape = obj(
  { file: str, cloneId: str, firstCommitAuthor: nullable(author) },
  { authorUnknownReason: oneOf(LOOKUP_REASONS) },
);
const intent = obj(
  {
    dirName: str,
    uuid: nullable(str),
    slug: str,
    scope: nullable(str),
    status: str,
    stateStatus: oneOf(STATE_STATUSES),
    stateVersion: nullable(int),
    startedAt: nullable(str),
    currentStage: nullable(str),
    phaseProgress: nullable(rec(oneOf(PHASE_STATUSES))),
    stateScope: nullable(str),
  },
  {
    auditEntries: arr(entry),
    auditFiles: arr(auditFileShape),
    reviewCopies: arr(obj({ stage: str, unit: nullable(str), path: str })),
    stageOutputs: arr(obj({ stage: str, unit: nullable(str), path: str, name: str })),
    stageChecklist: arr(obj({ stage: str, mark: str, mode: nullable(str), phase: nullable(str) })),
    codeChanges: arr(obj({ unit: str, writes: int })),
  },
);
const space = obj(
  { name: str, intentsListPresent: bool, intents: arr(intent) },
  {
    rules: arr(
      obj({
        file: oneOf(['org', 'team', 'project', 'phase'] as const),
        phase: nullable(str),
        heading: str,
        text: str,
        learnedAt: nullable(str),
      }),
    ),
    documents: arr(
      obj({
        documentId: str,
        title: str,
        kind: str,
        linkedIntentUuids: nullable(arr(str)),
        lastSyncedAt: nullable(str),
      }),
    ),
    decisionRows: arr(obj({ rowKey: str, title: str, location: str })),
  },
);
const stampEntry = obj({ commit: str, committedAt: str, frameworkVersion: str });
const pluginIssue = obj({ file: str, reason: oneOf(PLUGIN_ISSUE_REASONS) });
const harness = obj(
  {
    harness: str,
    harnessDir: str,
    stamp: nullable(obj({ frameworkVersion: str, distribution: str })),
    stampHistory: arr(stampEntry),
    enabledPlugins: arr(str),
    selectedPlugins: arr(str),
    installedHere: nullable(arr(str)),
  },
  {
    disabledPlugins: arr(str),
    composeStamps: arr(obj({ stampFile: str, name: str, version: str, sourceHash: str })),
    pluginSelection: obj(
      { state: oneOf(['absent-file', 'no-key', 'list', 'unreadable'] as const) },
      { plugins: arr(str) },
    ),
    pluginStageNodes: arr(
      obj({
        nodeKey: str,
        slug: str,
        plugin: str,
        name: str,
        phase: str,
        leadAgent: nullable(str),
        produces: arr(str),
        scopes: arr(str),
        enabled: bool,
      }),
    ),
    pluginRecordIssues: arr(pluginIssue),
  },
);
const workspace = obj(
  {
    sourceId: str,
    rootPath: str,
    realRootPath: str,
    remote: nullable(str),
    remoteSource: oneOf(['marker', 'git', 'none'] as const),
    markerDisplayName: nullable(str),
    folderName: str,
    harnessDirs: arr(str),
    spaces: arr(space),
  },
  { harnesses: arr(harness), repositories: arr(str) },
);
const manifest = obj({
  pluginDir: str,
  folderName: str,
  name: str,
  version: str,
  description: nullable(str),
  authorName: nullable(str),
  dependencies: arr(str),
  contributionKeys: arr(oneOf(CONTRIBUTION_KEYS)),
  addedStages: arr(obj({ slug: str, phase: str })),
  overlayTargets: arr(obj({ phase: str, target: str })),
});
const pluginFolder = obj({
  sourceId: str,
  label: str,
  sample: bool,
  status: oneOf(['ok', 'failed'] as const),
  plugins: arr(manifest),
  issues: arr(pluginIssue),
});
const sourceInput = obj(
  { sourceId: str, kind: oneOf(SOURCE_KINDS), location: str },
  { registeredAt: str },
);
const workspaceResult = obj(
  {
    source: sourceInput,
    status: oneOf(['ok'] as const),
    workspace,
    issues: arr(issue),
    durationMs: num,
  },
  { resultKind: oneOf(['workspace'] as const) },
);
const pluginResult = obj({
  source: sourceInput,
  status: oneOf(['ok'] as const),
  resultKind: oneOf(['plugin-folder'] as const),
  folder: pluginFolder,
  issues: arr(issue),
  durationMs: num,
});
const result: Check<SourceReadResult> = (v) =>
  (isPlain(v) && v.resultKind === 'plugin-folder'
    ? pluginResult(v)
    : workspaceResult(v)) as unknown as SourceReadResult;
const largeFile = obj({ relPath: str, size: int });
const DIGEST = /^(?:[0-9a-f]{64})?$/;
const INODE = /^\d{1,40}$/;
const cursorShape = obj(
  {
    kind: oneOf(['audit'] as const),
    size: int,
    mtimeMs: num,
    ino: (v) => (typeof v === 'string' && INODE.test(v) ? v : fail()),
    readOffset: int,
    tailDigest: (v) => (typeof v === 'string' && DIGEST.test(v) ? v : fail()),
    tailLength: int,
    entryCount: int,
    lineAtOffset: int,
    lastStage: nullable(str),
    entries: arr(entry),
    issues: arr(issue),
  },
  { largeFile },
);
/** An audit cursor with its ranges checked (BR313.2). */
const cursor: Check<AuditCursor> = (v) => {
  const c = cursorShape(v);
  const tailOk = c.tailLength <= 16_384 && c.tailLength <= c.readOffset;
  if (c.readOffset > c.size || !tailOk || c.lineAtOffset < 1) return fail();
  return c as AuditCursor;
};
const gitShape = obj({
  head: nullable(str),
  authors: pairs(obj({ author: nullable(author) }, { reason: oneOf(LOOKUP_REASONS) })),
  stamps: pairs(arr(stampEntry)),
});

/**
 * BR315.4: reads one cache text - not JSON, another version, another source or path, or any field
 * that does not fit gives the reason and no data.
 */
export function decodeCache(text: string, expected: CacheExpectation): DecodeResult {
  void ALL_REASONS;
  void ALL_KINDS;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (!isPlain(raw)) return { ok: false, reason: 'invalid' };
  if (raw.version !== CACHE_VERSION) return { ok: false, reason: 'version-mismatch' };
  if (
    raw.sourceId !== expected.sourceId ||
    raw.location !== expected.location ||
    raw.realPath !== expected.realPath
  ) {
    return { ok: false, reason: 'path-mismatch' };
  }
  try {
    return { ok: true, value: contentOf(raw, expected.sourceId) };
  } catch (err) {
    if (err instanceof Invalid) return { ok: false, reason: 'invalid' };
    throw err;
  }
}

function contentOf(raw: Record<string, unknown>, sourceId: string): CacheContent {
  const prefix = `${sourceId}:`;
  const cursors = pairs(cursor)(raw.cursors);
  for (const id of cursors.keys()) if (!id.startsWith(prefix)) fail();
  const lastGood = nullable(obj({ at: iso, result }))(raw.lastGood);
  if (lastGood !== null && lastGood.result.source.sourceId !== sourceId) fail();
  const git = nullable(gitShape)(raw.git);
  return {
    sourceId,
    location: str(raw.location),
    realPath: str(raw.realPath),
    savedAt: iso(raw.savedAt),
    lastGood,
    cursors,
    git: git === null ? undefined : (git as unknown as GitHistoryCache),
  };
}
