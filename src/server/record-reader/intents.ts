// intents.json parsing and record-folder resolution (BR1.3, BR1.4, BR1.8, NFR2.7).
import { join, sep } from 'node:path';
import { addIssue, isOutsideRoot, isStopped, relPath, type SourceContext } from './context.ts';
import { cachedFile, readInsideCapped, TOO_LARGE } from './cursor.ts';
import { readIntentExtras } from './intent-extras.ts';
import { isNotFound } from './safe-fs.ts';
import { readIntentState } from './state.ts';
import type { IntentRecord } from './types.ts';

export const INTENTS_FILE = 'intents.json';

interface RawEntry {
  readonly index: number;
  readonly uuid: string | null;
  readonly slug: string;
  readonly status: string;
  readonly scope: string | null;
  readonly dirName: string | undefined;
}

export interface SpaceIntents {
  readonly intentsListPresent: boolean;
  readonly intents: IntentRecord[];
}

/** BR1.8: a record folder name must be exactly one safe path segment. */
export function isSafeSegment(name: string): boolean {
  return (
    name !== '' &&
    name !== '.' &&
    !name.includes('/') &&
    !name.includes('\\') &&
    !name.includes('..') &&
    !name.includes('\0')
  );
}

const optionalString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value : null;

/** Validates one intents.json entry; returns null when slug or status is missing. */
function toRawEntry(value: unknown, index: number): RawEntry | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const entry = value as Record<string, unknown>;
  if (typeof entry.slug !== 'string' || entry.slug.trim() === '') return null;
  if (typeof entry.status !== 'string') return null;
  return {
    index,
    uuid: optionalString(entry.uuid),
    slug: entry.slug,
    status: entry.status,
    scope: optionalString(entry.scope),
    dirName: entry.dirName === undefined ? undefined : String(entry.dirName),
  };
}

/** Legacy entries without dirName: '<slug>-<hex>' where the hex is the end of the uuid. */
function findLegacyDir(entry: RawEntry, folderNames: readonly string[]): string | null {
  if (entry.uuid === null) return null;
  const uuidHex = entry.uuid.replace(/-/g, '').toLowerCase();
  const prefix = `${entry.slug}-`;
  for (const name of folderNames) {
    if (!name.startsWith(prefix)) continue;
    const rest = name.slice(prefix.length).toLowerCase();
    if (/^[0-9a-f]+$/.test(rest) && uuidHex.endsWith(rest)) return name;
  }
  return null;
}

async function readIntentsList(
  ctx: SourceContext,
  space: string,
): Promise<{ present: boolean; entries: unknown[] | null }> {
  const fileRel = relPath('aidlc', 'spaces', space, 'intents', INTENTS_FILE);
  const path = join(ctx.root, fileRel);
  // BR15.6 (U2): an unchanged intents list reuses the last result.
  return cachedFile(ctx, fileRel, path, async () => {
    let text: string | typeof TOO_LARGE;
    try {
      // U31 (BR314.2): at most limit + 1 bytes; a list over 64 MiB is left out (too-large).
      text = await readInsideCapped(ctx, fileRel, path);
    } catch (err) {
      if (isNotFound(err)) return { present: false, entries: null };
      if (isStopped(err)) throw err;
      addIssue(ctx, fileRel, isOutsideRoot(err) ? 'unsafe-path' : 'unreadable-file');
      return { present: true, entries: null };
    }
    if (text === TOO_LARGE) return { present: true, entries: null };
    try {
      const parsed: unknown = JSON.parse(text);
      if (Array.isArray(parsed)) return { present: true, entries: parsed };
    } catch {
      // Not JSON: reported below as unreadable-file (BR1.4).
    }
    addIssue(ctx, fileRel, 'unreadable-file');
    return { present: true, entries: null };
  });
}

/** Checks that a record folder exists and really lies inside the workspace root. */
async function checkRecordDir(
  ctx: SourceContext,
  intentsRel: string,
  dirName: string,
): Promise<'ok' | 'missing' | 'outside'> {
  let real: string;
  try {
    real = await ctx.fs.realpath(join(ctx.root, intentsRel, dirName));
  } catch (err) {
    if (isNotFound(err)) return 'missing';
    throw err;
  }
  const rootPrefix = ctx.realRoot.endsWith(sep) ? ctx.realRoot : ctx.realRoot + sep;
  if (!real.startsWith(rootPrefix)) return 'outside';
  return (await ctx.fs.stat(real)).isDirectory ? 'ok' : 'missing';
}

interface Resolved {
  readonly entry: RawEntry;
  readonly dirName: string;
}

/** Resolves each entry's record folder in list order, dropping unsafe and duplicate ones. */
async function resolveEntries(
  ctx: SourceContext,
  space: string,
  entries: readonly RawEntry[],
): Promise<Resolved[]> {
  const intentsRel = relPath('aidlc', 'spaces', space, 'intents');
  const listRel = relPath(intentsRel, INTENTS_FILE);
  let folderNames: string[] | null = null;
  const seen = new Set<string>();
  const resolved: Resolved[] = [];
  for (const entry of entries) {
    let dirName: string | null;
    if (entry.dirName === undefined) {
      folderNames ??= (await ctx.fs.readdir(join(ctx.root, intentsRel)))
        .filter((e) => e.isDirectory && !e.name.startsWith('.'))
        .map((e) => e.name)
        .sort();
      dirName = findLegacyDir(entry, folderNames);
      if (dirName === null) {
        addIssue(ctx, listRel, 'unreadable-file');
        continue;
      }
    } else {
      dirName = entry.dirName;
      if (!isSafeSegment(dirName)) {
        addIssue(ctx, listRel, 'unsafe-path');
        continue;
      }
    }
    const check = await checkRecordDir(ctx, intentsRel, dirName);
    if (check === 'outside') {
      addIssue(ctx, relPath(intentsRel, dirName), 'unsafe-path');
      continue;
    }
    if (check === 'missing') {
      addIssue(ctx, listRel, 'unreadable-file');
      continue;
    }
    if (seen.has(dirName)) {
      addIssue(ctx, listRel, 'duplicate-intent');
      continue;
    }
    seen.add(dirName);
    resolved.push({ entry, dirName });
  }
  return resolved;
}

/** BR1.3/BR1.4: the intents of one space, with their state file fields. */
export async function readSpaceIntents(ctx: SourceContext, space: string): Promise<SpaceIntents> {
  const list = await readIntentsList(ctx, space);
  if (list.entries === null) return { intentsListPresent: list.present, intents: [] };

  const listRel = relPath('aidlc', 'spaces', space, 'intents', INTENTS_FILE);
  const valid: RawEntry[] = [];
  list.entries.forEach((value, index) => {
    const entry = toRawEntry(value, index);
    if (entry) valid.push(entry);
    else addIssue(ctx, listRel, 'unreadable-file');
  });

  const resolved = await resolveEntries(ctx, space, valid);
  const intents = await Promise.all(
    resolved.map(async ({ entry, dirName }): Promise<IntentRecord> => {
      const recordRel = relPath('aidlc', 'spaces', space, 'intents', dirName);
      const { stateStatus, state } = await readIntentState(ctx, recordRel);
      const extras = await readIntentExtras(ctx, recordRel);
      return {
        ...extras,
        dirName,
        uuid: entry.uuid,
        slug: entry.slug,
        scope: entry.scope,
        status: entry.status,
        stateStatus,
        stateVersion: state?.stateVersion ?? null,
        startedAt: state?.startedAt ?? null,
        currentStage: state?.currentStage ?? null,
        phaseProgress: state ? state.phaseProgress : null,
        stateScope: state?.scope ?? null,
        stageChecklist: state?.stageChecklist ?? [],
      };
    }),
  );
  return { intentsListPresent: true, intents };
}
