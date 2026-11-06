// U14 C29 intent progress (performance-design.md section 1, BR101.1, NFR1.51, NFR11.51).
// The directory index does not keep the Stage Progress checklist, which lives only on the
// snapshot's IntentRecord. recordsByIntentKey walks snapshot.workspaces -> spaces -> intents
// once per snapshot object (a WeakMap, so a replaced snapshot is let go by itself); every
// later request only looks keys up. Pure and read-only: it reads the checklist mark and mode
// the record reader already parsed and adds no record format parsing of its own.
import {
  MAX_KEY_LENGTH,
  MAX_PROGRESS_KEYS,
  MAX_PROGRESS_KEYS_LENGTH,
  toStatusGroup,
  type IntentProgress,
} from '../../../shared/contracts/index.ts';
import type { IntentRecord } from '../../record-reader/index.ts';
import type { Snapshot } from '../../snapshot/index.ts';
import { intentKeyOf } from './base.ts';

const lookups = new WeakMap<Snapshot, ReadonlyMap<string, IntentRecord>>();

/** How many times a lookup table was built (the reuse tests). */
export const lookupBuilds = { count: 0 };

function buildLookup(snapshot: Snapshot): ReadonlyMap<string, IntentRecord> {
  const records = new Map<string, IntentRecord>();
  for (const workspace of snapshot.workspaces) {
    for (const space of workspace.spaces) {
      for (const record of space.intents) {
        const key = intentKeyOf(workspace.projectKey, space.name, record.dirName);
        // A duplicate project keeps its first workspace, as the directory does (BR2.4).
        if (!records.has(key)) records.set(key, record);
      }
    }
  }
  lookupBuilds.count += 1;
  return records;
}

/** The snapshot's records by C2 intentKey; built on first use for each snapshot object. */
export function recordsByIntentKey(snapshot: Snapshot): ReadonlyMap<string, IntentRecord> {
  let records = lookups.get(snapshot);
  if (records === undefined) {
    records = buildLookup(snapshot);
    lookups.set(snapshot, records);
  }
  return records;
}

/** The progress numbers of one record, without its key. */
export type StageProgress = Omit<IntentProgress, 'intentKey'>;

const isSkipped = (mark: string, mode: string | null): boolean =>
  mark === 'S' || mark === 's' || mode?.trim().toUpperCase() === 'SKIP';

/**
 * BR101.1 / C29: completed = the shared status rule says complete; a checklist line is
 * skipped when its mode is SKIP (any letter case) or its mark is S or s, and done when it is
 * not skipped and its mark is x or X; total = lines - skipped. No checklist gives 0 and 0.
 */
export function stageProgress(record: IntentRecord): StageProgress {
  let done = 0;
  let total = 0;
  for (const line of record.stageChecklist ?? []) {
    if (isSkipped(line.mark, line.mode)) continue;
    total += 1;
    if (line.mark === 'x' || line.mark === 'X') done += 1;
  }
  return {
    completed: toStatusGroup(record.status) === 'complete',
    doneStages: done,
    totalStages: total,
  };
}

export type SplitKeys =
  | { readonly ok: true; readonly keys: readonly string[] }
  | { readonly ok: false; readonly reason: 'length' | 'count' | 'empty' };

/**
 * NFR2.51: the U5 batch key rule (splitKeys of src/server/u5-cost/routes.ts): the whole value
 * at most 8,000 characters, at most 50 comma-separated keys, no empty piece (a,,b / a, / ,)
 * and each key within the C2 key length. The route turns a refusal into a 400 that names
 * only the field.
 */
export function splitProgressKeys(raw: string): SplitKeys {
  if (raw.length > MAX_PROGRESS_KEYS_LENGTH) return { ok: false, reason: 'length' };
  const keys = raw.split(',');
  if (keys.length > MAX_PROGRESS_KEYS) return { ok: false, reason: 'count' };
  for (const key of keys) {
    if (key === '') return { ok: false, reason: 'empty' };
    if (key.length > MAX_KEY_LENGTH) return { ok: false, reason: 'length' };
  }
  return { ok: true, keys };
}

/** C29 rows for the keys in request order; a key the snapshot does not have is left out. */
export function intentProgressRows(snapshot: Snapshot, keys: readonly string[]): IntentProgress[] {
  const records = recordsByIntentKey(snapshot);
  const rows: IntentProgress[] = [];
  const seen = new Set<string>();
  for (const intentKey of keys) {
    const record = records.get(intentKey);
    if (record === undefined || seen.has(intentKey)) continue;
    seen.add(intentKey);
    rows.push({ intentKey, ...stageProgress(record) });
  }
  return rows;
}
