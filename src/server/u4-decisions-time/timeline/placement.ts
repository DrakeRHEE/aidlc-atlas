// BR26.3: the stage and unit of every audit entry, recomputed by U4 (the U2 `stage` value
// looks only at the previous STAGE_STARTED, which is wrong inside Construction).
// Each audit file is scanned in file order with a "current stage and unit":
//   - an entry with Stage sets the current stage; its unit is its Unit field, else the unit of
//     a 'unit:<name>' Plan Target, else - for a stage that has unit runs (UNIT_STARTED) - the
//     unit already current (the next stage's question can come before its UNIT_STARTED, and
//     UNIT_COMPLETED does not clear the unit), else no unit;
//   - an entry without Stage takes the current stage and unit;
//   - entries before the first stage entry belong to NO_STAGE ("(단계 없음)").
import { NO_STAGE } from '../../../shared/contracts/index.ts';
import type { AuditEntry } from '../../record-reader/index.ts';
import type { Placement } from './types.ts';

const UNIT_TARGET_PREFIX = 'unit:';

/** Number of the entry inside its file (the part after the last '#'). */
export const seqOf = (entry: AuditEntry): number =>
  Number(entry.recordId.slice(entry.recordId.lastIndexOf('#') + 1));

/** Entries grouped per audit file (cloneId), each group in file order. */
export function byFile(entries: readonly AuditEntry[]): AuditEntry[][] {
  const files = new Map<string, AuditEntry[]>();
  for (const entry of entries) {
    const list = files.get(entry.cloneId);
    if (list) list.push(entry);
    else files.set(entry.cloneId, [entry]);
  }
  return [...files.values()].map((list) => list.sort((a, b) => seqOf(a) - seqOf(b)));
}

const field = (entry: AuditEntry, name: string): string | null => {
  const value = entry.fields[name]?.trim();
  return value ? value : null;
};

/** The unit named by an entry itself (Unit, else a 'unit:<name>' Plan Target). */
export function ownUnit(entry: AuditEntry): string | null {
  const unit = field(entry, 'Unit');
  if (unit !== null) return unit;
  const target = field(entry, 'Plan Target');
  return target?.startsWith(UNIT_TARGET_PREFIX) ? target.slice(UNIT_TARGET_PREFIX.length) : null;
}

/** Stages with unit runs: those named by a UNIT_STARTED entry (BR27.2 trigger). */
export function unitStagesOf(entries: readonly AuditEntry[]): Set<string> {
  const stages = new Set<string>();
  for (const e of entries) {
    const stage = e.event === 'UNIT_STARTED' ? field(e, 'Stage') : null;
    if (stage !== null) stages.add(stage);
  }
  return stages;
}

export function placeEntries(
  files: readonly (readonly AuditEntry[])[],
  unitStages: ReadonlySet<string>,
): Map<string, Placement> {
  const placed = new Map<string, Placement>();
  for (const file of files) {
    let stage = NO_STAGE;
    let unit: string | null = null;
    for (const entry of file) {
      const own = field(entry, 'Stage');
      if (own !== null) {
        const named = ownUnit(entry);
        unit = named ?? (unitStages.has(own) ? unit : null);
        stage = own;
      }
      placed.set(entry.recordId, { stage, unit });
    }
  }
  return placed;
}
