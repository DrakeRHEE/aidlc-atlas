// BR46.0 (reliability-design.md NFR6.50): when a project is read from several clones, each
// harness takes the values of one representative clone - local sources first (kind local or
// demo; never judged by installedHere, which is null for a local clone without an install
// record), then the smallest sourceId in code-unit order. The other clones only add
// clonesDiffer when their plugin settings or stamp differ. Pure: no clock, no files.
import type { HarnessRecord } from '../../../shared/contracts/index.ts';
import { byCodeUnit } from './text.ts';

export type CloneKind = 'local' | 'git-hosting' | 'demo';

/** One workspace record of a project with the kind of its source. */
export interface CloneRecord {
  readonly sourceId: string;
  readonly kind: CloneKind;
  readonly harnesses: readonly HarnessRecord[];
}

export interface HarnessChoice {
  readonly harness: string;
  readonly sourceId: string;
  readonly kind: CloneKind;
  readonly record: HarnessRecord;
  /** Another clone's enabled or disabled plugins differ from the representative's. */
  readonly pluginsDiffer: boolean;
  /** Another clone's stamp version differs from the representative's. */
  readonly stampDiffers: boolean;
}

const rankOf = (kind: CloneKind): number => (kind === 'git-hosting' ? 1 : 0);

export function compareClones(a: CloneRecord, b: CloneRecord): number {
  return rankOf(a.kind) - rankOf(b.kind) || byCodeUnit(a.sourceId, b.sourceId);
}

/** The harness order of a project: as the reader lists harness folders, then by name. */
const HARNESS_ORDER = ['claude', 'kiro', 'codex', 'cursor', 'opencode', 'copilot'];
const harnessRank = (h: string): number => {
  const i = HARNESS_ORDER.indexOf(h);
  return i < 0 ? HARNESS_ORDER.length : i;
};

const sameSet = (a: readonly string[] = [], b: readonly string[] = []): boolean => {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((x) => set.has(x));
};

const pluginsEqual = (a: HarnessRecord, b: HarnessRecord): boolean =>
  sameSet(a.enabledPlugins, b.enabledPlugins) && sameSet(a.disabledPlugins, b.disabledPlugins);

const stampOf = (h: HarnessRecord): string | null => h.stamp?.frameworkVersion ?? null;

/**
 * One choice per harness found in any clone, in harness order. Empty when no clone has a
 * harness folder (the caller shows one 'no-harness-folder' line).
 */
export function chooseRepresentatives(clones: readonly CloneRecord[]): HarnessChoice[] {
  const ordered = [...clones].sort(compareClones);
  const byHarness = new Map<string, Array<{ clone: CloneRecord; record: HarnessRecord }>>();
  for (const clone of ordered) {
    for (const record of clone.harnesses) {
      const list = byHarness.get(record.harness) ?? [];
      // One record per harness and clone: the first folder the reader listed.
      if (!list.some((x) => x.clone === clone)) list.push({ clone, record });
      byHarness.set(record.harness, list);
    }
  }
  const choices: HarnessChoice[] = [];
  for (const [harness, list] of byHarness) {
    const [first, ...others] = list;
    if (!first) continue;
    choices.push({
      harness,
      sourceId: first.clone.sourceId,
      kind: first.clone.kind,
      record: first.record,
      pluginsDiffer: others.some((o) => !pluginsEqual(first.record, o.record)),
      stampDiffers: others.some((o) => stampOf(o.record) !== stampOf(first.record)),
    });
  }
  return choices.sort(
    (a, b) => harnessRank(a.harness) - harnessRank(b.harness) || byCodeUnit(a.harness, b.harness),
  );
}
