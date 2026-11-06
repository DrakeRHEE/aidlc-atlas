// U9 chain-test inputs (unit-test-instructions.md: IntentTraceRecords built directly for the
// fixed AC1.1.4 / AC1.1.5 inputs; the previous intent and the sample intents read from the
// repository with the real reader). Builders are typed against the C18 shapes.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { StageChecklistItem } from '../../../src/shared/contracts/index.ts';
import {
  createSafeFs,
  createTraceLimiter,
  parseStageChecklist,
  readIntentTrace,
  type IntentTraceRecords,
  type TraceCoverageLine,
  type TraceRecordFile,
  type VerificationMatrixRow,
} from '../../../src/server/record-reader/index.ts';
import type { TraceNode } from '../../../src/server/u9-traceability/chain/index.ts';
import { APP_ROOT, DEMO_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

/** Every row of a chain (depth first) matching kind and, when given, upstream id or label. */
export function rows(
  chain: { roots: readonly TraceNode[] },
  kind: TraceNode['kind'],
  id?: string,
): TraceNode[] {
  const out: TraceNode[] = [];
  const visit = (n: TraceNode): void => {
    if (n.kind === kind && (id === undefined || n.upstreamId === id || n.label === id)) out.push(n);
    for (const c of n.children) visit(c);
  };
  for (const r of chain.roots) visit(r);
  return out;
}

/** The one row of a kind and id (throws when there is none or more than one). */
export function row(
  chain: { roots: readonly TraceNode[] },
  kind: TraceNode['kind'],
  id: string,
): TraceNode {
  const found = rows(chain, kind, id);
  if (found.length !== 1) throw new Error(`${kind} ${id}: ${found.length} rows`);
  return found[0]!;
}

/** "status:label" of a row's children (compact assertions). */
export const kids = (node: TraceNode): string[] =>
  node.children.map(
    (c) =>
      `${c.kind}:${c.label}${c.unitName && c.kind !== 'unit' ? `@${c.unitName}` : ''}=${c.status}`,
  );

export const PAST_INTENT = 'aidlc/spaces/default/intents/261029-org-aidlc-dashboard';

/** "id status target" shorthand: ['FR1.1', 'OK', 'US1.1']. */
export type Line = readonly [id: string, status: string, target: string];

const lines = (spec: readonly Line[]): TraceCoverageLine[] =>
  spec.map(([id, status, target]) => ({ id, status, target }));

export function reqFile(
  ids: readonly (readonly [id: string, kind: 'f' | 'n', of?: string])[],
): TraceRecordFile {
  return {
    relativePath: 'inception/requirements-analysis/traceability.json',
    stage: 'requirements-analysis',
    unit: null,
    ids: ids.map(([id, kind, of]) => ({
      id,
      kind: kind === 'f' ? 'functional' : 'non-functional',
      of: of ?? null,
    })),
    upstreamIds: [],
    coverage: [],
  };
}

export function stageFile(
  stage: string,
  coverage: readonly Line[],
  unit: string | null = null,
): TraceRecordFile {
  return {
    relativePath:
      unit === null
        ? `inception/${stage}/traceability.json`
        : `construction/${unit}/${stage}/traceability.json`,
    stage,
    unit,
    ids: [],
    upstreamIds: coverage.map(([id]) => id),
    coverage: lines(coverage),
  };
}

export function matrixRow(
  targetId: string,
  verdict: string,
  lineNumber = 10,
): VerificationMatrixRow {
  return {
    lineNumber,
    targetId,
    source: 's',
    expected: 'e',
    actual: 'a',
    evidence: 'v',
    owningStage: 'build-and-test',
    verdict,
  };
}

export function records(
  files: readonly TraceRecordFile[],
  options: { unitFolders?: readonly string[]; rows?: readonly VerificationMatrixRow[] } = {},
): IntentTraceRecords {
  const units = [...new Set(files.flatMap((f) => (f.unit ? [f.unit] : [])))].sort();
  return {
    files: [...files].sort((a, b) => (a.relativePath < b.relativePath ? -1 : 1)),
    unitFolders: options.unitFolders ?? units,
    matrix: {
      relativePath: options.rows ? 'construction/build-and-test/build-and-test-summary.md' : null,
      rows: options.rows ?? [],
    },
    issues: [],
    stats: [],
  };
}

/** A checklist with every given stage done ('x'), others absent. */
export function checklist(
  done: readonly string[],
  marks: Readonly<Record<string, string>> = {},
): StageChecklistItem[] {
  return [...done, ...Object.keys(marks)].map((stage) => ({
    stage,
    mark: marks[stage] ?? 'x',
    mode: 'EXECUTE',
    phase: null,
  }));
}

export const ALL_STAGES = [
  'requirements-analysis',
  'user-stories',
  'domain-design',
  'units-generation',
  'functional-design',
  'nfr-requirements',
  'code-generation',
  'build-and-test',
];

/** An intent folder of this repository or of the sample data, read with the real reader. */
export async function readIntentAt(
  workspaceRoot: string,
  intentDir: string,
): Promise<{ records: IntentTraceRecords; checklist: StageChecklistItem[] }> {
  const fs = await createSafeFs(workspaceRoot);
  const recordsRead = await readIntentTrace(
    { sourceId: 'repo', workspaceRoot, intentDirRelative: intentDir },
    { fs, limiter: createTraceLimiter(4), signal: new AbortController().signal },
  );
  const state = readFileSync(join(workspaceRoot, intentDir, 'aidlc-state.md'), 'utf8');
  return { records: recordsRead, checklist: parseStageChecklist(state) };
}

export const readPastIntent = () => readIntentAt(APP_ROOT, PAST_INTENT);

export const SAMPLE_INTENTS = {
  done: {
    ws: join(DEMO_ROOT, 'orders'),
    dir: 'aidlc/spaces/default/intents/260902-order-history-export',
  },
  almost: {
    ws: join(DEMO_ROOT, 'insights'),
    dir: 'aidlc/spaces/default/intents/260810-usage-metrics-pipeline',
  },
  running: {
    ws: join(DEMO_ROOT, 'orders'),
    dir: 'aidlc/spaces/payments/intents/261020-refund-automation',
  },
} as const;
