// U31 audit cursor checks and piece reads (BR313.1-BR313.3, AC7.3.1-AC7.3.3, NFR1.314) over one
// virtual audit file: a grown file is checked by the 16 KiB before readOffset only and read on;
// a rewritten tail, a shrunk file or another inode is read from the start; the same size and time
// with another inode is opened again; a cache cursor is opened once; a 9 MiB file is read in
// reads of at most 1 MiB, each one progress, and gives the same entries as one whole parse.
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  AUDIT_SUB_READ_BYTES,
  parseAuditChunk,
  readSources,
  TAIL_DIGEST_BYTES,
  type AuditCursor,
  type ReadOptions,
  type ReadOutcome,
} from '../../../src/server/record-reader/index.ts';
import {
  auditFile,
  auditRel,
  buildWorkspace,
  makeTmpDir,
  removeDir,
} from '../../u2-ingestion/fixtures/workspace-builder.ts';
import {
  auditText,
  bufferFile,
  manualClock,
  recordFs,
  type VirtualFile,
} from './helpers/reader-fs.ts';

let tmp: string;
let root: string;
let path: string;
const SOURCE_ID = 'local-0000000000b1';
const REL = auditRel('261001-a', 'clone-a');
const CURSOR_ID = `${SOURCE_ID}:${REL}`;

beforeEach(() => {
  tmp = realpathSync(makeTmpDir());
  root = buildWorkspace(tmp, 'ws', [
    {
      slug: 'a',
      dirName: '261001-a',
      audit: { 'clone-a': auditFile([{ event: 'STAGE_STARTED' }]) },
    },
  ]);
  path = join(root, REL);
});
afterEach(() => removeDir(tmp));

async function read(
  file: VirtualFile,
  state?: ReadOutcome['state'],
  extra: Partial<ReadOptions> = {},
) {
  const fs = recordFs(new Map([[path, file]]));
  const outcome = await readSources(
    [{ sourceId: SOURCE_ID, kind: 'demo-fixture', location: root }],
    {
      fsFor: () => fs.fs,
      claudeHome: join(tmp, 'none'),
      ...(state ? { state } : {}),
      ...extra,
    },
  );
  return { outcome, reads: fs.reads.filter((r) => r.path === path), opened: fs.opened };
}

const cursorOf = (outcome: ReadOutcome) => outcome.state?.cursors.get(CURSOR_ID) as AuditCursor;
const entriesOf = (outcome: ReadOutcome) => {
  const r = outcome.results[0];
  if (r?.status !== 'ok' || r.resultKind === 'plugin-folder') throw new Error('expected ok');
  return r.workspace.spaces[0]!.intents[0]!.auditEntries ?? [];
};

describe('U31 audit cursor checks (BR313.2, BR313.3)', () => {
  it('checks only the 16 KiB before readOffset of a grown file and reads on from there', async () => {
    const text = auditText(64 * 1024);
    const first = await read(bufferFile(text));
    const cursor = cursorOf(first.outcome);
    expect(cursor).toMatchObject({ ino: '42', tailLength: TAIL_DIGEST_BYTES });
    const grown = await read(
      bufferFile(text + auditText(4 * 1024).slice(20), { mtimeMs: 2_000 }),
      first.outcome.state,
    );
    expect(grown.reads[0]).toEqual({
      path,
      position: cursor.readOffset - TAIL_DIGEST_BYTES,
      length: TAIL_DIGEST_BYTES,
    });
    expect(grown.reads.every((r) => r.position >= cursor.readOffset - TAIL_DIGEST_BYTES)).toBe(
      true,
    );
    expect(grown.outcome.fileStats).toMatchObject({ appended: 1 });
    expect(entriesOf(grown.outcome).length).toBeGreaterThan(entriesOf(first.outcome).length);
  });

  it('reads from the start when the tail bytes were rewritten (same size)', async () => {
    const text = auditText(64 * 1024);
    const first = await read(bufferFile(text));
    const offset = cursorOf(first.outcome).readOffset;
    const rewritten = text.slice(0, offset - 40) + 'X'.repeat(10) + text.slice(offset - 30);
    const second = await read(bufferFile(rewritten, { mtimeMs: 2_000 }), first.outcome.state);
    expect(second.reads.some((r) => r.position === 0)).toBe(true);
    expect(second.outcome.fileStats).toMatchObject({ appended: 0 });
  });

  it('reads from the start without a tail check when the file shrank', async () => {
    const text = auditText(64 * 1024);
    const first = await read(bufferFile(text));
    const second = await read(
      bufferFile(text.slice(0, 20_000), { mtimeMs: 2_000 }),
      first.outcome.state,
    );
    expect(second.reads[0]?.position).toBe(0);
    expect(second.outcome.fileStats).toMatchObject({ appended: 0 });
  });

  it('reads from the start when the path now holds another inode', async () => {
    const text = auditText(64 * 1024);
    const first = await read(bufferFile(text));
    const grownOther = await read(
      bufferFile(text + auditText(1024).slice(20), { mtimeMs: 2_000, ino: '99' }),
      first.outcome.state,
    );
    expect(grownOther.reads[0]?.position).toBe(0);
    const sameSizeTime = await read(bufferFile(text, { ino: '100' }), first.outcome.state);
    expect(sameSizeTime.opened).toContain(path);
    expect(sameSizeTime.outcome.fileStats).toMatchObject({ full: 1, appended: 0 });
  });

  it('opens a cursor from the read cache once even when nothing changed (BR313.2)', async () => {
    const text = auditText(32 * 1024);
    const first = await read(bufferFile(text));
    const unchanged = await read(bufferFile(text), first.outcome.state);
    expect(unchanged.opened).not.toContain(path);
    const verified = await read(bufferFile(text), first.outcome.state, {
      verify: new Set([SOURCE_ID]),
    });
    expect(verified.opened).toContain(path);
    expect(verified.outcome.fileStats).toMatchObject({ appended: 1, full: 0 });
    expect(entriesOf(verified.outcome)).toEqual(entriesOf(first.outcome));
  });
});

describe('U31 audit pieces (BR313.1, NFR1.314)', () => {
  it('reads a 9 MiB file in reads of at most 1 MiB, each one progress, to the same entries', async () => {
    const text = auditText(9 * 1024 * 1024);
    const time = manualClock();
    const fs = recordFs(new Map([[path, bufferFile(text)]]), {
      // Every 1 MiB read takes 6 s: 54 s in all, never 10 s without progress.
      afterRead: (r) => {
        if (r.path === path) time.advance(6_000);
      },
    });
    const outcome = await readSources(
      [{ sourceId: SOURCE_ID, kind: 'demo-fixture', location: root }],
      { fsFor: () => fs.fs, claudeHome: join(tmp, 'none'), clock: time.clock },
    );
    expect(outcome.results[0]?.status).toBe('ok');
    const reads = fs.reads.filter((r) => r.path === path);
    expect(Math.max(...reads.map((r) => r.length))).toBe(AUDIT_SUB_READ_BYTES);
    expect(reads.filter((r) => r.length === AUDIT_SUB_READ_BYTES).length).toBeGreaterThanOrEqual(9);
    const whole = await parseAuditChunk(Buffer.from(text), {
      recordPrefix: CURSOR_ID,
      cloneId: 'clone-a',
      entryCount: 0,
      firstLine: 1,
      lastStage: null,
      atFileStart: true,
    });
    expect(entriesOf(outcome)).toEqual(whole.entries);
    expect(cursorOf(outcome).readOffset).toBe(whole.consumed);
  });
});
