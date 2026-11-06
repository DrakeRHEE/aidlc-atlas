// U9 scale data (nfr-requirements performance-requirements.md "시험 데이터"; performance-design.md
// section 7): 2,000 intents written into a temporary folder in the real record shape - state
// files, intents.json and the stage trace records - with a fixed seed. 20 large intents (50
// trace files, about 1,900 coverage lines, 300 matrix rows; 20 top FRs x 4 subs + 20 NFRs, 9
// units) and 1,980 small ones (10 files, about 200 lines, 50 rows; one unit). Paths average
// about 80 characters. All values are made up; nothing is committed (project.md). The real
// readSources reads the snapshot; cleanup() removes the folder. The memory test takes the same
// records in memory (inMemory: a read-only SafeFs given as fsFor), so the two large data sets
// never load the disk at the same time.
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { FileInfo, ReadHandle, SafeFs } from '../../../src/server/record-reader/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { loadSnapshot } from '../../../src/server/snapshot/load.ts';
import { readWorkspace, stateMd, SOURCE_ID } from './u9-setup.ts';

export { SOURCE_ID };

const SPACE = 'default';
const STAGES: readonly (readonly [string, string])[] = [
  ['requirements-analysis', 'x'],
  ['user-stories', 'x'],
  ['domain-design', 'x'],
  ['units-generation', 'x'],
  ['functional-design', 'x'],
  ['nfr-requirements', 'x'],
  ['nfr-design', 'x'],
  ['infrastructure-design', 'x'],
  ['code-generation', 'x'],
  ['build-and-test', 'x'],
];

/** mulberry32 (the same small generator as the demo audit script). */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Shape {
  readonly tops: number;
  readonly subs: number;
  readonly nfrs: number;
  readonly units: number;
  readonly acsPerStory: number;
  readonly detailsPerNfr: number;
  readonly extraRows: number;
}

const BIG: Shape = {
  tops: 20,
  subs: 4,
  nfrs: 20,
  units: 9,
  acsPerStory: 4,
  detailsPerNfr: 1,
  extraRows: 120,
};
const SMALL: Shape = {
  tops: 5,
  subs: 3,
  nfrs: 4,
  units: 1,
  acsPerStory: 3,
  detailsPerNfr: 2,
  extraRows: 42,
};

const json = (value: unknown): string => JSON.stringify(value);
const cov = (id: string, target: string, status = 'OK') => ({ id, status, target });

function codePath(rand: () => number, story: string, n: number): string {
  const area = Math.floor(rand() * 40);
  return `src/server/feature-area-${area}/module-${story.replace('.', '-')}/handlers/criterion-${n}-implementation.ts`;
}

/** The trace files of one intent (relative path -> content). */
function intentFiles(shape: Shape, rand: () => number): Record<string, string> {
  const units = Array.from({ length: shape.units }, (_, u) => `u${u + 1}-part-${u + 1}`);
  const ids: { id: string; kind: string; of?: string }[] = [];
  const us: ReturnType<typeof cov>[] = [];
  const dd: ReturnType<typeof cov>[] = [];
  const ug: ReturnType<typeof cov>[] = [];
  const fd = new Map<string, ReturnType<typeof cov>[]>(units.map((u) => [u, []]));
  const cg = new Map<string, ReturnType<typeof cov>[]>(units.map((u) => [u, []]));
  let storyIndex = 0;
  for (let t = 1; t <= shape.tops; t += 1) {
    ids.push({ id: `FR${t}`, kind: 'functional' });
    for (let s = 1; s <= shape.subs; s += 1) {
      const sub = `FR${t}.${s}`;
      const story = `US${t}.${s}`;
      ids.push({ id: sub, kind: 'functional', of: `FR${t}` });
      const unitIndex = storyIndex % shape.units;
      storyIndex += 1;
      // About 2% of the stories break: their unit's code generation lacks the AC lines.
      const breaks = rand() < 0.02;
      us.push(cov(sub, story));
      dd.push(cov(story, `ComponentFor${t}, SharedReader`));
      ug.push(cov(story, `U${unitIndex + 1}`));
      const unit = units[unitIndex]!;
      for (let a = 1; a <= shape.acsPerStory; a += 1) {
        const ac = `AC${t}.${s}.${a}`;
        const br = `BR${t}.${s}.${a}`;
        fd.get(unit)!.push(cov(ac, br));
        const file = codePath(rand, story, a);
        if (!breaks) cg.get(unit)!.push(cov(ac, `${file}, tests/${file.slice(4, -3)}.test.ts`));
        cg.get(unit)!.push(cov(br, file));
      }
    }
  }
  const files: Record<string, string> = {};
  const nfrReq = new Map<string, ReturnType<typeof cov>[]>(units.map((u) => [u, []]));
  const nfrDesign = new Map<string, ReturnType<typeof cov>[]>(units.map((u) => [u, []]));
  const rows: string[] = [];
  for (let n = 1; n <= shape.nfrs; n += 1) {
    ids.push({ id: `NFR${n}`, kind: 'non-functional' });
    for (const [u, unit] of units.entries()) {
      const details = Array.from(
        { length: shape.detailsPerNfr },
        (_, d) => `NFR${n}.${u * shape.detailsPerNfr + d + 1}`,
      );
      nfrReq.get(unit)!.push(cov(`NFR${n}`, details.join(', ')));
      for (const detail of details) {
        nfrDesign.get(unit)!.push(cov(detail, `measured by a timing harness for ${detail}`));
        cg.get(unit)!.push(
          cov(detail, `tests/performance/area-${n}/${detail}-budget-check.test.ts`),
        );
        const verdict = rand() < 0.9 ? 'Met' : rand() < 0.5 ? 'Not Met' : 'Unverified';
        rows.push(
          `| ${detail} | nfr-requirements | ${detail} within budget | as measured | timing test | build-and-test | ${verdict} |`,
        );
      }
    }
  }
  for (let r = 1; r <= shape.extraRows; r += 1)
    rows.push(`| T-TARGET-${r} | team.md | target ${r} | met | ci log | build-and-test | Met |`);
  files['inception/requirements-analysis/traceability.json'] = json({
    stage: 'requirements-analysis',
    ids,
  });
  files['inception/user-stories/traceability.json'] = json({ stage: 'user-stories', coverage: us });
  files['inception/domain-design/traceability.json'] = json({
    stage: 'domain-design',
    coverage: dd,
  });
  files['inception/units-generation/traceability.json'] = json({
    stage: 'units-generation',
    coverage: ug,
  });
  for (const unit of units) {
    const base = `construction/${unit}`;
    files[`${base}/functional-design/traceability.json`] = json({
      stage: 'functional-design',
      unit,
      coverage: fd.get(unit),
    });
    files[`${base}/nfr-requirements/traceability.json`] = json({
      stage: 'nfr-requirements',
      unit,
      coverage: nfrReq.get(unit),
    });
    files[`${base}/nfr-design/traceability.json`] = json({
      stage: 'nfr-design',
      unit,
      coverage: nfrDesign.get(unit),
    });
    files[`${base}/infrastructure-design/traceability.json`] = json({
      stage: 'infrastructure-design',
      unit,
      coverage: nfrDesign.get(unit),
    });
    files[`${base}/code-generation/traceability.json`] = json({
      stage: 'code-generation',
      unit,
      coverage: cg.get(unit),
    });
  }
  files['construction/build-and-test/build-and-test-summary.md'] = [
    '# 빌드와 시험 요약 (지어낸 시험 데이터)',
    '',
    '## Target Verification Matrix',
    '',
    '| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |',
    '|---|---|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
  return files;
}

export interface TraceWorld {
  readonly root: string;
  readonly snapshot: Snapshot;
  readonly bigKeys: readonly string[];
  readonly smallKeys: readonly string[];
  readonly files: number;
  /** In memory: the read-only file system serving the world (pass it as fsFor). */
  readonly fs: SafeFs | null;
  /** Moves the mtime of one trace file of each of the first `n` small intents. */
  touch(n: number): void;
  cleanup(): void;
}

/**
 * An in-memory read-only SafeFs over a map of absolute POSIX paths (the memory test: the same
 * records without disk work, so it does not slow the other test files down). Folders are
 * indexed once, so every call is a map lookup.
 */
function memoryWorldFs(files: ReadonlyMap<string, Buffer>, mtimes: Map<string, number>): SafeFs {
  const dirs = new Map<string, Map<string, boolean>>();
  for (const path of files.keys()) {
    const parts = path.split('/');
    for (let i = 1; i < parts.length; i += 1) {
      const dir = parts.slice(0, i).join('/') || '/';
      const entries = dirs.get(dir) ?? new Map<string, boolean>();
      entries.set(parts[i]!, i < parts.length - 1);
      dirs.set(dir, entries);
    }
  }
  const missing = (path: string) => Object.assign(new Error(`ENOENT: ${path}`), { code: 'ENOENT' });
  // Like a real file system, every call completes on a later turn of the event loop (not in
  // the same microtask run), so the reading keeps its real pace.
  const later = <T>(work: () => T): Promise<T> =>
    new Promise((resolve, reject) =>
      setImmediate(() => {
        try {
          resolve(work());
        } catch (err) {
          reject(err as Error);
        }
      }),
    );
  const info = (path: string): FileInfo => {
    const file = files.get(path);
    if (file)
      return {
        isDirectory: false,
        isFile: true,
        isSymbolicLink: false,
        size: file.length,
        mtimeMs: mtimes.get(path) ?? 1,
      };
    if (dirs.has(path))
      return { isDirectory: true, isFile: false, isSymbolicLink: false, size: 0, mtimeMs: 1 };
    throw missing(path);
  };
  return {
    readFile: (path) =>
      later(() => {
        const file = files.get(path);
        if (!file) throw missing(path);
        return file.toString('utf8');
      }),
    readdir: (path) =>
      later(() => {
        const entries = dirs.get(path);
        if (!entries) throw missing(path);
        return [...entries].map(([name, isDirectory]) => ({
          name,
          isDirectory,
          isFile: !isDirectory,
        }));
      }),
    stat: (path) => later(() => info(path)),
    lstat: (path) => later(() => info(path)),
    realpath: (path) =>
      later(() => {
        info(path);
        return path;
      }),
    open: (path) =>
      later((): ReadHandle => {
        const bytes = files.get(path);
        if (!bytes) throw missing(path);
        return {
          stat: () => later(() => info(path)),
          read: (position, length) =>
            later(() => Buffer.from(bytes.subarray(position, position + length))),
          close: () => later(() => undefined),
        };
      }),
  };
}

export async function traceWorld(
  options: { intents?: number; big?: number; inMemory?: boolean } = {},
): Promise<TraceWorld> {
  const total = options.intents ?? 2_000;
  const big = options.big ?? 20;
  const rand = seeded(20261106);
  const root = options.inMemory
    ? '/atlas-u9-world'
    : mkdtempSync(join(tmpdir(), 'atlas-u9-world-'));
  const intentsDir = join(root, 'aidlc', 'spaces', SPACE, 'intents');
  const memory = new Map<string, Buffer>();
  const mtimes = new Map<string, number>();
  const write = (path: string, content: string): void => {
    if (options.inMemory) memory.set(path, Buffer.from(content));
    else writeFileSync(path, content);
  };
  const folder = (path: string): void => {
    if (!options.inMemory) mkdirSync(path, { recursive: true });
  };
  folder(intentsDir);
  const list: object[] = [];
  const dirs: string[] = [];
  let files = 0;
  const bigFiles = intentFiles(BIG, rand);
  const smallFiles = intentFiles(SMALL, rand);
  for (let i = 0; i < total; i += 1) {
    const dirName = `26${String(1000 + i).padStart(4, '0')}-world-${i}`;
    dirs.push(dirName);
    list.push({
      uuid: `01990000-0000-7000-8000-${String(i).padStart(12, '0')}`,
      slug: `world-${i}`,
      dirName,
      scope: 'feature',
      status: i % 3 === 0 ? 'complete' : 'in-flight',
    });
    const dir = join(intentsDir, dirName);
    folder(dir);
    write(join(dir, 'aidlc-state.md'), stateMd(STAGES));
    // Same shapes, fixed seed: the large intents share one file set, the small ones another
    // (the reader and the chain do the same work for each copy).
    const set = i < big ? bigFiles : smallFiles;
    for (const [rel, content] of Object.entries(set)) {
      const path = join(dir, rel);
      folder(join(path, '..'));
      write(path, content);
      files += 1;
    }
  }
  write(join(intentsDir, 'intents.json'), JSON.stringify(list));
  const fs = options.inMemory ? memoryWorldFs(memory, mtimes) : null;
  const snapshot = fs
    ? (
        await loadSnapshot([{ sourceId: SOURCE_ID, kind: 'demo-fixture', location: root }], {
          dataMode: 'demo',
          snapshotId: 'world-1',
          fsFor: () => fs,
        })
      ).snapshot
    : // Setup read, not a measured step: on a loaded machine reading 2,000 intents from disk can
      // pass the 10 s source timeout and leave the snapshot empty.
      await readWorkspace(root, 'world-1', 120_000);
  if (snapshot.intents.length !== dirs.length)
    throw new Error(`trace world read ${snapshot.intents.length} of ${dirs.length} intents`);
  const keyOf = (dirName: string): string =>
    snapshot.intents.find((x) => x.intentKey.endsWith(`/${dirName}`))!.intentKey;
  return {
    root,
    snapshot,
    bigKeys: dirs.slice(0, big).map(keyOf),
    smallKeys: dirs.slice(big).map(keyOf),
    files,
    fs,
    touch(n) {
      const later = new Date(Date.now() + 60_000);
      for (const dirName of dirs.slice(big, big + n)) {
        const path = join(intentsDir, dirName, 'inception/user-stories/traceability.json');
        if (options.inMemory) mtimes.set(path, later.getTime());
        else utimesSync(path, later, later);
      }
    },
    cleanup: () => {
      if (options.inMemory) memory.clear();
      else rmSync(root, { recursive: true, force: true });
    },
  };
}
