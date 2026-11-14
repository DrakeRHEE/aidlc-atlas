// aidlc-state.md parsing (BR1.3, BR1.5, C14). Only State Version 8 (AI-DLC 2.x) is read.
// Fields read: Project Information (Scope, Start Date, State Version), Phase Progress,
// Stage Progress. The **Project** description preview is never read.
import { join } from 'node:path';
import { addIssue, isOutsideRoot, isStopped, type SourceContext } from './context.ts';
import { cachedFile, readInsideCapped, TOO_LARGE } from './cursor.ts';
import { isNotFound } from './safe-fs.ts';
import type { PhaseStatus, StageChecklistItem, StateStatus } from './types.ts';

export const STATE_FILE = 'aidlc-state.md';
export const SUPPORTED_STATE_VERSION = 8;

const PHASE_STATUSES: ReadonlySet<string> = new Set(['Pending', 'Active', 'Verified', 'Skipped']);
/** Stage marks that mean "this is where the work is now": in progress, awaiting approval, revising. */
const CURRENT_MARKS: ReadonlySet<string> = new Set(['-', '?', 'R']);

const FIELD_LINE = /^- \*\*(.+?)\*\*:[ \t]*(.*)$/;
const STAGE_LINE = /^- \[(.)\] (\S+)/;
/** U4 (BR34.2): '- [<mark>] <stage> — <EXECUTE|SKIP>'; the mode part may be missing. */
const CHECKLIST_LINE = /^- \[(.)\] (\S+)(?:\s+—\s+(\S+))?\s*$/;
const PHASE_GROUP = /^### (.+) PHASE$/;

export interface ParsedState {
  readonly stateVersion: number | null;
  readonly startedAt: string | null;
  readonly scope: string | null;
  readonly currentStage: string | null;
  readonly phaseProgress: Record<string, PhaseStatus>;
  /** U4 (C9, BR34.2): every Stage Progress line in file order. */
  readonly stageChecklist: StageChecklistItem[];
}

/**
 * BR34.2: the Stage Progress lines of a state file text, with the '### <PHASE> PHASE' group
 * each belongs to. Unknown marks are kept as written; lines that are not stage lines are
 * skipped (they are not unreadable records).
 */
export function parseStageChecklist(text: string): StageChecklistItem[] {
  const items: StageChecklistItem[] = [];
  let inSection = false;
  let phase: string | null = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trimEnd();
    if (line.startsWith('## ')) {
      inSection = line.slice(3).trim() === 'Stage Progress';
      continue;
    }
    if (!inSection) continue;
    const group = PHASE_GROUP.exec(line);
    if (group) {
      phase = (group[1] ?? '').trim().toLowerCase();
      continue;
    }
    const stage = CHECKLIST_LINE.exec(line);
    if (stage?.[2]) {
      items.push({ stage: stage[2], mark: stage[1] ?? ' ', mode: stage[3] ?? null, phase });
    }
  }
  return items;
}

/** Converts a recorded timestamp to UTC ISO 8601, or null when it cannot be read. */
export function toUtcIso(value: string): string | null {
  const text = value.trim();
  // Only timestamps with an explicit zone are accepted, so the result never depends on TZ.
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(text)) {
    return null;
  }
  const ms = Date.parse(text);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

/** Pure parser for the text of an aidlc-state.md file. */
export function parseState(text: string): ParsedState {
  let section = '';
  let stateVersion: number | null = null;
  let startedAt: string | null = null;
  let scope: string | null = null;
  let currentStage: string | null = null;
  const phaseProgress: Record<string, PhaseStatus> = {};

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trimEnd();
    const heading = /^## (.+)$/.exec(line);
    if (heading) {
      section = (heading[1] ?? '').trim();
      continue;
    }
    const field = FIELD_LINE.exec(line);
    if (section === 'Project Information' && field) {
      const [, name = '', value = ''] = field;
      if (name === 'State Version')
        stateVersion = /^\d+$/.test(value.trim()) ? Number(value) : null;
      else if (name === 'Start Date') startedAt = toUtcIso(value);
      else if (name === 'Scope') scope = value.trim() === '' ? null : value.trim();
    } else if (section === 'Phase Progress' && field) {
      const [, name = '', value = ''] = field;
      if (PHASE_STATUSES.has(value.trim()))
        phaseProgress[name.trim()] = value.trim() as PhaseStatus;
    } else if (section === 'Stage Progress' && currentStage === null) {
      const stage = STAGE_LINE.exec(line);
      if (stage && CURRENT_MARKS.has(stage[1] ?? '')) currentStage = stage[2] ?? null;
    }
  }
  return {
    stateVersion,
    startedAt,
    scope,
    currentStage,
    phaseProgress,
    stageChecklist: parseStageChecklist(text),
  };
}

export interface IntentStateResult {
  readonly stateStatus: StateStatus;
  readonly state: ParsedState | null;
}

/** BR1.5: reads one record folder's state file. `recordRel` is workspace-relative. */
export async function readIntentState(
  ctx: SourceContext,
  recordRel: string,
): Promise<IntentStateResult> {
  const fileRel = `${recordRel}/${STATE_FILE}`;
  const path = join(ctx.root, recordRel, STATE_FILE);
  // BR15.6 (U2): unchanged state files reuse the last result.
  return cachedFile(ctx, fileRel, path, async (): Promise<IntentStateResult> => {
    let text: string | typeof TOO_LARGE;
    try {
      // U31 (BR314.2): at most limit + 1 bytes; a file over 64 MiB is left out (too-large).
      text = await readInsideCapped(ctx, fileRel, path);
    } catch (err) {
      if (isNotFound(err)) return { stateStatus: 'missing', state: null };
      if (isStopped(err)) throw err;
      addIssue(ctx, fileRel, isOutsideRoot(err) ? 'unsafe-path' : 'unreadable-file');
      return { stateStatus: 'unreadable', state: null };
    }
    if (text === TOO_LARGE) return { stateStatus: 'unreadable', state: null };
    const state = parseState(text);
    if (state.stateVersion !== SUPPORTED_STATE_VERSION) {
      addIssue(ctx, fileRel, 'unsupported-format');
      return { stateStatus: 'unsupported', state: null };
    }
    return { stateStatus: 'ok', state };
  });
}
