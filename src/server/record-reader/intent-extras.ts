// U2 additions to one intent record: audit logs (BR9.1, BR9.6), review copies and stage
// outputs (BR15.1, BR15.2). First-commit authors are filled in afterwards per source.
// U4 (BR34.3, C14 u4-additions): the number of writes of each construction unit's
// code-generation/source-manifest.json - the one place stage output content is read; only
// the length of its `writes` array is kept.
import { join } from 'node:path';
import { addIssue, isOutsideRoot, isStopped, relPath, type SourceContext } from './context.ts';
import { cachedFile, readAuditFile } from './cursor.ts';
import { listStageFiles } from './extras.ts';
import { isNotFound } from './safe-fs.ts';
import type {
  AuditEntry,
  AuditFile,
  CodeChangeCount,
  ReviewCopy,
  StageOutputFile,
} from './types.ts';

export interface IntentExtras {
  readonly auditEntries: AuditEntry[];
  readonly auditFiles: AuditFile[];
  readonly reviewCopies: ReviewCopy[];
  readonly stageOutputs: StageOutputFile[];
  readonly codeChanges: CodeChangeCount[];
}

/** BR34.3: a source manifest larger than this is not read (one unreadable record). */
export const MAX_MANIFEST_BYTES = 256 * 1024;
const MANIFEST_NAME = 'source-manifest.json';

const seqOf = (recordId: string): number => Number(recordId.slice(recordId.lastIndexOf('#') + 1));

/** BR9.6: by timestamp, then file name, then entry number. */
export function compareEntries(a: AuditEntry, b: AuditEntry): number {
  if (a.timestamp !== b.timestamp) return a.timestamp < b.timestamp ? -1 : 1;
  if (a.cloneId !== b.cloneId) return a.cloneId < b.cloneId ? -1 : 1;
  return seqOf(a.recordId) - seqOf(b.recordId);
}

async function auditFileNames(ctx: SourceContext, auditRel: string): Promise<string[]> {
  try {
    return (await ctx.fs.readdir(join(ctx.root, auditRel)))
      .filter((e) => !e.isDirectory && e.name.endsWith('.md') && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch (err) {
    if (isNotFound(err)) return [];
    throw err;
  }
}

/** Length of the `writes` array of a manifest text, or null when it is not a valid manifest. */
export function manifestWrites(text: string): number | null {
  try {
    const writes = (JSON.parse(text) as { writes?: unknown } | null)?.writes;
    return Array.isArray(writes) ? writes.length : null;
  } catch {
    return null;
  }
}

async function readManifestWrites(ctx: SourceContext, rel: string): Promise<number | null> {
  const path = join(ctx.root, rel);
  return cachedFile(ctx, rel, path, async () => {
    try {
      const handle = await ctx.fs.openInside(path);
      try {
        const { size } = await handle.stat();
        const writes =
          size > MAX_MANIFEST_BYTES
            ? null
            : manifestWrites(Buffer.from(await handle.read(0, size)).toString('utf8'));
        if (writes === null) addIssue(ctx, rel, 'unreadable-file');
        return writes;
      } finally {
        await handle.close();
      }
    } catch (err) {
      if (isStopped(err)) throw err;
      if (isNotFound(err)) return null;
      addIssue(ctx, rel, isOutsideRoot(err) ? 'unsafe-path' : 'unreadable-file');
      return null;
    }
  });
}

/** BR34.3: writes of every construction/<unit>/code-generation/source-manifest.json listed. */
async function readCodeChanges(
  ctx: SourceContext,
  stageOutputs: readonly StageOutputFile[],
): Promise<CodeChangeCount[]> {
  const out: CodeChangeCount[] = [];
  for (const file of stageOutputs) {
    if (file.unit === null || file.stage !== 'code-generation' || file.name !== MANIFEST_NAME)
      continue;
    const writes = await readManifestWrites(ctx, file.path);
    if (writes !== null) out.push({ unit: file.unit, writes });
  }
  return out;
}

export async function readIntentExtras(
  ctx: SourceContext,
  recordRel: string,
): Promise<IntentExtras> {
  const auditRel = relPath(recordRel, 'audit');
  const auditEntries: AuditEntry[] = [];
  const auditFiles: AuditFile[] = [];
  for (const name of await auditFileNames(ctx, auditRel)) {
    const rel = relPath(auditRel, name);
    const cloneId = name.slice(0, -'.md'.length);
    try {
      const read = await readAuditFile(ctx, rel, join(ctx.root, rel), cloneId);
      // U31 (BR314.1): a file left out for its size gives no entries and no file row.
      if (read === null) continue;
      auditEntries.push(...read.entries);
      auditFiles.push({ file: rel, cloneId, firstCommitAuthor: null });
    } catch (err) {
      if (isStopped(err)) throw err;
      if (isNotFound(err)) continue; // vanished between listing and reading
      addIssue(ctx, rel, isOutsideRoot(err) ? 'unsafe-path' : 'unreadable-file');
    }
  }
  auditEntries.sort(compareEntries);
  const { reviewCopies, stageOutputs } = await listStageFiles(ctx, recordRel);
  const codeChanges = await readCodeChanges(ctx, stageOutputs);
  return { auditEntries, auditFiles, reviewCopies, stageOutputs, codeChanges };
}
