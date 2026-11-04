// Synthetic records and Git repositories built inside tests (BR14.2: never committed).
// Git repositories are made with isomorphic-git, so no git program is needed.
import * as nodeFs from 'node:fs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import git from 'isomorphic-git';
import {
  addSpace,
  auditEntry,
  AUDIT_HEADER,
  makeWorkspace,
  writeFiles,
  type EntrySpec,
} from './workspace-builder.ts';

const AUTHORS = [
  { name: 'Mina Demo', email: 'mina@example.com' },
  { name: 'Joon Sample', email: 'joon@example.com' },
  { name: 'Hana Test', email: 'hana@example.org' },
];

/** Entries number `from`..`from+count-1` of a synthetic audit file (always well formed). */
export function synthEntries(from: number, count: number, cloneId: string): string {
  const out: string[] = [];
  for (let i = from; i < from + count; i += 1) {
    const minute = String(i % 60).padStart(2, '0');
    const hour = String(Math.floor(i / 60) % 24).padStart(2, '0');
    const spec: EntrySpec =
      i % 10 === 0
        ? { event: 'STAGE_STARTED', stage: `stage-${Math.floor(i / 10) % 7}` }
        : i % 10 === 5
          ? {
              event: 'QUESTION_REPLIED',
              stage: null,
              fields: { Question: `Synthetic question ${i} from ${cloneId}?`, Reply: 'A' },
            }
          : i % 10 === 7
            ? { event: 'HUMAN_TURN', stage: null }
            : {
                event: 'DECISION_RECORDED',
                stage: `stage-${Math.floor(i / 10) % 7}`,
                fields: { Decision: `Decision ${i}`, Options: 'A,B,C' },
              };
    out.push(auditEntry({ ...spec, timestamp: `2026-10-01T${hour}:${minute}:00Z` }));
  }
  return out.join('');
}

export interface SynthOptions {
  readonly sources?: number;
  readonly intentsPerSource?: number;
  readonly filesPerIntent?: number;
  readonly entriesPerFile?: number;
}

export interface SynthWorkspace {
  readonly root: string;
  readonly auditFiles: readonly string[];
}

/** NFR1.10 scale by default: 10 sources x 10 intents x 2 files x 100 entries = 20,000 entries. */
export function synthWorkspaces(parent: string, options: SynthOptions = {}): SynthWorkspace[] {
  const { sources = 10, intentsPerSource = 10, filesPerIntent = 2, entriesPerFile = 100 } = options;
  const out: SynthWorkspace[] = [];
  for (let s = 0; s < sources; s += 1) {
    const root = makeWorkspace(parent, `synth-${s}`, { harness: ['.claude'] });
    const intents = Array.from({ length: intentsPerSource }, (_, i) => ({
      slug: `synth-${s}-${i}`,
      dirName: `2610${String(s).padStart(2, '0')}-synth-${i}`,
    }));
    addSpace(root, 'default', intents);
    const files: Record<string, string> = {};
    for (const intent of intents) {
      for (let f = 0; f < filesPerIntent; f += 1) {
        const cloneId = `clone${f}-${intent.slug}`;
        const rel = `aidlc/spaces/default/intents/${intent.dirName}/audit/${cloneId}.md`;
        files[rel] = AUDIT_HEADER + synthEntries(1, entriesPerFile, cloneId);
      }
    }
    writeFiles(root, files);
    out.push({ root, auditFiles: Object.keys(files) });
  }
  return out;
}

export interface SynthRepo {
  readonly dir: string;
  readonly auditFiles: readonly string[];
  /** Author of each audit file's first commit. */
  readonly firstAuthors: ReadonlyMap<string, { name: string; email: string }>;
  readonly stampVersions: readonly string[];
}

const STAMP = '.claude/tools/data/aidlc-stamp.json';
const stampText = (version: string): string =>
  JSON.stringify(
    { schemaVersion: 1, frameworkVersion: version, distribution: 'claude', harnessDir: '.claude' },
    null,
    2,
  );

async function commitAll(dir: string, paths: readonly string[], i: number): Promise<void> {
  for (const filepath of paths) await git.add({ fs: nodeFs, dir, filepath });
  const author = AUTHORS[i % AUTHORS.length] ?? AUTHORS[0];
  await git.commit({
    fs: nodeFs,
    dir,
    message: `synthetic commit ${i}`,
    author: { ...author!, timestamp: 1_790_000_000 + i * 60, timezoneOffset: 0 },
  });
}

/**
 * A Git repository workspace: `commits` commits over `files` audit files (the first `files`
 * commits each add one file, so first authors rotate) and `stampChanges` stamp updates.
 */
export async function synthGitRepo(
  parent: string,
  name: string,
  options: { commits?: number; files?: number; stampChanges?: number; intents?: number } = {},
): Promise<SynthRepo> {
  const { commits = 200, files = 20, stampChanges = 5, intents = 10 } = options;
  const dir = makeWorkspace(parent, name, { harness: ['.claude'] });
  await git.init({ fs: nodeFs, dir, defaultBranch: 'main' });
  const intentList = Array.from({ length: intents }, (_, i) => ({
    slug: `repo-${i}`,
    dirName: `2610${String(i).padStart(2, '0')}-repo-${i}`,
  }));
  addSpace(dir, 'default', intentList);
  const auditFiles = Array.from({ length: files }, (_, f) => {
    const intent = intentList[f % intents]!;
    return `aidlc/spaces/default/intents/${intent.dirName}/audit/clone${Math.floor(f / intents)}-${intent.slug}.md`;
  });
  mkdirSync(join(dir, '.claude', 'tools', 'data'), { recursive: true });
  const stampVersions = Array.from({ length: stampChanges }, (_, k) => `2.${k + 1}.0`);
  writeFileSync(join(dir, STAMP), stampText(stampVersions[0]!));
  const base = ['aidlc/spaces/default/intents/intents.json', STAMP];
  for (const intent of intentList) {
    base.push(`aidlc/spaces/default/intents/${intent.dirName}/aidlc-state.md`);
  }
  await commitAll(dir, base, 0);
  const firstAuthors = new Map<string, { name: string; email: string }>();
  const counts = new Map<string, number>();
  const stampEvery = Math.max(1, Math.floor(commits / stampChanges));
  let stampIndex = 1;
  for (let i = 1; i < commits; i += 1) {
    const changed: string[] = [];
    const file = auditFiles[(i - 1) % files]!;
    const count = counts.get(file) ?? 0;
    const text =
      count === 0
        ? AUDIT_HEADER + synthEntries(1, 3, file)
        : nodeFs.readFileSync(join(dir, file), 'utf8') + synthEntries(count * 3 + 1, 3, file);
    writeFiles(dir, { [file]: text });
    counts.set(file, count + 1);
    changed.push(file);
    if (count === 0) firstAuthors.set(file, AUTHORS[i % AUTHORS.length]!);
    if (i % stampEvery === 0 && stampIndex < stampChanges) {
      writeFileSync(join(dir, STAMP), stampText(stampVersions[stampIndex]!));
      stampIndex += 1;
      changed.push(STAMP);
    }
    await commitAll(dir, changed, i);
  }
  return { dir, auditFiles, firstAuthors, stampVersions };
}

/** A tiny committed repository used as the content of a fake Git hosting server. */
export async function smallRepo(
  parent: string,
  name: string,
  options: { bigFileBytes?: number } = {},
): Promise<SynthRepo> {
  const repo = await synthGitRepo(parent, name, {
    commits: 4,
    files: 2,
    stampChanges: 1,
    intents: 1,
  });
  if (options.bigFileBytes) {
    const { randomBytes } = await import('node:crypto');
    writeFileSync(join(repo.dir, 'big.bin'), randomBytes(options.bigFileBytes));
    await commitAll(repo.dir, ['big.bin'], 99);
  }
  return repo;
}

/** Adds one commit that appends entries to an audit file (moves HEAD). */
export async function appendCommit(repo: SynthRepo, file: string, from: number): Promise<void> {
  const text = nodeFs.readFileSync(join(repo.dir, file), 'utf8') + synthEntries(from, 3, file);
  writeFiles(repo.dir, { [file]: text });
  await commitAll(repo.dir, [file], 500 + from);
}
