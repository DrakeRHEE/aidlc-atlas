// An in-memory read-only SafeFs for the U15 scale tests (scalability-design.md section 3: the
// fixture is plugged in through the test seam `fsFor`). Paths are absolute POSIX paths; folders
// come from the file paths; there are no links (realpath is the path itself).
import { posix } from 'node:path';
import type { DirEntry, FileInfo, SafeFs } from '../../../src/server/record-reader/index.ts';

const notFound = (path: string): Error =>
  Object.assign(new Error(`ENOENT: no such file or directory, '${path}'`), { code: 'ENOENT' });

export interface MemFs extends SafeFs {
  readonly fileCount: number;
}

export function memFs(files: ReadonlyMap<string, string>): MemFs {
  const bytes = new Map<string, Uint8Array>();
  const children = new Map<string, Map<string, boolean>>();
  const addChild = (dir: string, name: string, isDir: boolean): void => {
    let kids = children.get(dir);
    if (!kids) {
      kids = new Map();
      children.set(dir, kids);
    }
    if (!kids.has(name)) kids.set(name, isDir);
  };
  for (const [path, text] of files) {
    bytes.set(path, Buffer.from(text, 'utf8'));
    let current = path;
    let isDir = false;
    while (current !== '/') {
      const parent = posix.dirname(current);
      addChild(parent, posix.basename(current), isDir);
      current = parent;
      isDir = true;
    }
  }
  const info = (path: string): FileInfo => {
    const file = bytes.get(path);
    if (file) {
      return {
        isDirectory: false,
        isFile: true,
        isSymbolicLink: false,
        size: file.length,
        mtimeMs: 1,
      };
    }
    if (children.has(path)) {
      return { isDirectory: true, isFile: false, isSymbolicLink: false, size: 0, mtimeMs: 1 };
    }
    throw notFound(path);
  };
  return {
    fileCount: bytes.size,
    readFile: async (path) => {
      const file = bytes.get(path);
      if (!file) throw notFound(path);
      return Buffer.from(file).toString('utf8');
    },
    readdir: async (path): Promise<DirEntry[]> => {
      const kids = children.get(path);
      if (!kids) throw notFound(path);
      return [...kids].map(([name, isDirectory]) => ({ name, isDirectory, isFile: !isDirectory }));
    },
    stat: async (path) => info(path),
    lstat: async (path) => info(path),
    realpath: async (path) => {
      info(path);
      return path;
    },
    open: async (path) => {
      const file = bytes.get(path);
      if (!file) throw notFound(path);
      return {
        stat: async () => info(path),
        read: async (position, length) => file.subarray(position, position + length),
        close: async () => undefined,
      };
    },
  };
}

/** One plugin's files: a manifest, three stage files and three overlay files. */
export function pluginFiles(root: string, folder: string, out: Map<string, string>): void {
  const base = posix.join(root, folder);
  out.set(
    posix.join(base, '.aidlc-plugin', 'plugin.json'),
    JSON.stringify({
      name: folder,
      version: '1.0.0',
      description: `Demo plugin ${folder} for the scale test`,
      author: { name: 'Demo Author' },
      dependencies: ['core'],
      aidlc: { contributes: { stages: 'stages/', overlays: 'contributions/' } },
    }),
  );
  for (let i = 0; i < 3; i += 1) {
    out.set(
      posix.join(base, 'stages', 'operation', `${folder}-s${i}.md`),
      `---\nslug: ${folder}-s${i}\nname: Stage ${i}\nphase: operation\n---\n\n${'Body text. '.repeat(40)}\n`,
    );
    out.set(
      posix.join(base, 'contributions', 'construction', `target-${i}.md`),
      `---\ntarget: core-stage-${i}\n---\n\n${'Overlay text. '.repeat(40)}\n`,
    );
  }
}

/** One .claude harness: `stamps` compose stamps and a graph with `nodes` plugin nodes. */
export function harnessFiles(
  root: string,
  stamps: number,
  nodes: number,
  out: Map<string, string>,
): void {
  const data = posix.join(root, '.claude', 'tools', 'data');
  for (let i = 0; i < stamps; i += 1) {
    out.set(
      posix.join(data, `plugin-compose-plugin-${i}.json`),
      JSON.stringify({
        schemaVersion: 1,
        name: `plugin-${i}`,
        version: '1.0.0',
        sourceHash: `sha256:${'a'.repeat(64)}`,
      }),
    );
  }
  const graph = [
    {
      slug: 'intent-capture',
      name: 'Intent Capture',
      phase: 'ideation',
      produces: ['intent'],
      scopes: ['mvp'],
    },
    ...Array.from({ length: nodes }, (_, i) => ({
      slug: `plugin-${i}-stage`,
      number: '4.9',
      name: `Plugin stage ${i}`,
      plugin: `plugin-${i}`,
      phase: 'operation',
      lead_agent: 'aidlc-product-agent',
      produces: [`plugin-${i}-doc`],
      scopes: ['enterprise', 'feature', 'mvp'],
    })),
  ];
  out.set(posix.join(data, 'stage-graph.json'), JSON.stringify(graph));
  out.set(
    posix.join(data, 'harness.json'),
    JSON.stringify({ schemaVersion: 1, plugins: ['aidlc'] }),
  );
}
