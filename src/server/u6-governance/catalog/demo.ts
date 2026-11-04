// The repository's demo catalog (BR44.2, NFR6.49): <app root>/demo/plugin-catalog.json, read
// only. Every entry passes the same read-time re-check as a saved catalog; a missing, too large
// or broken file gives an empty catalog and `broken` (shown as meta.demoBaseBroken, like U3's
// demo mapping table).
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { CatalogEntry } from '../../../shared/contracts/index.ts';
import { readStoredEntry } from './validate.ts';

export const DEMO_CATALOG_FILE = join('demo', 'plugin-catalog.json');
/** The saved catalog's own bound (NFR1.59). */
const DEMO_CATALOG_MAX_BYTES = 2 * 1024 * 1024;

export interface DemoCatalog {
  readonly entries: readonly CatalogEntry[];
  /** Entries left out by the read-time check. */
  readonly dropped: number;
  readonly broken: boolean;
}

const EMPTY: DemoCatalog = Object.freeze({ entries: [], dropped: 0, broken: true });

/** Re-checks a list of saved entries (BR44.2); returns the kept ones and the dropped count. */
export function readEntries(raw: readonly unknown[]): { entries: CatalogEntry[]; dropped: number } {
  const taken = new Set<string>();
  const entries: CatalogEntry[] = [];
  let dropped = 0;
  for (const item of raw) {
    const checked = readStoredEntry(item, taken);
    if (checked.entry === null) dropped += 1;
    else entries.push(checked.entry);
  }
  return { entries, dropped };
}

export async function loadDemoCatalog(appRoot: string): Promise<DemoCatalog> {
  const file = join(appRoot, DEMO_CATALOG_FILE);
  let text: string;
  try {
    // Any read failure (missing, unreadable, a folder, too large) means an empty catalog.
    if ((await stat(file)).size > DEMO_CATALOG_MAX_BYTES) return EMPTY;
    text = await readFile(file, 'utf8');
  } catch {
    return EMPTY;
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return EMPTY;
  }
  const list = (value as { entries?: unknown } | null)?.entries;
  if (!Array.isArray(list)) return EMPTY;
  const { entries, dropped } = readEntries(list);
  return { entries: Object.freeze(entries), dropped, broken: false };
}
