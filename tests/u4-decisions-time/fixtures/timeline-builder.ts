// Small snapshot intents for the U4 event, run and time tests (unit-test-instructions.md: the
// tests read no workspace; they parse the fixed real-shape audit fragments with the real U2
// parser, so the entries have exactly the shape the record reader produces).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  AuditEntry,
  CodeChangeCount,
  StageChecklistItem,
  StageOutputFile,
} from '../../../src/shared/contracts/index.ts';
import { parseAuditChunk, type IntentRecord } from '../../../src/server/record-reader/index.ts';
import type { CloneResolution } from '../../../src/server/u3-hierarchy-people/directory.ts';
import { intentRecord } from '../../u1-walking-skeleton/server/helpers/records.ts';

export const REAL_SHAPE_DIR = join(dirname(fileURLToPath(import.meta.url)), 'real-shape');

export const PROJECT_KEY = 'github.com/demo-sample/shop';
export const SPACE_KEY = `${PROJECT_KEY}/default`;

export const readFixture = (name: string): string =>
  readFileSync(join(REAL_SHAPE_DIR, name), 'utf8');

/** Record path of an audit file of the sample intent. */
export const auditPath = (dirName: string, cloneId: string): string =>
  `aidlc/spaces/default/intents/${dirName}/audit/${cloneId}.md`;

/** Parses one audit text with the real U2 parser (as the reader would for that file). */
export async function parseAudit(
  text: string,
  cloneId: string,
  dirName = '260501-sample',
  sourceId = 'local-sample',
): Promise<AuditEntry[]> {
  const parsed = await parseAuditChunk(Buffer.from(text, 'utf8'), {
    recordPrefix: `${sourceId}:${auditPath(dirName, cloneId)}`,
    cloneId,
    entryCount: 0,
    firstLine: 1,
    lastStage: null,
    atFileStart: true,
  });
  return parsed.entries;
}

/** BR9.6 order: time, then clone, then entry number (as the reader sorts). */
export function sortEntries(entries: readonly AuditEntry[]): AuditEntry[] {
  const seq = (e: AuditEntry) => Number(e.recordId.slice(e.recordId.lastIndexOf('#') + 1));
  return [...entries].sort((a, b) =>
    a.timestamp !== b.timestamp
      ? a.timestamp < b.timestamp
        ? -1
        : 1
      : a.cloneId !== b.cloneId
        ? a.cloneId < b.cloneId
          ? -1
          : 1
        : seq(a) - seq(b),
  );
}

export interface SampleSpec {
  readonly dirName?: string;
  /** cloneId -> audit text (fixture file contents or a built text). */
  readonly audit: Readonly<Record<string, string>>;
  readonly checklist?: readonly StageChecklistItem[];
  readonly stageOutputs?: readonly StageOutputFile[];
  readonly reviewCopies?: IntentRecord['reviewCopies'];
  readonly codeChanges?: readonly CodeChangeCount[];
  readonly status?: string;
}

export interface SampleIntent {
  readonly intentKey: string;
  readonly projectKey: string;
  readonly record: IntentRecord;
}

/** An intent of the sample project with the given audit files, as a snapshot holds it. */
export async function sampleIntent(spec: SampleSpec): Promise<SampleIntent> {
  const dirName = spec.dirName ?? '260501-sample';
  const entries: AuditEntry[] = [];
  for (const [cloneId, text] of Object.entries(spec.audit)) {
    entries.push(...(await parseAudit(text, cloneId, dirName)));
  }
  const record = intentRecord({
    slug: dirName.slice(7),
    dirName,
    status: spec.status ?? 'in-flight',
    auditEntries: sortEntries(entries),
    auditFiles: Object.keys(spec.audit).map((cloneId) => ({
      file: auditPath(dirName, cloneId),
      cloneId,
      firstCommitAuthor: null,
    })),
    reviewCopies: spec.reviewCopies ?? [],
    stageOutputs: spec.stageOutputs ?? [],
    stageChecklist: spec.checklist ?? [],
    codeChanges: spec.codeChanges ?? [],
  });
  return { intentKey: `${SPACE_KEY}/${dirName}`, projectKey: PROJECT_KEY, record };
}

/** A checklist row (BR34.2 shape). */
export const row = (
  stage: string,
  mark: string,
  phase: string | null,
  mode: string | null = 'EXECUTE',
): StageChecklistItem => ({ stage, mark, mode, phase });

/** A synchronous people table for buildTimeline (unit-test-instructions.md). */
export function peopleTable(
  table: Readonly<Record<string, { personId: string; displayName: string } | 'bot'>>,
): (projectKey: string, cloneId: string) => CloneResolution {
  return (_projectKey, cloneId) => {
    const found = table[cloneId];
    if (found === undefined) {
      return { personId: null, displayName: null, basis: 'unresolved', isBot: false };
    }
    if (found === 'bot') {
      return { personId: null, displayName: null, basis: 'unresolved', isBot: true };
    }
    return { ...found, basis: 'mapping', isBot: false };
  };
}

export const KIM = { personId: 'p-00000000000a', displayName: 'Kim Minji' };
export const PARK = { personId: 'p-00000000000b', displayName: 'Park Seoyeon' };

/** Hours between two ISO times (test expectations). */
export const hoursBetween = (a: string, b: string): number =>
  (Date.parse(b) - Date.parse(a)) / 3_600_000;
