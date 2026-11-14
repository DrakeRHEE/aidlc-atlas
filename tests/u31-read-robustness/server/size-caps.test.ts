// U31 size limits (BR314.1, BR314.2, AC7.3.4, security-design.md S10) with virtual files - no
// file of this size ever exists: 64 MiB + 1 is left out (too-large + LargeFile) while the other
// files are read, exactly 64 MiB is read, a file that grows past the limit after its stat is
// refused, an allowance doubles the limit (and 256 MiB stays the absolute limit of a whole
// parse), and a file read before that grows past the limit drops its data and cursor.
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  MAX_RECORD_FILE_BYTES,
  MAX_WHOLE_PARSE_BYTES,
  fileLimit,
  startSourceReads,
  type ReadOptions,
  type SourceRunOutcome,
} from '../../../src/server/record-reader/index.ts';
import {
  auditFile,
  auditRel,
  buildWorkspace,
  makeTmpDir,
  removeDir,
} from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { bufferFile, recordFs, repeatedFile, type VirtualFile } from './helpers/reader-fs.ts';

const MIB = 1024 * 1024;
let tmp: string;
let root: string;
const SOURCE_ID = 'local-0000000000c1';
const BIG = auditRel('261001-a', 'clone-a');
const INTENTS = 'aidlc/spaces/default/intents/intents.json';

beforeEach(() => {
  tmp = realpathSync(makeTmpDir());
  root = buildWorkspace(
    tmp,
    'ws',
    ['261001-a', '261002-b'].map((dirName) => ({
      slug: dirName.slice(7),
      dirName,
      audit: { [`clone-${dirName.slice(7)}`]: auditFile([{ event: 'STAGE_STARTED' }]) },
    })),
  );
});
afterEach(() => removeDir(tmp));

async function read(
  files: Record<string, VirtualFile>,
  extra: Partial<ReadOptions> = {},
): Promise<SourceRunOutcome> {
  const virtual = new Map(Object.entries(files).map(([rel, f]) => [join(root, rel), f]));
  const { fs } = recordFs(virtual);
  const options: ReadOptions = { fsFor: () => fs, claudeHome: join(tmp, 'none'), ...extra };
  const [handle] = startSourceReads(
    [{ sourceId: SOURCE_ID, kind: 'demo-fixture', location: root }],
    options,
  );
  return handle!.done;
}

const intentsOf = (outcome: SourceRunOutcome) => {
  const r = outcome.result;
  if (r.status !== 'ok' || r.resultKind === 'plugin-folder') throw new Error('expected ok');
  return r.workspace.spaces[0]!.intents;
};
const tooLarge = (outcome: SourceRunOutcome) =>
  outcome.result.issues.filter((i) => i.reason === 'too-large').map((i) => i.filePath);

describe('U31 record file size limits (BR314.1, BR314.2)', () => {
  it('sets 64 MiB, 256 MiB and twice the allowed size as the limits', () => {
    expect(MAX_RECORD_FILE_BYTES).toBe(64 * MIB);
    expect(MAX_WHOLE_PARSE_BYTES).toBe(256 * MIB);
    expect(fileLimit(undefined, true)).toBe(64 * MIB);
    expect(fileLimit({ size: 100 * MIB }, false)).toBe(200 * MIB);
    expect(fileLimit({ size: 200 * MIB }, true)).toBe(256 * MIB);
  });

  it('leaves out only the audit file over 64 MiB and reads the others', async () => {
    const outcome = await read({ [BIG]: repeatedFile(64 * MIB + 1, 0x78) });
    expect(tooLarge(outcome)).toEqual([BIG]);
    expect(outcome.largeFiles).toEqual([{ relPath: BIG, size: 64 * MIB + 1 }]);
    const [a, b] = intentsOf(outcome);
    expect(a?.auditFiles).toEqual([]);
    expect(b?.auditEntries).toHaveLength(1);
  });

  it('reads an audit file of exactly 64 MiB (a line without breaks is one broken line)', async () => {
    const outcome = await read({ [BIG]: repeatedFile(64 * MIB, 0x78) });
    expect(tooLarge(outcome)).toEqual([]);
    expect(outcome.largeFiles).toEqual([]);
    expect(outcome.result.issues.filter((i) => i.filePath === BIG)).toEqual([
      { sourceId: SOURCE_ID, filePath: BIG, line: 1, reason: 'broken-line' },
    ]);
  });

  it('refuses a whole file that grew past the limit after its stat (limit + 1 bytes read)', async () => {
    const list = bufferFile('[]', { handleSize: 64 * MIB });
    const grown: VirtualFile = {
      ...list,
      size: 2,
      bytes: (position, length) => new Uint8Array(Math.max(0, length - position)),
    };
    const outcome = await read({ [INTENTS]: grown });
    expect(tooLarge(outcome)).toEqual([INTENTS]);
    expect(outcome.largeFiles).toEqual([{ relPath: INTENTS, size: 64 * MIB + 1 }]);
  });

  it('reads an allowed file up to twice its allowed size and no further', async () => {
    const allowed = new Map([[SOURCE_ID, new Map([[BIG, { size: 70 * MIB }]])]]);
    const within = await read({ [BIG]: repeatedFile(140 * MIB, 0x78) }, { allowLarge: allowed });
    expect(tooLarge(within)).toEqual([]);
    const over = await read({ [BIG]: repeatedFile(140 * MIB + 1, 0x78) }, { allowLarge: allowed });
    expect(tooLarge(over)).toEqual([BIG]);
    expect(over.largeFiles).toEqual([{ relPath: BIG, size: 140 * MIB + 1 }]);
  });

  it('never parses a whole file over 256 MiB, even when allowed', async () => {
    const allowed = new Map([[SOURCE_ID, new Map([[INTENTS, { size: 200 * MIB }]])]]);
    const outcome = await read(
      { [INTENTS]: repeatedFile(256 * MIB + 1, 0x20) },
      { allowLarge: allowed },
    );
    expect(tooLarge(outcome)).toEqual([INTENTS]);
  });

  it('drops the data and cursor of a file read before once it grows past the limit', async () => {
    const first = await read({});
    expect(intentsOf(first)[0]?.auditEntries).toHaveLength(1);
    const cursorId = `${SOURCE_ID}:${BIG}`;
    expect(first.state.cursors.has(cursorId)).toBe(true);
    const second = await read(
      { [BIG]: repeatedFile(64 * MIB + 1, 0x78, { mtimeMs: 9_999 }) },
      { sourceStates: new Map([[SOURCE_ID, first.state]]) },
    );
    expect(intentsOf(second)[0]?.auditEntries).toEqual([]);
    expect(second.state.cursors.has(cursorId)).toBe(false);
    expect(second.largeFiles).toEqual([{ relPath: BIG, size: 64 * MIB + 1 }]);
  });
});
