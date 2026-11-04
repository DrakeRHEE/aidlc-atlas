// BR45.1 (Q1 A): a catalog entry matches a settings plugin key by the harness's plugin id when
// the entry has one (exact, case-sensitive), otherwise by name: the key's part before '@' (the
// whole key without '@') in NFKC + lower case equals the entry name in the same form. When
// several keys match, enabled wins over installed-disabled and the key shown is the first in
// code-unit order. Keys are indexed once per harness record so each entry is one lookup
// (performance-design.md NFR1.52). Pure.
import type { MatchedBy } from '../../../shared/contracts/index.ts';
import { byCodeUnit, nfkcLower } from './text.ts';

export interface PluginIndex {
  readonly exact: ReadonlySet<string>;
  /** Normalized name -> keys with that name, in code-unit order. */
  readonly byName: ReadonlyMap<string, readonly string[]>;
}

/** The name part of a plugin key ('jira-sync@company' -> 'jira-sync'), normalized. */
export function pluginNameOf(key: string): string {
  const at = key.indexOf('@');
  return nfkcLower(at >= 0 ? key.slice(0, at) : key);
}

export function indexPlugins(keys: readonly string[] = []): PluginIndex {
  const byName = new Map<string, string[]>();
  for (const key of keys) {
    const name = pluginNameOf(key);
    const list = byName.get(name);
    if (list) list.push(key);
    else byName.set(name, [key]);
  }
  for (const list of byName.values()) list.sort(byCodeUnit);
  return { exact: new Set(keys), byName };
}

export const EMPTY_INDEX: PluginIndex = indexPlugins([]);

/** What an entry is matched with in one harness. */
export interface MatchTarget {
  /** NFKC + lower-case entry name. */
  readonly normalizedName: string;
  /** The entry's plugin id for this harness; undefined or '' means match by name. */
  readonly pluginId: string | undefined;
}

export function matchTargetOf(name: string, pluginId: string | undefined): MatchTarget {
  return { normalizedName: nfkcLower(name), pluginId };
}

export interface KeyMatch {
  readonly matchedBy: MatchedBy;
  /** The first matching key in code-unit order. */
  readonly pluginKey: string;
}

export function findKey(target: MatchTarget, index: PluginIndex): KeyMatch | null {
  if (target.pluginId !== undefined && target.pluginId !== '') {
    return index.exact.has(target.pluginId)
      ? { matchedBy: 'id', pluginKey: target.pluginId }
      : null;
  }
  const keys = index.byName.get(target.normalizedName);
  const first = keys?.[0];
  return first === undefined ? null : { matchedBy: 'name', pluginKey: first };
}

export interface StateMatch extends KeyMatch {
  readonly state: 'enabled' | 'installed-disabled';
}

/** Enabled first, then installed-disabled; null when no key matches (not applied). */
export function matchState(
  target: MatchTarget,
  enabled: PluginIndex,
  disabled: PluginIndex,
): StateMatch | null {
  const on = findKey(target, enabled);
  if (on) return { ...on, state: 'enabled' };
  const off = findKey(target, disabled);
  return off ? { ...off, state: 'installed-disabled' } : null;
}
