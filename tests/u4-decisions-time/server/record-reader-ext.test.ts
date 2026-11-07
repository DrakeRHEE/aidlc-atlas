// Record reader additions of U4 (BR34.1-BR34.3, NFR5.6, NFR6.36, NFR6.39). Real files in a
// temporary workspace, read through the real readSources.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readSources, type SourceInput } from '../../../src/server/record-reader/index.ts';
import {
  auditFile,
  buildWorkspace,
  makeTmpDir,
  removeDir,
} from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { readFixture } from '../fixtures/timeline-builder.ts';

let tmp: string;
beforeEach(() => {
  tmp = makeTmpDir('atlas-u4-');
});
afterEach(() => removeDir(tmp));

const CLONE = 'c0ffee000001-0000feed0001';
const MANIFEST_DIR = 'construction/u1-sample/code-generation';

async function readOne(root: string) {
  const source: SourceInput = { sourceId: 'local-0000000000u4', kind: 'local', location: root };
  const outcome = await readSources([source], { claudeHome: join(tmp, 'claude-home') });
  const result = outcome.results[0];
  if (result?.status !== 'ok' || result.resultKind === 'plugin-folder')
    throw new Error('expected an ok read');
  const intent = result.workspace.spaces[0]?.intents[0];
  if (!intent) throw new Error('expected one intent');
  return { intent, issues: result.issues };
}

function workspaceWith(audit: string, extraFiles: Record<string, string> = {}) {
  return buildWorkspace(tmp, 'ws', [
    { slug: 'sample', dirName: '260501-sample', audit: { [CLONE]: audit }, extraFiles },
  ]);
}

function hashTree(root: string): string {
  const hash = createHash('sha256');
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name < b.name ? -1 : 1,
    )) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else
        hash
          .update(full)
          .update(readFileSync(full))
          .update(String(statSync(full).mtimeMs));
    }
  };
  walk(root);
  return hash.digest('hex');
}

describe('record reader additions (BR34)', () => {
  it('reads UNIT_STARTED, UNIT_COMPLETED and PLAN_APPROVAL_RECORDED with every field as written (BR34.1)', async () => {
    const { intent } = await readOne(workspaceWith(readFixture('construction-units.md')));
    const events = (intent.auditEntries ?? []).map((e) => e.event);
    expect(events.filter((e) => e === 'UNIT_STARTED')).toHaveLength(4);
    expect(events.filter((e) => e === 'UNIT_COMPLETED')).toHaveLength(4);
    const plan = intent.auditEntries?.find((e) => e.event === 'PLAN_APPROVAL_RECORDED');
    expect(plan?.fields['Plan Target']).toBe('unit:u1-sample');
    expect(plan?.stage).toBe('code-generation');
    const autonomous = intent.auditEntries?.find((e) => e.fields.Autonomous === 'true');
    expect(autonomous?.fields).toMatchObject({
      Unit: 'u2-sample',
      'Gate Scope': 'unit-end',
      Stages: 'functional-design, code-generation',
    });
    // Ignored events (SENSOR_FIRED) still stay out (U2 BR9.4 unchanged).
    expect(events).not.toContain('SENSOR_FIRED');
  });

  it('counts a UNIT_* entry without Unit, or a plan approval without Stage, as a broken line (BR34.1)', async () => {
    const text = auditFile([
      { event: 'UNIT_STARTED', stage: 'functional-design', fields: { Unit: 'u1-sample' } },
      { event: 'UNIT_COMPLETED', stage: 'functional-design', timestamp: '2026-10-01T00:05:00Z' },
      { event: 'PLAN_APPROVAL_RECORDED', stage: null, timestamp: '2026-10-01T00:06:00Z' },
    ]);
    const { intent, issues } = await readOne(workspaceWith(text));
    expect(intent.auditEntries?.map((e) => e.event)).toEqual(['UNIT_STARTED']);
    const broken = issues.filter((i) => i.reason === 'broken-line');
    expect(broken).toHaveLength(2);
    expect(broken.every((i) => i.filePath.endsWith(`${CLONE}.md`))).toBe(true);
  });

  it('reads the Stage Progress marks, SKIP and the phase group of every line (BR34.2)', async () => {
    const root = workspaceWith(readFixture('ac-3-1-1.md'), {
      'aidlc-state.md': readFixture('aidlc-state.md'),
    });
    const { intent } = await readOne(root);
    const list = intent.stageChecklist ?? [];
    const by = (stage: string) => list.find((i) => i.stage === stage);
    expect(by('intent-capture')).toEqual({
      stage: 'intent-capture',
      mark: 'x',
      mode: 'EXECUTE',
      phase: 'ideation',
    });
    expect(by('market-research')).toMatchObject({ mark: ' ', mode: 'SKIP' });
    expect(by('feasibility')?.mark).toBe('S');
    expect(by('requirements-analysis')?.mark).toBe('?');
    expect(by('user-stories')?.mark).toBe('R');
    expect(by('domain-design')).toMatchObject({ mark: '-', phase: 'inception' });
    expect(by('functional-design')?.phase).toBe('construction');
    // The current stage from U1 is still the first in-progress/awaiting/revising line.
    expect(intent.currentStage).toBe('requirements-analysis');
  });

  it('keeps an unknown mark as written and skips lines that are not stage lines (BR34.2)', async () => {
    const root = workspaceWith(readFixture('ac-3-1-1.md'), {
      'aidlc-state.md': readFixture('aidlc-state.md'),
    });
    const { intent, issues } = await readOne(root);
    const list = intent.stageChecklist ?? [];
    expect(list.find((i) => i.stage === 'units-generation')?.mark).toBe('!');
    expect(list.find((i) => i.stage === 'delivery-planning')).toMatchObject({ mode: null });
    expect(list.find((i) => i.stage === 'stray-line-before-any-group')?.phase).toBeNull();
    expect(list.map((i) => i.stage)).not.toContain('this');
    expect(list).toHaveLength(12);
    expect(issues).toEqual([]);
  });

  it('keeps only the number of writes of a unit source manifest (BR34.3)', async () => {
    const manifest = JSON.stringify({
      unit: 'u1-sample',
      writes: [{ path: 'src/a.ts' }, { path: 'src/b.ts' }, { path: 'src/dir/' }],
    });
    const root = workspaceWith(readFixture('construction-units.md'), {
      [`${MANIFEST_DIR}/source-manifest.json`]: manifest,
      [`${MANIFEST_DIR}/code-summary.md`]: '# Code summary\n',
      'construction/u2-sample/code-generation/code-summary.md': '# Code summary\n',
    });
    const { intent, issues } = await readOne(root);
    expect(intent.codeChanges).toEqual([{ unit: 'u1-sample', writes: 3 }]);
    expect(JSON.stringify(intent)).not.toContain('src/dir/');
    expect(issues).toEqual([]);
  });

  it('counts a broken or too large manifest as one unreadable record and leaves its unit without data (BR34.3, NFR6.39)', async () => {
    const root = workspaceWith(readFixture('construction-units.md'), {
      [`${MANIFEST_DIR}/source-manifest.json`]: '{"writes": [',
      'construction/u2-sample/code-generation/source-manifest.json': JSON.stringify({
        writes: Array.from({ length: 20_000 }, (_, i) => ({ path: `src/generated/file-${i}.ts` })),
      }),
    });
    const { intent, issues } = await readOne(root);
    expect(intent.codeChanges).toEqual([]);
    const unreadable = issues.filter((i) => i.reason === 'unreadable-file');
    expect(unreadable.map((i) => i.filePath).sort()).toEqual([
      'aidlc/spaces/default/intents/260501-sample/construction/u1-sample/code-generation/source-manifest.json',
      'aidlc/spaces/default/intents/260501-sample/construction/u2-sample/code-generation/source-manifest.json',
    ]);
  });

  it('only reads: every source file hash is the same before and after (NFR5.6)', async () => {
    const root = workspaceWith(readFixture('construction-units.md'), {
      'aidlc-state.md': readFixture('aidlc-state.md'),
      [`${MANIFEST_DIR}/source-manifest.json`]: JSON.stringify({ writes: [{ path: 'x' }] }),
    });
    const before = hashTree(root);
    const { intent } = await readOne(root);
    expect(intent.codeChanges).toEqual([{ unit: 'u1-sample', writes: 1 }]);
    expect(hashTree(root)).toBe(before);
  });
});
