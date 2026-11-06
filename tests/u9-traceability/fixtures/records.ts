// U9 read-test helpers: small records written into a temporary folder in the real AI-DLC shape
// (read with the real createSafeFs), JSON builders for traceability.json and the matrix, and
// one readIntentTrace call with a fresh limiter. Made-up values only (project.md).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  createSafeFs,
  createTraceLimiter,
  readIntentTrace,
  type IntentTraceRecords,
  type SafeFs,
} from '../../../src/server/record-reader/index.ts';

export const INTENT_DIR = 'aidlc/spaces/default/intents/261101-sample';

export interface TempRecords {
  readonly root: string;
  /** Writes a file relative to the intent folder. */
  write(rel: string, content: string | Buffer): string;
  cleanup(): void;
}

export function tempRecords(prefix = 'atlas-u9-'): TempRecords {
  const root = mkdtempSync(join(tmpdir(), prefix));
  return {
    root,
    write(rel, content) {
      const path = join(root, INTENT_DIR, rel);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content);
      return path;
    },
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  };
}

export interface CoverageSpec {
  readonly id: string;
  readonly status?: string;
  readonly target: string;
}

/** A traceability.json text in the recorded shape. */
export function traceJson(spec: {
  stage?: string;
  unit?: string;
  ids?: readonly { id: string; kind: string; of?: string }[];
  upstream?: readonly string[];
  coverage?: readonly CoverageSpec[];
}): string {
  return JSON.stringify(
    {
      ...(spec.stage ? { stage: spec.stage } : {}),
      ...(spec.unit ? { unit: spec.unit } : {}),
      ...(spec.ids ? { ids: spec.ids } : {}),
      ...(spec.upstream || spec.coverage
        ? { upstream_ids: spec.upstream ?? (spec.coverage ?? []).map((c) => c.id) }
        : {}),
      ...(spec.coverage ? { coverage: spec.coverage.map((c) => ({ status: 'OK', ...c })) } : {}),
    },
    null,
    2,
  );
}

export const MATRIX_HEADER =
  '| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |\n' +
  '|---|---|---|---|---|---|---|';

/** A build-and-test-summary.md with the given rows (targetId, verdict). */
export function summaryMd(rows: readonly (readonly [string, string])[], extra = ''): string {
  const lines = rows.map(
    ([id, verdict]) => `| ${id} | src | exp | act | ev | build-and-test | ${verdict} |`,
  );
  return `# 요약\n\n## Target Verification Matrix\n\n${MATRIX_HEADER}\n${lines.join('\n')}\n${extra}`;
}

/** One readIntentTrace of the intent folder under `root` (a fresh limiter of 4). */
export async function readTrace(
  root: string,
  options: { base?: SafeFs; signal?: AbortSignal; timeoutMs?: number; intentDir?: string } = {},
): Promise<IntentTraceRecords> {
  const fs = await createSafeFs(root, options.base);
  return readIntentTrace(
    {
      sourceId: 'local:test',
      workspaceRoot: root,
      intentDirRelative: options.intentDir ?? INTENT_DIR,
    },
    {
      fs,
      limiter: createTraceLimiter(4),
      signal: options.signal ?? new AbortController().signal,
      ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
    },
  );
}
