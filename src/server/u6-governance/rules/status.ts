// Plugin status of project x catalog entry x harness (BR46.1-BR46.3, BR51.1; ADR-004, R-05),
// judged from the committed harness settings of each harness's representative clone (BR46.0).
// Order of BR46.1:
//   (1) a known harness the entry is not offered for -> not-offered (before anything else);
//   (2) a line that cannot be judged -> unknown with its reason (BR46.2): no harness folder,
//       an unknown harness name, a harness other than Claude Code, or a settings file the
//       reader could not read (a missing file is not unreadable: not applied);
//   (3) Claude Code: a matching key in enabledPlugins -> enabled;
//   (4) a matching key written as false -> installed-disabled;
//   (5) otherwise not-applied.
// The harness data's selectedPlugins is AI-DLC's own plugin choice and is never used here.
// This computer's install record is matched independently and only added as installedHere
// (local sources only; null for Git hosting sources). Pure: no clock, no files.
import {
  isKnownHarness,
  type KnownHarness,
  type PluginRowSummary,
  type PluginState,
  type UnknownReason,
} from '../../../shared/contracts/index.ts';
import {
  EMPTY_INDEX,
  findKey,
  indexPlugins,
  matchState,
  matchTargetOf,
  type KeyMatch,
  type MatchTarget,
  type PluginIndex,
} from './match.ts';
import type { HarnessChoice } from './representative.ts';

/** A catalog entry as the rules need it. */
export interface StatusEntry {
  readonly catalogId: string;
  readonly name: string;
  readonly harnessAvailability: Readonly<Record<KnownHarness, boolean>>;
  readonly pluginIds: Readonly<Partial<Record<KnownHarness, string>>>;
  /** NFKC + lower-case name, computed once per entry by callers judging many cells. */
  readonly normalizedName?: string;
}

/** One harness line of a project, prepared once per project. */
export interface HarnessLine {
  readonly harness: string;
  readonly harnessDir: string | null;
  /** Set when the line cannot be judged for any entry (BR46.2). */
  readonly reason: UnknownReason | null;
  readonly reasonFile: string | null;
  readonly enabled: PluginIndex;
  readonly disabled: PluginIndex;
  /** This computer's install record (local sources only), else null. */
  readonly installed: PluginIndex | null;
  readonly clonesDiffer: boolean;
}

/** The settings file of a harness folder (C14). */
export const settingsFileOf = (harnessDir: string): string => `${harnessDir}/settings.json`;

/** A line for a project without any harness folder. */
export const NO_HARNESS_LINE: HarnessLine = Object.freeze({
  harness: 'unknown',
  harnessDir: null,
  reason: 'no-harness-folder',
  reasonFile: null,
  enabled: EMPTY_INDEX,
  disabled: EMPTY_INDEX,
  installed: null,
  clonesDiffer: false,
});

/**
 * The harness lines of a project from its representative clones. `isUnreadable(sourceId,
 * filePath)` tells whether the snapshot has a ReadIssue for that file of that source.
 */
export function harnessLines(
  choices: readonly HarnessChoice[],
  isUnreadable: (sourceId: string, filePath: string) => boolean,
): HarnessLine[] {
  if (choices.length === 0) return [NO_HARNESS_LINE];
  return choices.map((c): HarnessLine => {
    const dir = c.record.harnessDir;
    let reason: UnknownReason | null = null;
    let reasonFile: string | null = null;
    if (!isKnownHarness(c.harness)) reason = 'unknown-harness';
    else if (c.harness !== 'claude') reason = 'harness-unsupported';
    else if (isUnreadable(c.sourceId, settingsFileOf(dir))) {
      reason = 'settings-unreadable';
      reasonFile = settingsFileOf(dir);
    }
    const installed = c.harness === 'claude' && c.record.installedHere !== null;
    return {
      harness: c.harness,
      harnessDir: dir,
      reason,
      reasonFile,
      enabled: reason === null ? indexPlugins(c.record.enabledPlugins) : EMPTY_INDEX,
      disabled: reason === null ? indexPlugins(c.record.disabledPlugins) : EMPTY_INDEX,
      installed: installed ? indexPlugins(c.record.installedHere ?? []) : null,
      clonesDiffer: c.pluginsDiffer,
    };
  });
}

export interface CellResult {
  readonly state: PluginState;
  readonly reason: UnknownReason | null;
  readonly reasonFile: string | null;
  readonly match: KeyMatch | null;
  readonly installedHere: boolean | null;
  readonly clonesDiffer: boolean;
}

/** BR46.1-BR46.3 for one entry in one harness line. */
export function judgeCell(entry: StatusEntry, line: HarnessLine): CellResult {
  if (isKnownHarness(line.harness) && entry.harnessAvailability[line.harness] === false) {
    return {
      state: 'not-offered',
      reason: null,
      reasonFile: null,
      match: null,
      installedHere: null,
      clonesDiffer: false,
    };
  }
  const pluginId = isKnownHarness(line.harness) ? entry.pluginIds[line.harness] : undefined;
  const target: MatchTarget =
    entry.normalizedName !== undefined
      ? { normalizedName: entry.normalizedName, pluginId }
      : matchTargetOf(entry.name, pluginId);
  const installedHere = line.installed === null ? null : findKey(target, line.installed) !== null;
  if (line.reason !== null) {
    return {
      state: 'unknown',
      reason: line.reason,
      reasonFile: line.reasonFile,
      match: null,
      installedHere,
      clonesDiffer: line.clonesDiffer,
    };
  }
  const found = matchState(target, line.enabled, line.disabled);
  return {
    state: found?.state ?? 'not-applied',
    reason: null,
    reasonFile: null,
    match: found ? { matchedBy: found.matchedBy, pluginKey: found.pluginKey } : null,
    installedHere,
    clonesDiffer: line.clonesDiffer,
  };
}

/**
 * BR51.1 '플러그인 켜짐 n/m': m = entries offered for any known harness of the project, n = of
 * those, entries enabled in any harness. A project none of whose lines can be judged gets its
 * first line's reason instead (never '0/0').
 */
export function summarizeRow(
  entries: readonly StatusEntry[],
  lines: readonly HarnessLine[],
  stateAt: (entryIndex: number, lineIndex: number) => PluginState,
): PluginRowSummary {
  const judgeable = lines.some((l) => l.reason === null);
  if (!judgeable) {
    return { enabled: 0, offered: 0, unknownReason: lines[0]?.reason ?? 'no-harness-folder' };
  }
  let offered = 0;
  let enabled = 0;
  entries.forEach((entry, e) => {
    const isOffered = lines.some(
      (l) => isKnownHarness(l.harness) && entry.harnessAvailability[l.harness],
    );
    if (!isOffered) return;
    offered += 1;
    if (lines.some((_, l) => stateAt(e, l) === 'enabled')) enabled += 1;
  });
  return { enabled, offered, unknownReason: null };
}
