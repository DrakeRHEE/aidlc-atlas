// U9 readIntentTrace (BR90.1, BR90.2; performance-design.md section 1; security-design.md
// section 1; NFR2.31, NFR2.32, NFR6.31): the fixed paths only (missing files are no problem),
// unitFolders from a real-shaped construction folder, a symbolic link out of the root, the 1 MB
// and 2 MB limits on both sides, a stat size that differs from the real size, the 200-file cap,
// the 16 MB intent budget and the snapshot's AbortError. Temporary folders with the real
// createSafeFs, or the in-memory SafeFs double where the size or the timing is the point.
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  isAbortError,
  MAX_INTENT_TRACE_BYTES,
  MAX_SUMMARY_BYTES,
  MAX_TRACE_FILE_BYTES,
} from '../../../src/server/record-reader/index.ts';
import { memoryFs } from '../fixtures/memory-fs.ts';
import {
  INTENT_DIR,
  readTrace,
  summaryMd,
  tempRecords,
  traceJson,
  type TempRecords,
} from '../fixtures/records.ts';

let temp: TempRecords | null = null;
const outside: string[] = [];
afterEach(() => {
  temp?.cleanup();
  temp = null;
  for (const dir of outside.splice(0)) rmSync(dir, { recursive: true, force: true });
});
const open = (): TempRecords => (temp = tempRecords());

/** A JSON text of exactly `size` bytes (padded with spaces). */
function jsonOfSize(size: number): string {
  const body = traceJson({
    stage: 'functional-design',
    coverage: [{ id: 'AC1.1.1', target: 'BR1' }],
  });
  return body + ' '.repeat(size - Buffer.byteLength(body));
}

const ROOT = '/ws';
const rec = (rel: string): string => `${ROOT}/${INTENT_DIR}/${rel}`;

describe('U9 readIntentTrace', () => {
  it('reads only the fixed paths and treats a missing file as no record (BR90.1)', async () => {
    const t = open();
    t.write('aidlc-state.md', '# state');
    t.write(
      'inception/requirements-analysis/traceability.json',
      traceJson({ ids: [{ id: 'FR1', kind: 'functional' }] }),
    );
    t.write('inception/requirements-analysis/requirements.md', '# not read');
    t.write('inception/reverse-engineering/traceability.json', traceJson({ coverage: [] }));
    t.write('inception/user-stories/stories.md', '# a stage folder without traceability.json');
    t.write('construction/u1-a/functional-design/traceability.json', traceJson({ coverage: [] }));
    t.write('construction/u1-a/functional-design/rules.md', '# not read');
    const records = await readTrace(t.root);
    expect(records.files.map((f) => f.relativePath)).toEqual([
      'construction/u1-a/functional-design/traceability.json',
      'inception/requirements-analysis/traceability.json',
    ]);
    expect(records.issues).toEqual([]);
    expect(records.matrix).toEqual({ relativePath: null, rows: [] });
    expect(records.files[0]?.unit).toBe('u1-a');
    expect(records.files[1]?.unit).toBeNull();
  });

  it('lists unit folders: not stage-named, not hidden, with a unit stage folder (BR90.1, C18)', async () => {
    const t = open();
    t.write('construction/build-and-test/build-and-test-summary.md', summaryMd([['NFR1', 'Met']]));
    t.write('construction/ci-pipeline/ci-config.md', '#');
    t.write('construction/code-generation/memory.md', '#');
    t.write('construction/functional-design/memory.md', '#');
    t.write('construction/u2-b/functional-design/traceability.json', traceJson({ coverage: [] }));
    t.write('construction/u1-a/code-generation/traceability.json', traceJson({ coverage: [] }));
    t.write('construction/u1-a/code-generation/reviews/review-01.md', '#');
    t.write('construction/u3-empty/reviews/review-01.md', '#');
    t.write(
      'construction/.hidden/functional-design/traceability.json',
      traceJson({ coverage: [] }),
    );
    t.write('construction/memory.md', '#');
    const records = await readTrace(t.root);
    expect(records.unitFolders).toEqual(['u1-a', 'u2-b']);
    expect(records.files.map((f) => f.unit)).toEqual(['u1-a', 'u2-b']);
    expect(records.matrix.relativePath).toBe(
      'construction/build-and-test/build-and-test-summary.md',
    );
    expect(records.matrix.rows).toHaveLength(1);
  });

  it('refuses a record that links outside the workspace root as unsafe-path (NFR2.31)', async () => {
    const t = open();
    const away = mkdtempSync(join(tmpdir(), 'atlas-u9-outside-'));
    outside.push(away);
    writeFileSync(join(away, 'secret.json'), traceJson({ coverage: [{ id: 'X', target: 'Y' }] }));
    const link = t.write('construction/u1-a/code-generation/placeholder', '');
    symlinkSync(join(away, 'secret.json'), join(link, '..', 'traceability.json'));
    const records = await readTrace(t.root);
    expect(records.files).toEqual([]);
    expect(records.issues).toEqual([
      {
        sourceId: 'local:test',
        filePath: `${INTENT_DIR}/construction/u1-a/code-generation/traceability.json`,
        line: null,
        reason: 'unsafe-path',
      },
    ]);
  });

  it('reads files at the 1 MB and 2 MB limits and refuses one byte more (BR90.2)', async () => {
    const t = open();
    t.write(
      'construction/u1-a/functional-design/traceability.json',
      jsonOfSize(MAX_TRACE_FILE_BYTES),
    );
    t.write(
      'construction/u1-a/code-generation/traceability.json',
      jsonOfSize(MAX_TRACE_FILE_BYTES + 1),
    );
    const table = summaryMd([['NFR1', 'Met']]);
    t.write(
      'construction/build-and-test/build-and-test-summary.md',
      table + ' '.repeat(MAX_SUMMARY_BYTES - Buffer.byteLength(table)),
    );
    let records = await readTrace(t.root);
    expect(records.files.map((f) => f.relativePath)).toEqual([
      'construction/u1-a/functional-design/traceability.json',
    ]);
    expect(records.matrix.rows).toHaveLength(1);
    expect(records.issues.map((i) => [i.filePath.split('/').at(-2), i.reason])).toEqual([
      ['code-generation', 'too-large'],
    ]);
    t.write(
      'construction/build-and-test/build-and-test-summary.md',
      table + ' '.repeat(MAX_SUMMARY_BYTES + 1 - Buffer.byteLength(table)),
    );
    records = await readTrace(t.root);
    expect(records.matrix).toEqual({ relativePath: null, rows: [] });
    expect(records.issues.map((i) => i.reason)).toEqual(['too-large', 'too-large']);
  });

  it('never asks for more bytes than stat gave, even when the real file is larger (review R-05)', async () => {
    const huge = jsonOfSize(3 * MAX_TRACE_FILE_BYTES);
    const fs = memoryFs(
      {
        [rec('construction/u1-a/functional-design/traceability.json')]: huge,
        [rec('construction/u1-a/code-generation/traceability.json')]: huge,
      },
      {
        statSize: (path) => (path.includes('functional-design') ? 40 : MAX_TRACE_FILE_BYTES + 5),
      },
    );
    const records = await readTrace(ROOT, { base: fs });
    // functional-design: 40 bytes asked, the cut text is not JSON; code-generation: too large
    // by its stat, never read.
    expect(fs.readLengths).toEqual([40]);
    expect(records.issues.map((i) => [i.filePath.split('/').at(-2), i.reason])).toEqual([
      ['code-generation', 'too-large'],
      ['functional-design', 'invalid-json'],
    ]);
    expect(fs.openHandles()).toBe(0);
  });

  it('reads the first 200 traceability.json files by path and reports too-many-files once', async () => {
    const files: Record<string, string> = {};
    const stages = [
      'code-generation',
      'functional-design',
      'infrastructure-design',
      'nfr-design',
      'nfr-requirements',
    ];
    for (let u = 10; u < 51; u += 1) {
      for (const s of stages)
        files[rec(`construction/u${u}-x/${s}/traceability.json`)] = traceJson({ coverage: [] });
    }
    // The inception files sort after construction/ by path, but the cap keeps them first.
    for (const s of ['requirements-analysis', 'user-stories']) {
      files[rec(`inception/${s}/traceability.json`)] = traceJson({ coverage: [] });
    }
    const fs = memoryFs(files);
    const records = await readTrace(ROOT, { base: fs });
    expect(Object.keys(files)).toHaveLength(207);
    expect(records.files).toHaveLength(200);
    const kept = new Set(records.files.map((f) => f.relativePath));
    const dropped = Object.keys(files)
      .map((p) => p.slice(`${ROOT}/${INTENT_DIR}/`.length))
      .filter((p) => !kept.has(p));
    expect(dropped).toHaveLength(7);
    expect(dropped.every((p) => p.startsWith('construction/'))).toBe(true);
    expect(kept.has('inception/requirements-analysis/traceability.json')).toBe(true);
    expect(records.files.at(-1)?.relativePath).toBe('inception/user-stories/traceability.json');
    expect(records.issues.map((i) => i.reason)).toEqual(['too-many-files']);
    expect(records.unitFolders).toHaveLength(41);
  });

  it('marks files the 16 MB intent budget stops as too-many-files once, not too-large', async () => {
    const stages = [
      'code-generation',
      'functional-design',
      'infrastructure-design',
      'nfr-design',
      'nfr-requirements',
    ];
    const files: Record<string, string> = {};
    const one = jsonOfSize(1_000_000);
    for (let u = 1; u <= 4; u += 1) {
      for (const s of stages) files[rec(`construction/u${u}-x/${s}/traceability.json`)] = one;
    }
    const records = await readTrace(ROOT, { base: memoryFs(files) });
    const fit = Math.floor(MAX_INTENT_TRACE_BYTES / 1_000_000);
    expect(fit).toBe(16);
    expect(records.files).toHaveLength(16);
    // Four files stopped by the budget: one issue for the intent, at the first of them.
    expect(records.issues.map((i) => i.reason)).toEqual(['too-many-files']);
    expect(records.issues[0]?.filePath).toBe(
      `${INTENT_DIR}/construction/u4-x/functional-design/traceability.json`,
    );
  });

  it('keeps too-large for a file over its own limit even after the budget ran out', async () => {
    const files: Record<string, string> = {};
    const one = jsonOfSize(1_000_000);
    for (let u = 1; u <= 4; u += 1) {
      for (const s of ['code-generation', 'functional-design', 'nfr-design', 'nfr-requirements']) {
        files[rec(`construction/u${u}-x/${s}/traceability.json`)] = one;
      }
    }
    // u5: one file of 1 MB + 1 (over its own limit), then one more the budget stops.
    files[rec('construction/u5-x/code-generation/traceability.json')] = jsonOfSize(
      MAX_TRACE_FILE_BYTES + 1,
    );
    files[rec('construction/u5-x/functional-design/traceability.json')] = one;
    files[rec('construction/u6-x/functional-design/traceability.json')] = one;
    const records = await readTrace(ROOT, { base: memoryFs(files) });
    expect(records.files).toHaveLength(16);
    expect(
      records.issues.map((i) => [i.filePath.split('/').slice(-3, -1).join('/'), i.reason]),
    ).toEqual([
      ['u5-x/code-generation', 'too-large'],
      ['u5-x/functional-design', 'too-many-files'],
    ]);
  });

  it('leaves out a unit folder whose real path is outside the root as unsafe-path (NFR2.31)', async () => {
    const fs = memoryFs(
      {
        [rec('construction/u1-in/code-generation/traceability.json')]: traceJson({ coverage: [] }),
        [rec('construction/u2-out/code-generation/traceability.json')]: traceJson({ coverage: [] }),
        '/elsewhere/code-generation/traceability.json': traceJson({ coverage: [] }),
      },
      { realpath: (p) => (p === rec('construction/u2-out') ? '/elsewhere' : p) },
    );
    const records = await readTrace(ROOT, { base: fs });
    expect(records.unitFolders).toEqual(['u1-in']);
    expect(records.files.map((f) => f.unit)).toEqual(['u1-in']);
    expect(records.issues).toEqual([
      {
        sourceId: 'local:test',
        filePath: `${INTENT_DIR}/construction/u2-out`,
        line: null,
        reason: 'unsafe-path',
      },
    ]);
  });

  it('throws AbortError when the snapshot signal aborts and leaves no handle open (BR90.2)', async () => {
    const files: Record<string, string> = {};
    for (let u = 1; u <= 6; u += 1)
      files[rec(`construction/u${u}-x/code-generation/traceability.json`)] = traceJson({
        coverage: [],
      });
    const fs = memoryFs(files, { delayMs: 5 });
    const controller = new AbortController();
    const reading = readTrace(ROOT, { base: fs, signal: controller.signal });
    setTimeout(() => controller.abort(), 30);
    const err = await reading.catch((e: unknown) => e);
    expect(isAbortError(err)).toBe(true);
    await new Promise((r) => setTimeout(r, 30));
    expect(fs.openHandles()).toBe(0);
    // Already aborted: nothing is read at all.
    const before = fs.calls.length;
    const again = await readTrace(ROOT, { base: fs, signal: AbortSignal.abort() }).catch(
      (e: unknown) => e,
    );
    expect(isAbortError(again)).toBe(true);
    expect(fs.calls.length - before).toBe(1); // the root's realpath of createSafeFs only
  });
});
