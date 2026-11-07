// U15 sample data (BR114.1-BR114.4, FR13.1-FR13.3, NFR4.151, NFR9.153): reading the sample
// mode gives every record the seven screen states and the four Gantt cases need (the judging
// itself is U16's and U17's), the new sample files hold only made-up people and addresses, and
// the committed studio audit log is the generator's output.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { checkDemoAudit, DEMO_INTENTS } from '../../../scripts/make-demo-audit.mjs';
import type { HarnessRecord } from '../../../src/shared/contracts/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { loadSnapshot } from '../../../src/server/snapshot/load.ts';
import {
  DEMO_PLUGINS_SOURCE_ID,
  listDemoSources,
} from '../../../src/server/u1-walking-skeleton/demo-sources.ts';
import { APP_ROOT, SAMPLE_ROOT, listFiles } from '../../u1-walking-skeleton/server/helpers/demo.ts';

let snapshot: Snapshot;
beforeAll(async () => {
  const sources = await listDemoSources(APP_ROOT, { includeSelf: false });
  snapshot = (
    await loadSnapshot(sources, { dataMode: 'demo', claudeHome: join(APP_ROOT, 'no-home') })
  ).snapshot;
}, 30_000);

const harnessOf = (name: string, dir: string): HarnessRecord | undefined =>
  snapshot.workspaces
    .find((w) => w.folderName === name)
    ?.harnesses?.find((h) => h.harnessDir === dir);

describe('sample plugin records (BR114.1, BR114.2)', () => {
  it('reads the sample plugin folder: three plugins and one read issue', () => {
    const folder = snapshot.pluginFolders?.find((f) => f.sourceId === DEMO_PLUGINS_SOURCE_ID);
    expect(folder).toMatchObject({ label: 'plugins', sample: true, status: 'ok' });
    expect(folder?.plugins.map((p) => [p.name, p.version, p.contributionKeys])).toEqual([
      ['design-handoff', '0.1.0', ['overlays']],
      ['prd-doc', '0.2.0', ['stages']],
      ['review-kit', '0.3.1', ['agents', 'sensors', 'knowledge']],
    ]);
    const byName = new Map(folder?.plugins.map((p) => [p.name, p]));
    expect(byName.get('prd-doc')?.addedStages).toEqual([
      { slug: 'prd-doc-generate', phase: 'operation' },
      { slug: 'prd-doc-review', phase: 'operation' },
    ]);
    expect(byName.get('design-handoff')?.overlayTargets.map((o) => o.target)).toEqual([
      'refined-mockups',
      'rough-mockups',
      'code-generation',
    ]);
    expect(folder?.issues).toEqual([
      { file: 'broken-plugin/.aidlc-plugin/plugin.json', reason: 'manifest-invalid-json' },
    ]);
    expect(snapshot.sources.find((s) => s.sourceId === DEMO_PLUGINS_SOURCE_ID)?.role).toBeNull();
  });

  it('plants every harness state: no-key, version differs, overlay, composed but off, on with a list', () => {
    const orders = harnessOf('orders', '.claude');
    expect(orders?.pluginSelection).toEqual({ state: 'no-key' });
    expect(orders?.composeStamps?.map((s) => [s.name, s.version])).toEqual([
      ['design-handoff', '0.1.0'],
      ['prd-doc', '0.1.0'],
    ]);
    expect(orders?.pluginStageNodes?.map((n) => [n.slug, n.enabled])).toEqual([
      ['prd-doc-generate', true],
    ]);
    const insights = harnessOf('insights', '.claude');
    expect(insights?.pluginSelection).toEqual({ state: 'list', plugins: ['aidlc'] });
    expect(insights?.composeStamps?.map((s) => [s.name, s.version])).toEqual([
      ['prd-doc', '0.2.0'],
    ]);
    expect(insights?.pluginStageNodes?.map((n) => [n.slug, n.enabled])).toEqual([
      ['prd-doc-generate', false],
    ]);
    const studio = harnessOf('studio', '.claude');
    expect(studio?.pluginSelection).toEqual({ state: 'list', plugins: ['aidlc', 'prd-doc'] });
    expect(studio?.pluginStageNodes?.map((n) => [n.slug, n.enabled])).toEqual([
      ['prd-doc-generate', true],
      ['prd-doc-review', true],
    ]);
    // Not composed anywhere: review-kit; not judgeable: billing (Kiro) and sandbox (no harness).
    const stamps = snapshot.workspaces
      .flatMap((w) => w.harnesses ?? [])
      .flatMap((h) => h.composeStamps ?? []);
    expect(stamps.some((s) => s.name === 'review-kit')).toBe(false);
    expect(harnessOf('billing', '.kiro')).toMatchObject({
      composeStamps: [],
      pluginSelection: { state: 'absent-file' },
      pluginStageNodes: [],
    });
    expect(snapshot.workspaces.find((w) => w.folderName === 'sandbox')?.harnesses).toEqual([]);
    for (const h of snapshot.workspaces.flatMap((w) => w.harnesses ?? [])) {
      expect(h.pluginRecordIssues, h.harnessDir).toEqual([]);
    }
  });
});

describe('studio intent (BR114.3)', () => {
  it('has the run plugin stage, the planned-only stage and the removed plugin stage', () => {
    const studio = snapshot.workspaces.find((w) => w.folderName === 'studio');
    const intent = studio?.spaces[0]?.intents[0];
    expect(intent?.dirName).toBe('261103-prd-pilot');
    const checklist = intent?.stageChecklist?.map((c) => [c.stage, c.mark, c.phase]);
    expect(checklist).toEqual(
      expect.arrayContaining([
        ['qa-pack-smoke-check', 'x', 'construction'],
        ['prd-doc-generate', 'x', 'operation'],
        ['prd-doc-review', ' ', 'operation'],
      ]),
    );
    const events = (stage: string) =>
      (intent?.auditEntries ?? []).filter((e) => e.stage === stage).map((e) => e.event);
    expect(events('prd-doc-generate')).toEqual(
      expect.arrayContaining(['STAGE_STARTED', 'STAGE_COMPLETED']),
    );
    expect(events('qa-pack-smoke-check')).toEqual(
      expect.arrayContaining(['STAGE_STARTED', 'STAGE_COMPLETED']),
    );
    expect(events('prd-doc-review')).toEqual([]);
    const graphSlugs = (studio?.harnesses ?? [])
      .flatMap((h) => h.pluginStageNodes ?? [])
      .map((n) => n.slug);
    expect(graphSlugs).not.toContain('qa-pack-smoke-check');
  });
});

describe('made-up sample values (BR114.4, NFR4.151)', () => {
  const NEW_FILES = (): string[] =>
    listFiles(SAMPLE_ROOT).filter(
      (f) =>
        f.startsWith('plugins/') ||
        f.includes('/.claude/tools/data/') ||
        f.startsWith('workspaces/studio/'),
    );
  const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  const URL_LIKE = /\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>)]+/gi;

  it('uses only example.com e-mails, github.com/demo-* addresses and made-up authors', () => {
    const files = NEW_FILES();
    expect(files).toEqual(
      expect.arrayContaining([
        'plugins/prd-doc/.aidlc-plugin/plugin.json',
        'workspaces/studio/.claude/tools/data/stage-graph.json',
        'workspaces/insights/.claude/tools/data/harness.json',
      ]),
    );
    const offenders: string[] = [];
    for (const file of files) {
      const text = readFileSync(join(SAMPLE_ROOT, file), 'utf8');
      for (const email of text.match(EMAIL) ?? []) {
        if (!/@example\.com$/i.test(email)) offenders.push(`${file}: ${email}`);
      }
      for (const url of text.match(URL_LIKE) ?? []) {
        if (!/^https:\/\/github\.com\/demo-[A-Za-z0-9-]+(?:\/[A-Za-z0-9._-]*)*$/.test(url)) {
          offenders.push(`${file}: ${url}`);
        }
      }
    }
    expect(offenders).toEqual([]);
    const authors = files
      .filter((f) => f.endsWith('plugin.json'))
      .flatMap((f) => [
        ...readFileSync(join(SAMPLE_ROOT, f), 'utf8').matchAll(
          /"author":\s*\{\s*"name":\s*"([^"]*)"/g,
        ),
      ])
      .map((m) => m[1]);
    expect(authors.length).toBe(3);
    expect(authors.every((a) => a?.startsWith('Demo '))).toBe(true);
  });

  it('commits the generated studio audit log as the last generator entry (NFR9.153)', () => {
    expect(DEMO_INTENTS.at(-1)).toMatchObject({ workspace: 'studio', dirName: '261103-prd-pilot' });
    expect(checkDemoAudit()).toEqual([]);
  });
});
