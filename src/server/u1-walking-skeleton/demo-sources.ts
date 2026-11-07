// Demo data sources (BR3.1): the fixed demo workspaces under <app root>/demo/workspaces/
// in name order, then the sample plugin folder <app root>/demo/plugins/ when it exists (U15
// BR113.1), then the app repository itself (read in place, never copied).
// ATLAS_DEMO_SELF=off leaves out the repository itself (used by tests, BR3.3).
// Listing folder names is not record parsing, so it stays outside the record reader.
import { readdir, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { SourceInput } from '../record-reader/index.ts';

/**
 * The app root: the repository holding this app. Derived from this file's own location
 * (src/server/u1-walking-skeleton/ or dist/server/u1-walking-skeleton/), never from the
 * current working directory.
 */
export const APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

export const SELF_SOURCE_ID = 'demo:self';
/** U15 (BR113.1): the sample plugin folder source. */
export const DEMO_PLUGINS_SOURCE_ID = 'demo:plugins';
/** U15 (BR113.2): the sample plugin folder's location as shown by GET /sources. */
export const DEMO_PLUGINS_LOCATION = 'demo/plugins';

async function isFolder(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch (err) {
    const code = (err as { code?: unknown }).code;
    // A missing sample folder adds nothing (BR113.1); anything else must surface.
    if (code === 'ENOENT' || code === 'ENOTDIR') return false;
    throw err;
  }
}

export async function listDemoSources(
  appRoot: string = APP_ROOT,
  options: { includeSelf: boolean } = { includeSelf: true },
): Promise<SourceInput[]> {
  const demoRoot = join(appRoot, 'demo', 'workspaces');
  let names: string[] = [];
  try {
    names = (await readdir(demoRoot, { withFileTypes: true }))
      .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch (err) {
    // No demo folder is a valid configuration: the UI then says no demo records were found
    // (NFR10.3). Anything else is a real failure and must surface.
    if ((err as { code?: unknown }).code !== 'ENOENT') throw err;
  }
  const sources: SourceInput[] = names.map((name) => ({
    sourceId: `demo:${name}`,
    kind: 'demo-fixture',
    location: join(demoRoot, name),
  }));
  const pluginsRoot = join(appRoot, 'demo', 'plugins');
  if (await isFolder(pluginsRoot)) {
    sources.push({
      sourceId: DEMO_PLUGINS_SOURCE_ID,
      kind: 'demo-plugin-folder',
      location: pluginsRoot,
    });
  }
  if (options.includeSelf) {
    sources.push({ sourceId: SELF_SOURCE_ID, kind: 'demo-self', location: appRoot });
  }
  return sources;
}
