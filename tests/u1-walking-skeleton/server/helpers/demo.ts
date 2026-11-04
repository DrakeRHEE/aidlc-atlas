// Test helpers for reading the fixed demo dataset (read-only) with plain fs calls.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
export const DEMO_ROOT = join(APP_ROOT, 'demo', 'workspaces');
/** U7 (NFR4.5): every sample file of the repository (workspaces, demo-guide, mappings, catalog). */
export const SAMPLE_ROOT = join(APP_ROOT, 'demo');

/** Lists every file under a directory, depth first, as paths relative to that directory. */
export function listFiles(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) out.push(relative(root, full));
    }
  };
  if (existsSync(root)) walk(root);
  return out.sort();
}

export function listDirs(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
}

export function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

export function isDir(path: string): boolean {
  return existsSync(path) && statSync(path).isDirectory();
}
