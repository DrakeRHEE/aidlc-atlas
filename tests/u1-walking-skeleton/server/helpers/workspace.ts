// Builds small AI-DLC workspaces in temporary folders for tests (unit-test-instructions.md:
// the file system is never mocked; each test makes real files under os.tmpdir()).
import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
  type Stats,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { SafeFs } from '../../../../src/server/record-reader/index.ts';

export function makeTmpDir(prefix = 'atlas-test-'): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

export function removeDir(path: string): void {
  rmSync(path, { recursive: true, force: true });
}

/** Writes files given as { 'relative/path': 'content' } under root. */
export function writeFiles(root: string, files: Record<string, string>): void {
  for (const [rel, content] of Object.entries(files)) {
    const full = join(root, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
}

export interface StateOptions {
  readonly version?: number | string;
  readonly startDate?: string;
  readonly scope?: string;
  readonly currentStage?: string;
  readonly currentMark?: '-' | '?' | 'R';
}

/** A minimal aidlc-state.md in the real 2.x layout. */
export function stateFile(options: StateOptions = {}): string {
  const {
    version = 8,
    startDate = '2026-10-01T00:00:00Z',
    scope = 'feature',
    currentStage = 'requirements-analysis',
    currentMark = '-',
  } = options;
  return [
    '# AI-DLC State Tracking',
    '',
    '## Project Information',
    '- **Project**: test project',
    `- **Scope**: ${scope}`,
    `- **Start Date**: ${startDate}`,
    `- **State Version**: ${version}`,
    '',
    '## Phase Progress',
    '<!-- Status values: Pending, Active, Verified, Skipped -->',
    '',
    '- **Initialization**: Verified',
    '- **Inception**: Active',
    '- **Construction**: Pending',
    '',
    '## Stage Progress',
    '### INCEPTION PHASE',
    '- [x] practices-discovery — EXECUTE',
    `- [${currentMark}] ${currentStage} — EXECUTE`,
    '- [ ] user-stories — EXECUTE',
    '',
  ].join('\n');
}

export interface IntentSpec {
  readonly slug: string;
  readonly status?: string;
  readonly dirName?: string;
  readonly uuid?: string;
  readonly scope?: string;
  /** State file text; undefined writes a default one, null writes none. */
  readonly state?: string | null;
  /** Do not create the record folder at all. */
  readonly noFolder?: boolean;
}

export function intentsJson(intents: readonly IntentSpec[]): string {
  return JSON.stringify(
    intents.map((i) => ({
      uuid: i.uuid ?? '00000000-0000-7000-8000-000000000000',
      slug: i.slug,
      ...(i.dirName !== undefined ? { dirName: i.dirName } : {}),
      ...(i.scope !== undefined ? { scope: i.scope } : { scope: 'feature' }),
      status: i.status ?? 'in-flight',
    })),
    null,
    2,
  );
}

/** Creates a space with the given intents; record folders use dirName (or legacy names). */
export function addSpace(root: string, space: string, intents: readonly IntentSpec[]): void {
  const base = join('aidlc', 'spaces', space, 'intents');
  const files: Record<string, string> = { [join(base, 'intents.json')]: intentsJson(intents) };
  for (const intent of intents) {
    if (intent.noFolder || intent.dirName === undefined) continue;
    if (!/^[^/\\]+$/.test(intent.dirName) || intent.dirName.includes('..')) continue;
    if (intent.state === null) mkdirSync(join(root, base, intent.dirName), { recursive: true });
    else files[join(base, intent.dirName, 'aidlc-state.md')] = intent.state ?? stateFile();
  }
  writeFiles(root, files);
}

/** A workspace root with aidlc/spaces/ and optional marker or Git config. */
export function makeWorkspace(
  parent: string,
  name: string,
  options: { marker?: string; gitConfig?: string; harness?: readonly string[] } = {},
): string {
  const root = join(parent, name);
  mkdirSync(join(root, 'aidlc', 'spaces'), { recursive: true });
  if (options.marker !== undefined) writeFiles(root, { 'atlas-workspace.json': options.marker });
  if (options.gitConfig !== undefined) writeFiles(root, { '.git/config': options.gitConfig });
  for (const dir of options.harness ?? []) mkdirSync(join(root, dir), { recursive: true });
  return root;
}

export const gitConfigWithOrigin = (url: string, extra = ''): string =>
  [
    '[core]',
    '\trepositoryformatversion = 0',
    extra,
    '[remote "origin"]',
    `\turl = ${url}`,
    '\tfetch = +refs/heads/*:refs/remotes/origin/*',
    '',
  ].join('\n');

/** A SafeFs backed by synchronous node:fs calls: resolves within microtasks only. */
export function syncFs(): SafeFs {
  const info = (s: Stats) => ({
    isDirectory: s.isDirectory(),
    isFile: s.isFile(),
    isSymbolicLink: s.isSymbolicLink(),
    size: Number(s.size),
    mtimeMs: Number(s.mtimeMs),
  });
  const wrap =
    <A extends unknown[], R>(fn: (...args: A) => R) =>
    async (...args: A): Promise<R> =>
      fn(...args);
  return {
    readFile: wrap((p: string) => readFileSync(p, 'utf8')),
    readdir: wrap((p: string) =>
      readdirSync(p, { withFileTypes: true }).map((e) => ({
        name: e.name,
        isDirectory: e.isDirectory(),
        isFile: e.isFile(),
      })),
    ),
    stat: wrap((p: string) => info(statSync(p))),
    lstat: wrap((p: string) => info(lstatSync(p))),
    realpath: wrap((p: string) => realpathSync(p)),
  };
}
