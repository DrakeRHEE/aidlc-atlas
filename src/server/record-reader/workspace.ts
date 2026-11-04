// Workspace detection (BR1.1), harness folders (BR2.7) and space folders (BR1.2).
import { join } from 'node:path';
import { isNotFound, type SafeFs } from './safe-fs.ts';

/** Harness folders recognized at the workspace root (C14 harness-dirs). */
export const HARNESS_DIRS = ['.claude', '.kiro', '.codex', '.cursor', '.aidlc'] as const;

export type WorkspaceProbe = 'ok' | 'folder-missing' | 'no-aidlc-records';

const SPACES_DIR = ['aidlc', 'spaces'] as const;

async function isDirectory(fs: SafeFs, path: string): Promise<boolean> {
  try {
    return (await fs.stat(path)).isDirectory;
  } catch (err) {
    if (isNotFound(err)) return false;
    throw err;
  }
}

/** BR1.1: a folder is a workspace when aidlc/spaces/ sits directly under it. */
export async function probeWorkspace(fs: SafeFs, root: string): Promise<WorkspaceProbe> {
  if (!(await isDirectory(fs, root))) return 'folder-missing';
  if (!(await isDirectory(fs, join(root, ...SPACES_DIR)))) return 'no-aidlc-records';
  return 'ok';
}

/** BR2.7: harness folders present at the root, in HARNESS_DIRS order. */
export async function listHarnessDirs(fs: SafeFs, root: string): Promise<string[]> {
  const names = new Set(
    (await fs.readdir(root)).filter((e) => e.isDirectory).map((entry) => entry.name),
  );
  return HARNESS_DIRS.filter((dir) => names.has(dir));
}

/** BR1.2: every non-hidden folder under aidlc/spaces/ is a space, sorted by name. */
export async function listSpaceNames(fs: SafeFs, root: string): Promise<string[]> {
  return (await fs.readdir(join(root, ...SPACES_DIR)))
    .filter((e) => e.isDirectory && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
}
