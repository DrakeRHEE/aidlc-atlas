// Other C14 reads (BR15.1-BR15.5, NFR2.7, NFR5.4).
import { mkdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  readSources,
  type SourceInput,
  type SourceKind,
} from '../../../src/server/record-reader/index.ts';
import {
  auditFile,
  buildWorkspace,
  makeTmpDir,
  removeDir,
  writeFiles,
} from '../fixtures/workspace-builder.ts';

let tmp: string;
beforeEach(() => {
  tmp = makeTmpDir();
});
afterEach(() => removeDir(tmp));

const RECORD = 'aidlc/spaces/default/intents/261001-one';

async function readOk(
  root: string,
  kind: SourceKind = 'local',
  claudeHome = join(tmp, 'claude-home'),
) {
  const source: SourceInput = { sourceId: 'local-0000000000e1', kind, location: root };
  const outcome = await readSources([source], { claudeHome });
  const result = outcome.results[0];
  if (result?.status !== 'ok' || result.resultKind === 'plugin-folder')
    throw new Error(`expected ok: ${JSON.stringify(result)}`);
  return result;
}

const oneIntent = (extraFiles: Record<string, string> = {}, options = {}) =>
  buildWorkspace(tmp, 'ws', [{ slug: 'one', dirName: '261001-one', extraFiles }], options);

describe('other C14 reads', () => {
  it('lists review copies and stage outputs without opening them (BR15.1, BR15.2)', async () => {
    const root = oneIntent({
      'inception/requirements-analysis/requirements.md': '# R',
      'inception/requirements-analysis/reviews/review-01.md': '# review',
      'inception/requirements-analysis/reviews/notes.txt': 'x',
      'inception/requirements-analysis/.hidden': 'x',
      'construction/u1-core/code-generation/code-summary.md': '# S',
      'construction/u1-core/code-generation/reviews/review-02.md': '# review',
      'construction/build-and-test/report.md': '# B',
    });
    const intent = (await readOk(root)).workspace.spaces[0]?.intents[0];
    expect(intent?.reviewCopies).toEqual([
      {
        stage: 'code-generation',
        unit: 'u1-core',
        path: `${RECORD}/construction/u1-core/code-generation/reviews/review-02.md`,
      },
      {
        stage: 'requirements-analysis',
        unit: null,
        path: `${RECORD}/inception/requirements-analysis/reviews/review-01.md`,
      },
    ]);
    expect(intent?.stageOutputs?.map((o) => [o.stage, o.unit, o.name])).toEqual([
      ['build-and-test', null, 'report.md'],
      ['code-generation', 'u1-core', 'code-summary.md'],
      ['requirements-analysis', null, 'requirements.md'],
    ]);
  });

  it('reads rule lines with heading, phase and learned date (BR15.3)', async () => {
    const root = oneIntent();
    writeFiles(root, {
      'aidlc/spaces/default/memory/team.md':
        '# Team\n\n## Testing Posture\n<!-- note -->\n- Write tests after code\n- ALWAYS lint <!-- c --> before merge (learned 2026-10-30)\n',
      'aidlc/spaces/default/memory/phases/construction.md':
        '## Security\n- Never hardcode secrets\n',
    });
    const rules = (await readOk(root)).workspace.spaces[0]?.rules;
    expect(rules).toEqual([
      {
        file: 'phase',
        phase: 'construction',
        heading: 'Security',
        text: 'Never hardcode secrets',
        learnedAt: null,
      },
      {
        file: 'team',
        phase: null,
        heading: 'Testing Posture',
        text: 'Write tests after code',
        learnedAt: null,
      },
      {
        file: 'team',
        phase: null,
        heading: 'Testing Posture',
        text: 'ALWAYS lint before merge',
        learnedAt: '2026-10-30',
      },
    ]);
  });

  it('reads the document index: intent links and removed rows (BR15.4)', async () => {
    const root = oneIntent();
    writeFiles(root, {
      'aidlc/spaces/default/knowledge/documentkb/index.json': JSON.stringify({
        schema_version: 1,
        documents: [
          {
            id: 'doc-1',
            source: { kind: 'managed', path: 'guides/Style Guide.pdf' },
            indexed_at: '2026-10-01T00:00:00Z',
            related_intent_ids: ['019a1f40-2c11-7a3e-9b52-4d1e0c7a8f31'],
          },
          {
            id: 'doc-2',
            source: { kind: 'managed', path: 'notes.md' },
            indexed_at: '2026-10-02T00:00:00Z',
          },
          {
            id: 'doc-3',
            source: { kind: 'managed', path: 'old.txt' },
            indexed_at: '2026-09-01T00:00:00Z',
            removed_at: '2026-10-03T00:00:00Z',
          },
        ],
      }),
    });
    expect((await readOk(root)).workspace.spaces[0]?.documents).toEqual([
      {
        documentId: 'doc-1',
        title: 'Style Guide.pdf',
        kind: 'pdf',
        linkedIntentUuids: ['019a1f40-2c11-7a3e-9b52-4d1e0c7a8f31'],
        lastSyncedAt: '2026-10-01T00:00:00Z',
      },
      {
        documentId: 'doc-2',
        title: 'notes.md',
        kind: 'md',
        linkedIntentUuids: null,
        lastSyncedAt: '2026-10-02T00:00:00Z',
      },
    ]);
  });

  it("reads this computer's installed plugins for local sources only (BR15.5)", async () => {
    const root = oneIntent({}, { harness: ['.claude'] });
    writeFiles(root, {
      '.claude/settings.json': JSON.stringify({
        enabledPlugins: { 'jira@corp': true, 'figma@corp': false },
      }),
      '.claude/tools/data/aidlc-stamp.json': JSON.stringify({
        frameworkVersion: '2.11.2',
        distribution: 'claude',
      }),
    });
    const home = join(tmp, 'claude-home');
    writeFiles(home, {
      'plugins/installed_plugins.json': JSON.stringify({
        plugins: { 'jira@corp': [{}], 'docs@corp': [{}] },
      }),
    });
    const local = (await readOk(root, 'local', home)).workspace.harnesses?.[0];
    expect(local).toMatchObject({
      harness: 'claude',
      stamp: { frameworkVersion: '2.11.2', distribution: 'claude' },
      enabledPlugins: ['jira@corp'],
      installedHere: ['docs@corp', 'jira@corp'],
    });
    const demo = (await readOk(root, 'demo-fixture', home)).workspace.harnesses?.[0];
    expect(demo?.installedHere).toBeNull();
  });

  it('does not follow links that lead outside the allowed root (NFR2.7, NFR5.4)', async () => {
    const outside = join(tmp, 'outside');
    writeFiles(outside, {
      'secret.md': auditFile([{ event: 'STAGE_STARTED' }]),
      'installed.json': '{"plugins":{"x@y":[]}}',
    });
    const root = oneIntent({}, { harness: ['.claude'] });
    mkdirSync(join(root, RECORD, 'audit'), { recursive: true });
    symlinkSync(join(outside, 'secret.md'), join(root, RECORD, 'audit', 'linked.md'));
    const home = join(tmp, 'claude-home');
    mkdirSync(join(home, 'plugins'), { recursive: true });
    symlinkSync(join(outside, 'installed.json'), join(home, 'plugins', 'installed_plugins.json'));
    const result = await readOk(root, 'local', home);
    expect(result.workspace.spaces[0]?.intents[0]?.auditEntries).toEqual([]);
    expect(result.workspace.harnesses?.[0]?.installedHere).toBeNull();
    expect(result.issues.map((i) => [i.filePath, i.reason])).toEqual([
      [`${RECORD}/audit/linked.md`, 'unsafe-path'],
      ['~/.claude/plugins/installed_plugins.json', 'unsafe-path'],
    ]);
  });

  it('reports a broken document index as unreadable-file (BR15.4)', async () => {
    const root = oneIntent();
    writeFiles(root, {
      'aidlc/spaces/default/knowledge/documentkb/index.json': '{"documents": "nope"}',
    });
    const result = await readOk(root);
    expect(result.workspace.spaces[0]?.documents).toEqual([]);
    expect(result.issues).toEqual([
      expect.objectContaining({
        filePath: 'aidlc/spaces/default/knowledge/documentkb/index.json',
        reason: 'unreadable-file',
      }),
    ]);
  });
});
