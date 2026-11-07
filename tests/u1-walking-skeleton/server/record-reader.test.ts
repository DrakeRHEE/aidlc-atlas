// Record reader behaviour (US1.1 AC1.1.1, AC1.1.4; BR1.1-BR1.8; NFR2.7, NFR5.1).
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  readSources,
  type SourceInput,
  type SourceReadResult,
} from '../../../src/server/record-reader/index.ts';
import { DEMO_ROOT, listFiles } from './helpers/demo.ts';
import {
  addSpace,
  makeTmpDir,
  makeWorkspace,
  removeDir,
  stateFile,
  writeFiles,
} from './helpers/workspace.ts';

const source = (sourceId: string, location: string): SourceInput => ({
  sourceId,
  kind: 'demo-fixture',
  location,
});

function okResult(result: SourceReadResult | undefined) {
  if (result?.status !== 'ok' || result.resultKind === 'plugin-folder')
    throw new Error(`expected ok, got ${JSON.stringify(result)}`);
  return result;
}

async function readOne(location: string) {
  const outcome = await readSources([source('demo:test', location)]);
  return outcome.results[0];
}

let tmp: string;
beforeEach(() => {
  tmp = makeTmpDir();
});
afterEach(() => {
  removeDir(tmp);
});

describe('readSources', () => {
  it('reads the demo workspaces with their spaces and intents (AC1.1.1)', async () => {
    const outcome = await readSources(
      ['orders', 'insights', 'sandbox'].map((ws) => source(`demo:${ws}`, join(DEMO_ROOT, ws))),
    );
    expect(outcome.results.map((r) => r.status)).toEqual(['ok', 'ok', 'ok']);
    const orders = okResult(outcome.results[0]).workspace;
    expect(orders.remoteSource).toBe('marker');
    expect(orders.remote).toBe('https://github.com/demo-platform/orders');
    expect(orders.harnessDirs).toEqual(['.claude']);
    expect(orders.spaces.map((s) => [s.name, s.intents.length])).toEqual([
      ['default', 2],
      ['payments', 1],
    ]);
    const checkout = orders.spaces[0]?.intents.find((i) => i.slug === 'checkout-redesign');
    expect(checkout).toMatchObject({
      dirName: '261015-checkout-redesign',
      status: 'in-flight',
      stateStatus: 'ok',
      stateVersion: 8,
      startedAt: '2026-10-15T01:20:00.000Z',
      currentStage: 'requirements-analysis',
    });
    expect(checkout?.phaseProgress).toMatchObject({ Inception: 'Active', Operation: 'Skipped' });
    const sandbox = okResult(outcome.results[2]).workspace;
    expect(sandbox.remoteSource).toBe('none');
    expect(sandbox.spaces.find((s) => s.name === 'experiments')).toEqual({
      name: 'experiments',
      intentsListPresent: false,
      intents: [],
      // U2 (C9) adds the space's rule lines and DocumentKB documents.
      rules: expect.any(Array),
      documents: [],
    });
    expect(outcome.results.flatMap((r) => r.issues)).toEqual([]);
  });

  it('fails only the source whose folder is missing or has no aidlc records (BR1.1)', async () => {
    mkdirSync(join(tmp, 'plain-folder'));
    const outcome = await readSources([
      source('demo:missing', join(tmp, 'does-not-exist')),
      source('demo:plain', join(tmp, 'plain-folder')),
      source('demo:orders', join(DEMO_ROOT, 'orders')),
    ]);
    expect(
      outcome.results.map((r) => (r.status === 'failed' ? r.failureReason : r.status)),
    ).toEqual(['folder-missing', 'no-aidlc-records', 'ok']);
  });

  it('treats a broken intents.json as a space with no intents and an unreadable-file issue (BR1.4)', async () => {
    const root = makeWorkspace(tmp, 'ws');
    writeFiles(root, { 'aidlc/spaces/default/intents/intents.json': '{ not json' });
    addSpace(root, 'other', [{ slug: 'fine', dirName: '261001-fine' }]);
    const result = okResult(await readOne(root));
    expect(result.workspace.spaces).toEqual([
      { name: 'default', intentsListPresent: true, intents: [], rules: [], documents: [] },
      expect.objectContaining({
        name: 'other',
        intents: [expect.objectContaining({ slug: 'fine' })],
      }),
    ]);
    expect(result.issues).toEqual([
      {
        sourceId: 'demo:test',
        filePath: 'aidlc/spaces/default/intents/intents.json',
        line: null,
        reason: 'unreadable-file',
      },
    ]);
  });

  it('keeps an intent with another State Version but reports unsupported-format (BR1.5)', async () => {
    const root = makeWorkspace(tmp, 'ws');
    addSpace(root, 'default', [
      { slug: 'old', dirName: '250101-old', state: stateFile({ version: 7 }) },
      { slug: 'nostate', dirName: '250102-nostate', state: null },
    ]);
    const result = okResult(await readOne(root));
    const [old, nostate] = result.workspace.spaces[0]?.intents ?? [];
    expect(old).toMatchObject({
      slug: 'old',
      stateStatus: 'unsupported',
      startedAt: null,
      currentStage: null,
    });
    expect(nostate).toMatchObject({ slug: 'nostate', stateStatus: 'missing', startedAt: null });
    expect(result.issues).toEqual([
      expect.objectContaining({
        filePath: 'aidlc/spaces/default/intents/250101-old/aidlc-state.md',
        reason: 'unsupported-format',
      }),
    ]);
  });

  it('skips record folders that leave the workspace and reports unsafe-path (BR1.8, NFR2.7)', async () => {
    const root = makeWorkspace(tmp, 'ws');
    const outside = join(tmp, 'outside-record');
    writeFiles(outside, { 'aidlc-state.md': stateFile() });
    addSpace(root, 'default', [
      { slug: 'escape', dirName: '../../etc' },
      { slug: 'linked', dirName: '261001-linked', noFolder: true },
      { slug: 'good', dirName: '261002-good' },
    ]);
    symlinkSync(outside, join(root, 'aidlc/spaces/default/intents/261001-linked'));
    const result = okResult(await readOne(root));
    expect(result.workspace.spaces[0]?.intents.map((i) => i.slug)).toEqual(['good']);
    expect(result.issues.map((i) => i.reason)).toEqual(['unsafe-path', 'unsafe-path']);
  });

  it('rejects "." as a record folder and record files that link outside the workspace (BR1.8)', async () => {
    const root = makeWorkspace(tmp, 'ws');
    const outside = join(tmp, 'outside-state');
    writeFiles(outside, { 'aidlc-state.md': stateFile() });
    addSpace(root, 'default', [
      { slug: 'dot', dirName: '.' },
      { slug: 'linkedstate', dirName: '261003-linkedstate', state: null },
    ]);
    symlinkSync(
      join(outside, 'aidlc-state.md'),
      join(root, 'aidlc/spaces/default/intents/261003-linkedstate/aidlc-state.md'),
    );
    const result = okResult(await readOne(root));
    const intents = result.workspace.spaces[0]?.intents ?? [];
    expect(intents.map((i) => i.slug)).toEqual(['linkedstate']);
    expect(intents[0]).toMatchObject({ stateStatus: 'unreadable', startedAt: null });
    expect(result.issues.map((i) => i.reason)).toEqual(['unsafe-path', 'unsafe-path']);
  });

  it('finds the record folder of a legacy entry without dirName (BR1.3)', async () => {
    const root = makeWorkspace(tmp, 'ws');
    addSpace(root, 'default', [
      { slug: 'legacy', uuid: '019a0000-1111-7222-8333-4444abcd1234' },
      { slug: 'lost', uuid: '019a0000-1111-7222-8333-000000000000' },
    ]);
    writeFiles(root, {
      'aidlc/spaces/default/intents/legacy-abcd1234/aidlc-state.md': stateFile(),
      'aidlc/spaces/default/intents/legacy-ffff0000/aidlc-state.md': stateFile(),
    });
    const result = okResult(await readOne(root));
    expect(result.workspace.spaces[0]?.intents.map((i) => i.dirName)).toEqual(['legacy-abcd1234']);
    expect(result.issues).toEqual([
      expect.objectContaining({
        reason: 'unreadable-file',
        filePath: 'aidlc/spaces/default/intents/intents.json',
      }),
    ]);
  });

  it('uses only the first of two entries pointing at the same folder (duplicate-intent)', async () => {
    const root = makeWorkspace(tmp, 'ws');
    addSpace(root, 'default', [
      { slug: 'first', dirName: '261001-same', status: 'in-flight' },
      { slug: 'second', dirName: '261001-same', status: 'complete' },
    ]);
    const result = okResult(await readOne(root));
    expect(result.workspace.spaces[0]?.intents.map((i) => [i.slug, i.status])).toEqual([
      ['first', 'in-flight'],
    ]);
    expect(result.issues.map((i) => i.reason)).toEqual(['duplicate-intent']);
  });

  it('leaves every source file unchanged: same file list, mtime and content hash (AC1.1.4)', async () => {
    const fingerprint = () =>
      listFiles(DEMO_ROOT).map((file) => {
        const full = join(DEMO_ROOT, file);
        const hash = createHash('sha256').update(readFileSync(full)).digest('hex');
        return `${file}|${statSync(full).mtimeMs}|${hash}`;
      });
    const before = fingerprint();
    const dirsBefore = statSync(DEMO_ROOT).mtimeMs;
    await readSources(
      ['orders', 'insights', 'sandbox'].map((ws) => source(ws, join(DEMO_ROOT, ws))),
    );
    expect(fingerprint()).toEqual(before);
    expect(statSync(DEMO_ROOT).mtimeMs).toBe(dirsBefore);
  });
});
