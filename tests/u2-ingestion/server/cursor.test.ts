// File cursors (BR10.1-BR10.4, BR15.6, NFR1.11, NFR1.12, NFR6.12).
import { appendFileSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  readSources,
  type ReadOutcome,
  type SafeFs,
  type SourceInput,
} from '../../../src/server/record-reader/index.ts';
import { syncFs } from '../../u1-walking-skeleton/server/helpers/workspace.ts';
import {
  auditEntry,
  auditFile,
  auditRel,
  buildWorkspace,
  makeTmpDir,
  removeDir,
} from '../fixtures/workspace-builder.ts';

/** Real fs that counts file openings (open + readFile) per path and can act after fstat. */
function countingFs(afterStat?: (path: string) => void) {
  const base = syncFs();
  const opened: string[] = [];
  const fs: SafeFs = {
    ...base,
    readFile: async (p) => {
      opened.push(p);
      return base.readFile(p);
    },
    open: async (p) => {
      opened.push(p);
      return {
        stat: async () => {
          const info = await base.stat(p);
          afterStat?.(p);
          return info;
        },
        read: async (position, length) =>
          Buffer.from(readFileSync(p)).subarray(position, position + length),
        close: async () => undefined,
      };
    },
  };
  return { fs, opened };
}

let tmp: string;
let root: string;
const FILE_A = auditRel('261001-a', 'clone-a');
const FILE_B = auditRel('261002-b', 'clone-b');
const source = (): SourceInput => ({
  sourceId: 'local-00000000000c',
  kind: 'local',
  location: root,
});

beforeEach(() => {
  tmp = makeTmpDir();
  root = buildWorkspace(realpathSync(tmp), 'ws', [
    {
      slug: 'a',
      dirName: '261001-a',
      audit: { 'clone-a': auditFile([{ event: 'STAGE_STARTED' }, { event: 'STAGE_COMPLETED' }]) },
    },
    {
      slug: 'b',
      dirName: '261002-b',
      audit: { 'clone-b': auditFile([{ event: 'STAGE_STARTED' }]) },
    },
  ]);
});
afterEach(() => removeDir(tmp));

const entriesOf = (outcome: ReadOutcome, slug: string) => {
  const r = outcome.results[0];
  if (r?.status !== 'ok' || r.resultKind === 'plugin-folder') throw new Error('expected ok');
  return r.workspace.spaces[0]?.intents.find((i) => i.slug === slug)?.auditEntries ?? [];
};

async function read(state?: ReadOutcome['state'], fs?: SafeFs) {
  return readSources([source()], {
    ...(state ? { state } : {}),
    ...(fs ? { fsFor: () => fs } : {}),
    claudeHome: join(tmp, 'no-claude'),
  });
}

describe('file cursors', () => {
  it('opens no file when nothing changed (BR10.2, BR15.6, NFR1.11)', async () => {
    const first = await read();
    expect(first.fileStats?.full).toBeGreaterThan(0);
    const counter = countingFs();
    const second = await read(first.state, counter.fs);
    expect(counter.opened).toEqual([]);
    expect(second.fileStats).toMatchObject({ appended: 0, full: 0 });
    expect(entriesOf(second, 'a')).toEqual(entriesOf(first, 'a'));
  });

  it('reads on from the last position, opening only the grown file once (BR10.3, NFR1.12)', async () => {
    const first = await read();
    appendFileSync(join(root, FILE_A), auditEntry({ event: 'GATE_APPROVED' }));
    const counter = countingFs();
    const second = await read(first.state, counter.fs);
    expect(counter.opened).toEqual([join(root, FILE_A)]);
    expect(second.fileStats).toMatchObject({ appended: 1, full: 0 });
    const ids = entriesOf(second, 'a').map((e) => e.recordId.split('#')[1]);
    expect(ids).toEqual(['1', '2', '3']);
    expect(entriesOf(second, 'a').slice(0, 2)).toEqual(entriesOf(first, 'a'));
  });

  it('reads from the start when the beginning changed (BR10.4)', async () => {
    const first = await read();
    writeFileSync(
      join(root, FILE_A),
      auditFile([
        { event: 'STAGE_STARTED', stage: 'rewritten-stage-name' },
        { event: 'STAGE_COMPLETED' },
        { event: 'STAGE_COMPLETED' },
      ]),
    );
    const second = await read(first.state);
    expect(second.fileStats?.appended).toBe(0);
    expect(entriesOf(second, 'a').map((e) => e.stage)).toEqual([
      'rewritten-stage-name',
      'requirements-analysis',
      'requirements-analysis',
    ]);
  });

  it('reads from the start when the file shrank (BR10.4)', async () => {
    const first = await read();
    writeFileSync(join(root, FILE_A), auditFile([{ event: 'STAGE_STARTED' }]));
    const second = await read(first.state);
    expect(second.fileStats?.appended).toBe(0);
    expect(entriesOf(second, 'a')).toHaveLength(1);
  });

  it('reads only up to the size taken at open; growth comes in the next read (BR10.1, NFR6.12)', async () => {
    const target = join(root, FILE_B);
    let grown = false;
    const counter = countingFs((p) => {
      if (p === target && !grown) {
        grown = true;
        appendFileSync(target, auditEntry({ event: 'STAGE_COMPLETED' }));
      }
    });
    const first = await read(undefined, counter.fs);
    expect(entriesOf(first, 'b')).toHaveLength(1);
    const second = await read(first.state);
    expect(entriesOf(second, 'b').map((e) => e.event)).toEqual([
      'STAGE_STARTED',
      'STAGE_COMPLETED',
    ]);
    expect(second.fileStats?.appended).toBe(1);
  });

  it('drops the records and cursor of a file that disappeared (BR10.4)', async () => {
    const first = await read();
    rmSync(join(root, FILE_B));
    const second = await read(first.state);
    expect(entriesOf(second, 'b')).toEqual([]);
    expect([...(second.state?.cursors.keys() ?? [])].some((k) => k.endsWith(FILE_B))).toBe(false);
  });
});
