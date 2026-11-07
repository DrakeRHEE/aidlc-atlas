// Real-shape U6 workspaces built as files in temporary folders (unit-test-instructions.md,
// reliability-design.md NFR6.52): harness settings of every shape (true / false objects, a
// list, a string, broken JSON), harness.json, this computer's installed_plugins.json (present
// or not), stamp histories committed with isomorphic-git, two clones of one project, a Kiro
// folder and a DocumentKB index. Nothing is committed to the repository; every value is made up.
import { createHash } from 'node:crypto';
import * as nodeFs from 'node:fs';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import git from 'isomorphic-git';
import {
  readSources,
  type SourceInput,
  type SourceKind,
  type SourceReadResult,
} from '../../../src/server/record-reader/index.ts';
import {
  addSpace,
  makeTmpDir,
  makeWorkspace,
  removeDir,
  writeFiles,
} from '../../u1-walking-skeleton/server/helpers/workspace.ts';

export { makeTmpDir, removeDir, writeFiles };

export const STAMP_REL = '.claude/tools/data/aidlc-stamp.json';
export const stampText = (version: string): string =>
  `${JSON.stringify(
    { schemaVersion: 1, frameworkVersion: version, distribution: 'claude', harnessDir: '.claude' },
    null,
    2,
  )}\n`;

export interface HarnessSpec {
  /** settings.json text, or an object written as JSON; undefined = no file. */
  readonly settings?: string | object;
  /** tools/data/harness.json `plugins` value. */
  readonly harnessPlugins?: unknown;
  /** Stamp version (written as aidlc-stamp.json), or raw text for a broken stamp. */
  readonly stamp?: string | { raw: string };
}

export interface WorkspaceSpec {
  /** Marker remote (made-up https://github.com/demo-* address); none = local path key. */
  readonly remote?: string;
  /** Harness folder -> its files. */
  readonly harnesses?: Readonly<Record<string, HarnessSpec>>;
  /** Space name -> intents (slug, dirName, uuid). */
  readonly spaces?: Readonly<
    Record<string, ReadonlyArray<{ slug: string; dirName: string; uuid?: string }>>
  >;
  /** Space name -> DocumentKB index text. */
  readonly documentIndex?: Readonly<Record<string, string>>;
}

/** Writes one workspace under `parent/name`. */
export function writeWorkspace(parent: string, name: string, spec: WorkspaceSpec = {}): string {
  const root = makeWorkspace(parent, name, {
    ...(spec.remote ? { marker: JSON.stringify({ schemaVersion: 1, remote: spec.remote }) } : {}),
    harness: Object.keys(spec.harnesses ?? {}),
  });
  const files: Record<string, string> = {};
  for (const [dir, h] of Object.entries(spec.harnesses ?? {})) {
    if (h.settings !== undefined) {
      files[`${dir}/settings.json`] =
        typeof h.settings === 'string' ? h.settings : JSON.stringify(h.settings);
    }
    if (h.harnessPlugins !== undefined) {
      files[`${dir}/tools/data/harness.json`] = JSON.stringify({ plugins: h.harnessPlugins });
    }
    if (h.stamp !== undefined) {
      files[`${dir}/tools/data/aidlc-stamp.json`] =
        typeof h.stamp === 'string' ? stampText(h.stamp) : h.stamp.raw;
    }
  }
  for (const [space, text] of Object.entries(spec.documentIndex ?? {})) {
    files[`aidlc/spaces/${space}/knowledge/documentkb/index.json`] = text;
  }
  writeFiles(root, files);
  const spaces = spec.spaces ?? { default: [{ slug: 'sample', dirName: '261001-sample' }] };
  for (const [space, intents] of Object.entries(spaces)) addSpace(root, space, intents);
  return root;
}

/** Writes <claudeHome>/plugins/installed_plugins.json with the given keys (null = no file). */
export function writeInstalledPlugins(claudeHome: string, keys: readonly string[] | null): void {
  if (keys === null) return;
  const plugins = Object.fromEntries(keys.map((k) => [k, [{ scope: 'user' }]]));
  writeFiles(claudeHome, {
    'plugins/installed_plugins.json': JSON.stringify({ version: 2, plugins }),
  });
}

/**
 * Turns a workspace into a Git repository whose stamp file changed at the given times (UTC
 * seconds): one commit per version, so stampHistory has these values in this order.
 */
export async function commitStampHistory(
  root: string,
  history: ReadonlyArray<{ version: string; at: string }>,
): Promise<void> {
  await git.init({ fs: nodeFs, dir: root, defaultBranch: 'main' });
  for (const [i, step] of history.entries()) {
    writeFiles(root, { [STAMP_REL]: stampText(step.version) });
    await git.add({ fs: nodeFs, dir: root, filepath: STAMP_REL });
    await git.commit({
      fs: nodeFs,
      dir: root,
      message: `stamp ${i}`,
      author: {
        name: 'Demo Author',
        email: 'author@example.com',
        timestamp: Math.floor(Date.parse(step.at) / 1000),
        timezoneOffset: 0,
      },
    });
  }
}

/** Reads one workspace with the real record reader. */
export async function readWorkspace(
  root: string,
  options: { sourceId?: string; kind?: SourceKind; claudeHome: string },
): Promise<Extract<SourceReadResult, { workspace: unknown }>> {
  const source: SourceInput = {
    sourceId: options.sourceId ?? 'local-00000000u6aa',
    kind: options.kind ?? 'local',
    location: root,
  };
  const outcome = await readSources([source], { claudeHome: options.claudeHome });
  const result = outcome.results[0];
  if (result?.status !== 'ok' || result.resultKind === 'plugin-folder')
    throw new Error('expected an ok read');
  return result;
}

/** A hash of every file's path, bytes and modification time under a folder. */
export function hashTree(root: string): string {
  const hash = createHash('sha256');
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name < b.name ? -1 : 1,
    )) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else
        hash
          .update(full)
          .update(readFileSync(full))
          .update(String(statSync(full).mtimeMs));
    }
  };
  walk(root);
  return hash.digest('hex');
}
