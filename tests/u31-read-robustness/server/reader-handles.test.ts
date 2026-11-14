// U31 read handles (BR312.1, BR312.5, BR312.6; functional-spec.md 4.0) over a small made-up
// workspace, a hand-driven clock and a record fs that can hold file operations: one handle per
// source with its progress, a slow source that keeps moving read to the end, a stalled source
// stopped 10 s after its last progress, late operations ignored, and a stopped source keeping
// the cursors of the files - and of the 4 MiB pieces - it finished.
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  startSourceReads,
  type AuditCursor,
  type ReadOptions,
  type SourceInput,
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
  deferred,
  flush,
  manualClock,
  recordFs,
  type VirtualFile,
} from './helpers/reader-fs.ts';

let tmp: string;
let root: string;
const SOURCE_ID = 'local-0000000000a1';
const source = (): SourceInput => ({ sourceId: SOURCE_ID, kind: 'demo-fixture', location: root });
const AUDITS = ['261001-a', '261002-b', '261003-c'].map((dir) => auditRel(dir, `clone-${dir}`));

beforeEach(() => {
  tmp = realpathSync(makeTmpDir());
  root = buildWorkspace(
    tmp,
    'ws',
    ['261001-a', '261002-b', '261003-c'].map((dirName) => ({
      slug: dirName.slice(7),
      dirName,
      audit: { [`clone-${dirName}`]: auditFile([{ event: 'STAGE_STARTED' }]) },
    })),
  );
});
afterEach(() => removeDir(tmp));

function options(fs: ReturnType<typeof recordFs>['fs'], extra: Partial<ReadOptions> = {}) {
  return { fsFor: () => fs, claudeHome: join(tmp, 'no-claude'), ...extra } satisfies ReadOptions;
}

describe('U31 read handles (BR312.1, BR312.6)', () => {
  it('gives one handle per source at once, with progress that ends at done = seen', async () => {
    const { fs } = recordFs(new Map());
    const time = manualClock();
    const handles = startSourceReads([source(), { ...source(), sourceId: 'local-0000000000a2' }], {
      ...options(fs),
      clock: time.clock,
    });
    expect(handles.map((h) => h.source.sourceId)).toEqual([SOURCE_ID, 'local-0000000000a2']);
    expect(handles[0]?.isDone()).toBe(false);
    const outcomes = await Promise.all(handles.map((h) => h.done));
    expect(outcomes.map((o) => o.result.status)).toEqual(['ok', 'ok']);
    const values = handles[0]!.progress();
    expect(values.filesSeen).toBeGreaterThan(3);
    expect(values.filesDone).toBe(values.filesSeen);
    expect(values.bytesDone).toBe(values.bytesSeen);
    expect(handles[0]?.isDone()).toBe(true);
  });

  it('reads a slow source to the end while every operation still moves within 10 s', async () => {
    const time = manualClock();
    const { fs } = recordFs(new Map(), { before: () => time.advance(3_000) });
    const [handle] = startSourceReads([source()], { ...options(fs), clock: time.clock });
    const outcome = await handle!.done;
    expect(outcome.result.status).toBe('ok');
    expect(time.now() - 1_000).toBeGreaterThan(30_000);
  });

  it('stops a stalled source 10 s after its last progress and ignores late operations', async () => {
    const time = manualClock();
    const gate = deferred();
    let held = false;
    let attempts = 0;
    const { fs } = recordFs(new Map(), {
      before: (op, path) => {
        attempts += 1;
        if (op === 'open' && path.endsWith(AUDITS[0]!)) {
          held = true;
          return gate.promise;
        }
        return undefined;
      },
    });
    const [handle] = startSourceReads([source()], { ...options(fs), clock: time.clock });
    await flush();
    expect(held).toBe(true);
    const last = time.now();
    time.advance(9_999);
    expect(handle!.isStalled(time.now())).toBe(false);
    expect(handle!.isDone()).toBe(false);
    time.advance(1);
    const outcome = await handle!.done;
    expect(outcome.result).toMatchObject({
      status: 'failed',
      failureReason: 'timeout',
      issues: [],
    });
    expect(time.now() - last).toBe(10_000);
    // The held operation finishes late, but no new file operation starts after the stop.
    const attemptsAtStop = attempts;
    gate.resolve();
    await flush();
    expect(attempts).toBe(attemptsAtStop);
    expect(time.pending()).toBe(0);
  });

  it('keeps the finished files of a stopped source with its earlier cursors (BR312.5)', async () => {
    const time = manualClock();
    const gate = deferred();
    const held = AUDITS[2]!;
    const first = recordFs(new Map(), {
      before: (op, path) => (op === 'open' && path.endsWith(held) ? gate.promise : undefined),
    });
    const earlier = new Map<string, unknown>([[`${SOURCE_ID}:old/gone.md`, { kind: 'text' }]]);
    const [handle] = startSourceReads([source()], {
      ...options(first.fs),
      clock: time.clock,
      sourceStates: new Map([[SOURCE_ID, { cursors: earlier }]]),
    });
    await flush(60);
    time.advance(10_000);
    const outcome = await handle!.done;
    expect(outcome.result.status).toBe('failed');
    const ids = [...outcome.state.cursors.keys()];
    expect(ids).toContain(`${SOURCE_ID}:old/gone.md`);
    expect(ids).toContain(`${SOURCE_ID}:${AUDITS[0]}`);
    expect(ids).toContain(`${SOURCE_ID}:${AUDITS[1]}`);
    expect(ids).not.toContain(`${SOURCE_ID}:${held}`);
    // The next read opens only the file the stopped read had not finished.
    const second = recordFs(new Map());
    const [again] = startSourceReads([source()], {
      ...options(second.fs),
      sourceStates: new Map([[SOURCE_ID, outcome.state]]),
    });
    expect((await again!.done).result.status).toBe('ok');
    expect(second.opened.filter((p) => p.endsWith('.md') && p.includes('/audit/'))).toEqual([
      join(root, held),
    ]);
  });

  it('keeps the cursor of the 4 MiB pieces read before a stop and reads on from there', async () => {
    const time = manualClock();
    const path = join(root, AUDITS[0]!);
    const text = auditText(5 * 1024 * 1024);
    const virtual = new Map<string, VirtualFile>([[path, bufferFile(text)]]);
    const gate = deferred();
    // Hold the first read of the second piece (the tail read after the first piece goes on).
    const reached = deferred();
    const holding = recordFs(virtual, {
      before: (op, p, position) => {
        if (op !== 'read' || p !== path || (position ?? 0) < 4 * 1024 * 1024) return undefined;
        reached.resolve();
        return gate.promise;
      },
    });
    const [handle] = startSourceReads([source()], { ...options(holding.fs), clock: time.clock });
    await reached.promise;
    await flush();
    time.advance(10_000);
    const outcome = await handle!.done;
    expect(outcome.result.status).toBe('failed');
    const cursor = outcome.state.cursors.get(`${SOURCE_ID}:${AUDITS[0]}`) as AuditCursor;
    expect(cursor.readOffset).toBeGreaterThan(0);
    expect(cursor.readOffset).toBeLessThanOrEqual(4 * 1024 * 1024);
    expect(cursor.entries.length).toBeGreaterThan(1_000);
    gate.resolve();
    const next = recordFs(virtual);
    const [again] = startSourceReads([source()], {
      ...options(next.fs),
      sourceStates: new Map([[SOURCE_ID, outcome.state]]),
    });
    const done = await again!.done;
    const reads = next.reads.filter((r) => r.path === path);
    expect(reads[0]).toEqual({ path, position: cursor.readOffset - 16_384, length: 16_384 });
    expect(reads.some((r) => r.position === 0)).toBe(false);
    const full = await startSourceReads([source()], options(recordFs(virtual).fs))[0]!.done;
    const entriesOf = (o: typeof done) =>
      o.result.status === 'ok' && o.result.resultKind !== 'plugin-folder'
        ? o.result.workspace.spaces[0]!.intents[0]!.auditEntries!.map((e) => e.recordId)
        : [];
    expect(entriesOf(done)).toEqual(entriesOf(full));
  });

  it('stops at once on abort(); the outcome is a failed read', async () => {
    const { fs } = recordFs(new Map());
    const [handle] = startSourceReads([source()], options(fs));
    handle!.abort();
    const outcome = await handle!.done;
    expect(outcome.result).toMatchObject({ status: 'failed', failureReason: 'timeout' });
  });
});
