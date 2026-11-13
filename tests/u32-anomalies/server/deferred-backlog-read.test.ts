// U32 deferred-backlog read (security-design.md S1-S3, SC-1; BR325.1, NFR2.321, NFR6.322): real
// files in a temporary workspace read through the real record reader. 65,536 bytes are read and
// 65,537 are too-large; a file that grows after stat is too-large; a link leading outside the
// root is unsafe-path and its target is never opened; a missing file is no issue; bytes that are
// not UTF-8 are unreadable-file. Each problem drops that one file only. Every text is made up.
import { symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  readSources,
  type SafeFs,
  type SourceInput,
} from '../../../src/server/record-reader/index.ts';
import { nodeSafeFs } from '../../../src/server/record-reader/safe-fs.ts';
import {
  addSpace,
  makeTmpDir,
  makeWorkspace,
  removeDir,
  writeFiles,
} from '../../u1-walking-skeleton/server/helpers/workspace.ts';

const REL = 'aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md';
const OTHER_REL = 'aidlc/spaces/second/knowledge/aidlc-shared/deferred-backlog.md';
const ROW = '| **결정 필요** — 보관 기간 | 메모 |\n';
const HEAD = '| 항목 | 메모 |\n|---|---|\n';

let tmp: string;
beforeEach(() => {
  tmp = makeTmpDir();
});
afterEach(() => removeDir(tmp));

/** A workspace with two spaces; `files` adds or replaces files by relative path. */
function workspaceWith(files: Record<string, string> = {}): string {
  const root = makeWorkspace(tmp, 'ws');
  addSpace(root, 'default', [{ slug: 'one', dirName: '261001-one' }]);
  addSpace(root, 'second', [{ slug: 'two', dirName: '261002-two' }]);
  writeFiles(root, { [OTHER_REL]: `${HEAD}| 결정 필요 — 다른 팀 | x |\n`, ...files });
  return root;
}

/** A text of exactly `bytes` bytes holding one decision row (padded with a trailing note). */
function textOf(bytes: number): string {
  const base = `${HEAD}${ROW}\n`;
  return base + 'x'.repeat(bytes - Buffer.byteLength(base));
}

async function read(root: string, fs?: SafeFs) {
  const source: SourceInput = { sourceId: 'local-00000000a032', kind: 'local', location: root };
  const outcome = await readSources([source], {
    claudeHome: join(tmp, 'claude-home'),
    ...(fs ? { fsFor: () => fs } : {}),
  });
  const result = outcome.results[0];
  if (result?.status !== 'ok' || result.resultKind === 'plugin-folder')
    throw new Error('expected an ok workspace');
  const space = (name: string) => result.workspace.spaces.find((s) => s.name === name);
  const issues = result.issues
    .filter((i) => i.filePath.endsWith('deferred-backlog.md'))
    .map((i) => [i.filePath, i.reason]);
  return { space, issues };
}

describe('U32 deferred-backlog read (S1-S3, SC-1)', () => {
  it('reads a file of exactly 65,536 bytes and refuses 65,537 as too-large (S1)', async () => {
    const at = await read(workspaceWith({ [REL]: textOf(65_536) }));
    expect(at.space('default')?.decisionRows).toEqual([
      {
        rowKey: `local-00000000a032:${REL}#보관 기간`,
        title: '보관 기간',
        location: `${REL}#3`,
      },
    ]);
    expect(at.issues).toEqual([]);
    const over = await read(workspaceWith({ [REL]: textOf(65_537) }));
    expect(over.space('default')?.decisionRows).toBeUndefined();
    expect(over.issues).toEqual([[REL, 'too-large']]);
    // The other space's file and the intents are read as before.
    expect(over.space('second')?.decisionRows?.map((r) => r.title)).toEqual(['다른 팀']);
    expect(over.space('default')?.intents).toHaveLength(1);
  });

  it('refuses a file that grew after stat: the read gives more than the limit (S2)', async () => {
    const root = workspaceWith({ [REL]: textOf(1_000) });
    const fs: SafeFs = {
      ...nodeSafeFs,
      open: async (path: string) => {
        const real = await nodeSafeFs.open!(path);
        if (!path.endsWith(join('aidlc-shared', 'deferred-backlog.md')) || path.includes('second'))
          return real;
        return {
          stat: async () => ({ ...(await real.stat()), size: 100 }),
          read: async () => new Uint8Array(65_537).fill(0x20),
          close: () => real.close(),
        };
      },
    };
    const result = await read(root, fs);
    expect(result.space('default')?.decisionRows).toBeUndefined();
    expect(result.issues).toEqual([[REL, 'too-large']]);
  });

  it('gives unsafe-path for a link leading outside the root and never opens its target (S3)', async () => {
    const outside = join(tmp, 'outside.md');
    writeFileSync(outside, `${HEAD}| 결정 필요 — 밖 | x |\n`);
    const root = workspaceWith();
    writeFiles(root, { 'aidlc/spaces/default/knowledge/aidlc-shared/.keep': '' });
    symlinkSync(outside, join(root, REL));
    const opened: string[] = [];
    const fs: SafeFs = {
      ...nodeSafeFs,
      open: async (path: string) => {
        opened.push(path);
        return nodeSafeFs.open!(path);
      },
    };
    const result = await read(root, fs);
    expect(result.issues).toEqual([[REL, 'unsafe-path']]);
    expect(result.space('default')?.decisionRows).toBeUndefined();
    expect(opened.some((p) => p.endsWith('outside.md'))).toBe(false);
  });

  it('treats a missing file as no rows and no issue', async () => {
    const result = await read(workspaceWith());
    expect(result.space('default')?.decisionRows).toBeUndefined();
    expect(result.issues).toEqual([]);
    expect(result.space('second')?.decisionRows).toHaveLength(1);
  });

  it('gives unreadable-file for bytes that are not UTF-8', async () => {
    const root = workspaceWith();
    writeFiles(root, { 'aidlc/spaces/default/knowledge/aidlc-shared/.keep': '' });
    writeFileSync(
      join(root, REL),
      Buffer.concat([Buffer.from(HEAD), Buffer.from([0xff, 0xfe, 0xc3]), Buffer.from(ROW)]),
    );
    const result = await read(root);
    expect(result.issues).toEqual([[REL, 'unreadable-file']]);
    expect(result.space('default')?.decisionRows).toBeUndefined();
    // A byte order mark alone is not a problem.
    const bom = workspaceWith({ [REL]: String.fromCharCode(0xfeff) + HEAD + ROW });
    expect((await read(bom)).space('default')?.decisionRows).toHaveLength(1);
  });
});
