// AI-DLC versions (C19, ADR-007; BR48.1-BR48.3, BR49.1). Pure: the caller passes `now` and
// every time is compared as a UTC instant from Date.parse (NFR8.6).
//   - current version: the representative clone's stamp; null with stampUnreadable when the
//     stamp file has a ReadIssue, else '버전 정보 없음';
//   - comparison: split on '.', compare piece by piece as numbers, missing pieces are 0
//     (2.11 = 2.11.0), leading zeros read as numbers; a piece that is not digits or longer than
//     9 digits (2.12.0-beta) makes the version not comparable (never 'older');
//   - distribution: (harness, version) groups of projects; projects without a harness folder
//     count once in ('unknown', null);
//   - intent estimate: the stamp history of the intent's workspace around the intent's start
//     and end (in progress: now).
import {
  toStatusGroup,
  type HarnessVersion,
  type IntentVersionEstimate,
  type VersionGroup,
  type VersionGroupProject,
} from '../../../shared/contracts/index.ts';
import type { HarnessChoice } from './representative.ts';
import { byCodeUnit, compareNames, isDigits } from './text.ts';

const MAX_PIECE_DIGITS = 9;

/** The numeric pieces of a version, or null when it is not comparable (BR48.2). */
export function parseVersion(version: string): number[] | null {
  const pieces = version.split('.');
  const out: number[] = [];
  for (const piece of pieces) {
    if (!isDigits(piece) || piece.length > MAX_PIECE_DIGITS) return null;
    out.push(Number(piece));
  }
  return out;
}

/** Negative when a < b, 0 when equal (missing pieces are 0), positive when a > b. */
export function compareVersions(a: readonly number[], b: readonly number[]): number {
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** The stamp file of a harness folder (C14). */
export const stampFileOf = (harnessDir: string): string =>
  `${harnessDir}/tools/data/aidlc-stamp.json`;

export type VersionLine = Omit<HarnessVersion, 'isOlder' | 'newestVersion'>;

/** BR48.1: one line per harness of a project (none without a harness folder). */
export function currentVersions(
  projectKey: string,
  choices: readonly HarnessChoice[],
  isUnreadable: (sourceId: string, filePath: string) => boolean,
): VersionLine[] {
  return choices.map((c) => {
    const version = c.record.stamp?.frameworkVersion ?? null;
    return {
      projectKey,
      harness: c.harness,
      harnessDir: c.record.harnessDir,
      frameworkVersion: version,
      stampUnreadable:
        version === null && isUnreadable(c.sourceId, stampFileOf(c.record.harnessDir)),
      clonesDiffer: c.stampDiffers,
    };
  });
}

/** BR48.2: the highest comparable version of each harness over all lines. */
export function newestByHarness(lines: readonly VersionLine[]): Map<string, string> {
  const best = new Map<string, { text: string; pieces: number[] }>();
  for (const line of lines) {
    if (line.frameworkVersion === null) continue;
    const pieces = parseVersion(line.frameworkVersion);
    if (pieces === null) continue;
    const known = best.get(line.harness);
    const order = known ? compareVersions(pieces, known.pieces) : 1;
    // Equal versions (2.11 and 2.11.0): the first in code-unit order, for determinism.
    if (order > 0 || (order === 0 && known && byCodeUnit(line.frameworkVersion, known.text) < 0)) {
      best.set(line.harness, { text: line.frameworkVersion, pieces });
    }
  }
  return new Map([...best].map(([h, v]) => [h, v.text]));
}

/** True when `version` is comparable and lower than `newest`. */
export function isOlderThan(version: string | null, newest: string | null): boolean {
  if (version === null || newest === null) return false;
  const a = parseVersion(version);
  const b = parseVersion(newest);
  return a !== null && b !== null && compareVersions(a, b) < 0;
}

export function withNewest(line: VersionLine, newest: ReadonlyMap<string, string>): HarnessVersion {
  const newestVersion = newest.get(line.harness) ?? null;
  return {
    ...line,
    isOlder: isOlderThan(line.frameworkVersion, newestVersion),
    newestVersion,
  };
}

export interface VersionProject {
  readonly projectKey: string;
  readonly label: string;
  readonly orgName: string;
  readonly versions: readonly HarnessVersion[];
}

const HARNESS_ORDER = ['claude', 'kiro', 'codex', 'cursor', 'opencode', 'copilot'];
const harnessRank = (h: string): number => {
  if (h === 'unknown') return HARNESS_ORDER.length + 1;
  const i = HARNESS_ORDER.indexOf(h);
  return i < 0 ? HARNESS_ORDER.length : i;
};

/** Version order inside a harness: comparable high to low, then others, '버전 정보 없음' last. */
function compareGroupVersions(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (pa && pb) return compareVersions(pb, pa) || byCodeUnit(a, b);
  if (pa) return -1;
  if (pb) return 1;
  return byCodeUnit(a, b);
}

/** BR48.3: (harness, version) groups with their projects. */
export function versionGroups(
  projects: readonly VersionProject[],
  newest: ReadonlyMap<string, string>,
): VersionGroup[] {
  const groups = new Map<
    string,
    { harness: string; version: string | null; items: VersionGroupProject[] }
  >();
  const add = (harness: string, version: string | null, item: VersionGroupProject): void => {
    const key = `${harness}\u0000${version ?? ''}\u0000${version === null ? 'n' : 'v'}`;
    const group = groups.get(key) ?? { harness, version, items: [] };
    group.items.push(item);
    groups.set(key, group);
  };
  for (const p of projects) {
    const base = { projectKey: p.projectKey, label: p.label, orgName: p.orgName };
    if (p.versions.length === 0) add('unknown', null, { ...base, isOlder: false });
    for (const v of p.versions) add(v.harness, v.frameworkVersion, { ...base, isOlder: v.isOlder });
  }
  return [...groups.values()]
    .sort(
      (a, b) =>
        harnessRank(a.harness) - harnessRank(b.harness) ||
        byCodeUnit(a.harness, b.harness) ||
        compareGroupVersions(a.version, b.version),
    )
    .map((g) => {
      const items = [...g.items].sort(
        (a, b) => compareNames(a.label, b.label) || byCodeUnit(a.projectKey, b.projectKey),
      );
      const newestVersion = newest.get(g.harness) ?? null;
      return {
        harness: g.harness,
        frameworkVersion: g.version,
        projectCount: items.length,
        projectKeys: items.map((i) => i.projectKey),
        projects: items,
        isOlder: isOlderThan(g.version, newestVersion),
        newestVersion,
      };
    });
}

const timeOf = (iso: string | null | undefined): number | null => {
  if (iso === null || iso === undefined) return null;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : t;
};

export interface IntentTimesInput {
  readonly startedAt: string | null;
  readonly status: string;
  readonly auditTimes: readonly string[];
}

/**
 * BR49.1 times: start = startedAt, else the first audit time; end = now for an intent in
 * progress, else the last audit time (else the start).
 */
export function intentTimes(
  input: IntentTimesInput,
  now: number,
): { start: number | null; end: number | null } {
  // One pass, no spread: Math.min(...list) overflows the call stack on very long audit logs.
  let first: number | null = null;
  let last: number | null = null;
  for (const iso of input.auditTimes) {
    const t = timeOf(iso);
    if (t === null) continue;
    if (first === null || t < first) first = t;
    if (last === null || t > last) last = t;
  }
  const start = timeOf(input.startedAt) ?? first;
  const inProgress = toStatusGroup(input.status) === 'in-progress';
  const end = inProgress ? now : (last ?? start);
  return { start, end };
}

export interface EstimateInput {
  readonly intentKey: string;
  readonly harness: string;
  readonly current: string | null;
  readonly history: ReadonlyArray<{
    readonly committedAt: string;
    readonly frameworkVersion: string;
  }>;
  readonly start: number | null;
  readonly end: number | null;
}

/** The last history value at or before `time` (history in committedAt order). */
function valueAt(
  history: ReadonlyArray<{ at: number; version: string }>,
  time: number,
): string | null {
  let found: string | null = null;
  for (const h of history) {
    if (h.at > time) break;
    found = h.version;
  }
  return found;
}

/** BR49.1: versionAtStart / versionAtEnd and the basis of the estimate. */
export function estimateVersion(input: EstimateInput): IntentVersionEstimate {
  const base = { intentKey: input.intentKey, harness: input.harness, isEstimate: true as const };
  const history = input.history
    .map((h) => ({ at: timeOf(h.committedAt), version: h.frameworkVersion }))
    .filter((h): h is { at: number; version: string } => h.at !== null)
    .sort((a, b) => a.at - b.at);
  const currentOnly = (): IntentVersionEstimate =>
    input.current !== null
      ? {
          ...base,
          versionAtStart: input.current,
          versionAtEnd: input.current,
          basis: 'current-only',
        }
      : { ...base, versionAtStart: null, versionAtEnd: null, basis: 'none' };
  if (history.length === 0 || input.start === null) return currentOnly();
  const end = input.end ?? input.start;
  const atStart = valueAt(history, input.start);
  const atEnd = valueAt(history, end);
  if (atStart !== null) {
    return { ...base, versionAtStart: atStart, versionAtEnd: atEnd ?? atStart, basis: 'history' };
  }
  return { ...base, versionAtStart: null, versionAtEnd: atEnd, basis: 'history-after-start' };
}
