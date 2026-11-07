// U15 test fixtures: plugin folders and harness plugin files built as real files in temporary
// folders (created and removed by each test file), plus fs doubles over nodeSafeFs: an open
// counter (parse calls), a stat that lies about one file's size, a throwing and a slow fs.
// Every name, version and author here is made up.
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import {
  readSources,
  type ReadOptions,
  type SafeFs,
  type SourceInput,
  type SourceKind,
  type SourceReadResult,
} from '../../../src/server/record-reader/index.ts';
import { nodeSafeFs } from '../../../src/server/record-reader/safe-fs.ts';
import {
  makeTmpDir,
  makeWorkspace,
  removeDir,
  writeFiles,
} from '../../u1-walking-skeleton/server/helpers/workspace.ts';

export { makeWorkspace, removeDir, writeFiles };

/** A temporary folder by its real path (macOS /var is a link to /private/var). */
export const tempDir = (prefix = 'u15-'): string => realpathSync(makeTmpDir(prefix));

export const PLUGIN_SOURCE_ID = 'plugin-0123456789ab';

export const pluginSource = (
  location: string,
  kind: SourceKind = 'plugin-folder',
  sourceId = PLUGIN_SOURCE_ID,
): SourceInput => ({ sourceId, kind, location });

export interface PluginSpec {
  readonly name?: string;
  readonly version?: string;
  readonly manifest?: string;
  readonly stages?: Readonly<Record<string, string>>;
  readonly overlays?: Readonly<Record<string, string>>;
  readonly extra?: Readonly<Record<string, unknown>>;
}

export const manifestJson = (
  name: string,
  version: string,
  contributes: Record<string, string> = {},
  extra: Record<string, unknown> = {},
): string =>
  JSON.stringify({
    name,
    version,
    description: `Demo plugin ${name}`,
    author: { name: 'Demo Author' },
    dependencies: ['core'],
    ...extra,
    aidlc: { contributes },
  });

export const stageMd = (slug: string | null, body = 'Body text.\n'): string =>
  `---\n${slug === null ? '' : `slug: ${slug}\n`}name: Demo stage\nphase: operation\n---\n\n${body}`;

export const overlayMd = (target: string | null, body = 'Overlay text.\n'): string =>
  `---\n${target === null ? '' : `target: ${target}\n`}---\n\n${body}`;

/**
 * Writes one plugin folder: `<root>/<folder>/.aidlc-plugin/plugin.json` and its stage files
 * (`stages/<phase>/<file>`) and overlay files (`contributions/<phase>/<file>`).
 */
export function writePlugin(root: string, folder: string, spec: PluginSpec = {}): void {
  const contributes: Record<string, string> = {};
  if (spec.stages) contributes.stages = 'stages/';
  if (spec.overlays) contributes.overlays = 'contributions/';
  const files: Record<string, string> = {
    [`${folder}/.aidlc-plugin/plugin.json`]:
      spec.manifest ??
      manifestJson(spec.name ?? folder, spec.version ?? '0.1.0', contributes, { ...spec.extra }),
  };
  for (const [rel, text] of Object.entries(spec.stages ?? {}))
    files[`${folder}/stages/${rel}`] = text;
  for (const [rel, text] of Object.entries(spec.overlays ?? {}))
    files[`${folder}/contributions/${rel}`] = text;
  writeFiles(root, files);
}

/** Reads one source with readSources; the result of that one source. */
export async function readOne(
  source: SourceInput,
  options: ReadOptions = {},
): Promise<SourceReadResult> {
  const outcome = await readSources([source], options);
  return outcome.results[0]!;
}

/** Reads one plugin folder and returns its ok result (throws otherwise). */
export async function readFolder(location: string, options: ReadOptions = {}) {
  const result = await readOne(pluginSource(location), options);
  if (result.status !== 'ok' || result.resultKind !== 'plugin-folder') {
    throw new Error(`expected a plugin folder result: ${JSON.stringify(result)}`);
  }
  return result;
}

/** nodeSafeFs that counts handle opens (each open = one parse of a JSON or frontmatter file). */
export function countingFs(base: SafeFs = nodeSafeFs): SafeFs & { opens: string[] } {
  const opens: string[] = [];
  return {
    ...base,
    opens,
    open: async (path: string) => {
      opens.push(path);
      return base.open!(path);
    },
  };
}

/**
 * A fs whose handle for files ending with `suffix` says the file is `claimed` bytes long but
 * returns `actual` bytes on read (a file that grew after stat).
 */
export function lyingStatFs(suffix: string, claimed: number, actual: number): SafeFs {
  return {
    ...nodeSafeFs,
    open: async (path: string) => {
      const real = await nodeSafeFs.open!(path);
      if (!path.endsWith(suffix)) return real;
      return {
        stat: async () => ({ ...(await real.stat()), size: claimed }),
        read: async () => new Uint8Array(actual).fill(0x20),
        close: () => real.close(),
      };
    },
  };
}

/** A fs whose readdir of `path` throws an I/O error (EIO). */
export function throwingReaddirFs(path: string): SafeFs {
  return {
    ...nodeSafeFs,
    readdir: async (p: string) => {
      if (p === path)
        throw Object.assign(new Error(`EIO: i/o error, scandir '${p}'`), { code: 'EIO' });
      return nodeSafeFs.readdir(p);
    },
  };
}

/** A fs whose every operation waits `ms` first. */
export function slowFs(ms: number): SafeFs {
  const wait = <T>(work: () => Promise<T>): Promise<T> =>
    new Promise((resolve, reject) => setTimeout(() => work().then(resolve, reject), ms));
  return {
    readFile: (p) => wait(() => nodeSafeFs.readFile(p)),
    readdir: (p) => wait(() => nodeSafeFs.readdir(p)),
    stat: (p) => wait(() => nodeSafeFs.stat(p)),
    lstat: (p) => wait(() => nodeSafeFs.lstat(p)),
    realpath: (p) => wait(() => nodeSafeFs.realpath(p)),
    open: (p) => wait(() => nodeSafeFs.open!(p)),
  };
}

/** A workspace with a .claude harness whose tools/data holds the given files. */
export function claudeWorkspace(
  parent: string,
  name: string,
  data: Record<string, string>,
  harness = '.claude',
): string {
  const root = makeWorkspace(parent, name, { harness: [harness] });
  writeFiles(
    root,
    Object.fromEntries(
      Object.entries(data).map(([file, text]) => [join(harness, 'tools', 'data', file), text]),
    ),
  );
  return root;
}

export const stampJson = (name: string, version = '0.1.0', hash = 'sha256:demo'): string =>
  JSON.stringify({ schemaVersion: 1, name, version, sourceHash: hash });

export const graphNode = (fields: Record<string, unknown>): Record<string, unknown> => ({
  slug: 'prd-doc-generate',
  number: '4.8',
  name: 'PRD Document Generation',
  plugin: 'prd-doc',
  phase: 'operation',
  lead_agent: 'aidlc-product-agent',
  produces: ['prd-doc-prd-document'],
  scopes: ['feature', 'mvp'],
  ...fields,
});

export const workspaceSource = (location: string, sourceId = 'demo:ws'): SourceInput => ({
  sourceId,
  kind: 'demo-fixture',
  location,
});
