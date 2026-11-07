// U15 plugin folder reading (BR108, BR109, BR110.5, BR110.6, BR111.2; NFR1.153, NFR1.154,
// NFR1.156, NFR2.151, NFR2.152, NFR2.155, NFR2.156, NFR6.151, NFR6.152, NFR6.154). Real files
// in temporary folders (links, loops, limits) and fs doubles (open counter, lying stat,
// throwing and slow fs).
import { mkdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  FRONTMATTER_HEAD_BYTES,
  MAX_FILES_PER_PLUGIN_KIND,
  MAX_PLUGIN_CANDIDATES,
  MAX_PLUGIN_MANIFEST_BYTES,
  MAX_PLUGINS_PER_FOLDER,
  readSources,
} from '../../../src/server/record-reader/index.ts';
import {
  detach,
  folderIssueOf,
  frontmatterValue,
  MAX_SHARED_TEXT_LENGTH,
  MAX_SHARED_TEXTS,
  parseManifest,
  shared,
  stripControl,
} from '../../../src/server/record-reader/plugins.ts';
import {
  countingFs,
  lyingStatFs,
  manifestJson,
  overlayMd,
  pluginSource,
  readFolder,
  readOne,
  removeDir,
  slowFs,
  stageMd,
  tempDir,
  throwingReaddirFs,
  writeFiles,
  writePlugin,
} from '../fixtures/plugins.ts';

let tmp: string;
let root: string;
beforeEach(() => {
  tmp = tempDir();
  root = join(tmp, 'plugins');
  mkdirSync(root);
});
afterEach(() => removeDir(tmp));

const reasons = (r: { issues: readonly { filePath: string; reason: string }[] }) =>
  r.issues.map((i) => [i.filePath, i.reason]);

describe('plugin folder scan (BR108)', () => {
  it('reads first-level folders with a manifest in name order; dot folders, dist and files are skipped', async () => {
    writePlugin(root, 'review-kit', { version: '0.3.1' });
    writePlugin(root, 'prd-doc', { name: 'prd-doc', version: '0.2.0' });
    writePlugin(root, 'Zeta', { name: 'zeta' });
    writePlugin(root, '.hidden', { name: 'hidden' });
    writePlugin(root, 'dist', { name: 'built' });
    writeFiles(root, { 'notes.md': '# not a plugin', 'empty-folder/readme.md': 'x' });
    writePlugin(join(root, 'review-kit'), 'nested', { name: 'nested' });
    const result = await readFolder(root);
    // Code unit order: capital Z before lower case.
    expect(result.folder.plugins.map((p) => p.folderName)).toEqual([
      'Zeta',
      'prd-doc',
      'review-kit',
    ]);
    expect(result.folder).toMatchObject({
      sourceId: 'plugin-0123456789ab',
      label: 'plugins',
      sample: false,
      status: 'ok',
      issues: [],
    });
    expect(result.issues).toEqual([]);
  });

  it('keeps the manifest name when it differs from the folder name (AC4.2.3) and only schema fields', async () => {
    writePlugin(root, 'folder-a', {
      name: 'prd-doc',
      version: '0.2.0',
      stages: {},
      extra: { license: 'MIT', repository: 'https://github.com/demo-plugins/prd-doc', icon: 'x' },
    });
    const [plugin] = (await readFolder(root)).folder.plugins;
    expect(plugin).toEqual({
      pluginDir: 'folder-a',
      folderName: 'folder-a',
      name: 'prd-doc',
      version: '0.2.0',
      description: 'Demo plugin prd-doc',
      authorName: 'Demo Author',
      dependencies: ['core'],
      contributionKeys: ['stages'],
      addedStages: [],
      overlayTargets: [],
    });
    expect(Object.keys(plugin!)).not.toContain('license');
  });

  it('follows a link that stays inside the root once and skips a link to the root itself', async () => {
    writePlugin(root, 'prd-doc');
    symlinkSync(join(root, 'prd-doc'), join(root, 'prd-doc-link'));
    symlinkSync(root, join(root, 'self'));
    const result = await readFolder(root);
    expect(result.folder.plugins.map((p) => p.folderName)).toEqual(['prd-doc']);
    expect(result.issues).toEqual([]);
  });

  it('skips a child link leading outside the root with one unsafe-path issue (AC4.1.2)', async () => {
    const outside = join(tmp, 'outside');
    writePlugin(outside, 'evil', { name: 'evil' });
    symlinkSync(join(outside, 'evil'), join(root, 'evil'));
    writePlugin(root, 'good');
    const result = await readFolder(root);
    expect(result.folder.plugins.map((p) => p.name)).toEqual(['good']);
    expect(reasons(result)).toEqual([['evil', 'unsafe-path']]);
    expect(result.folder.issues).toEqual([{ file: 'evil', reason: 'symlink-outside-root' }]);
  });

  it('survives a link loop and a broken link without an issue', async () => {
    symlinkSync(join(root, 'loop-b'), join(root, 'loop-a'));
    symlinkSync(join(root, 'loop-a'), join(root, 'loop-b'));
    symlinkSync(join(root, 'gone'), join(root, 'dangling'));
    writePlugin(root, 'good');
    const result = await readFolder(root);
    expect(result.folder.plugins.map((p) => p.name)).toEqual(['good']);
    expect(result.issues).toEqual([]);
  });

  it('drops the stages of a stages folder linked outside the root and keeps the plugin', async () => {
    writePlugin(root, 'prd-doc', { stages: {} });
    const outside = join(tmp, 'outside-stages');
    writeFiles(outside, { 'operation/secret.md': stageMd('secret') });
    symlinkSync(outside, join(root, 'prd-doc', 'stages'));
    const result = await readFolder(root);
    expect(result.folder.plugins[0]?.addedStages).toEqual([]);
    expect(reasons(result)).toEqual([['prd-doc/stages', 'unsafe-path']]);
    expect(result.folder.issues).toEqual([
      { file: 'prd-doc/stages', reason: 'symlink-outside-root' },
    ]);
  });

  it('never opens a plugin.json that is a folder (one unreadable-file issue)', async () => {
    mkdirSync(join(root, 'odd', '.aidlc-plugin', 'plugin.json'), { recursive: true });
    writePlugin(root, 'good');
    const fs = countingFs();
    const result = await readFolder(root, { fsFor: () => fs });
    expect(result.folder.plugins.map((p) => p.name)).toEqual(['good']);
    expect(reasons(result)).toEqual([['odd/.aidlc-plugin/plugin.json', 'unreadable-file']]);
    expect(fs.opens.some((p) => p.includes('odd'))).toBe(false);
  });
});

describe('limits (NFR2.152, NFR1.156)', () => {
  it('reads a manifest of exactly 64 KB and refuses one byte more as too-large', async () => {
    const sized = (name: string, bytes: number): string => {
      const base = manifestJson(name, '1.0.0', {}, { description: '' });
      return base.replace('"description":""', `"description":"${'d'.repeat(bytes - base.length)}"`);
    };
    writePlugin(root, 'at-limit', { manifest: sized('at-limit', MAX_PLUGIN_MANIFEST_BYTES) });
    writePlugin(root, 'over-limit', {
      manifest: sized('over-limit', MAX_PLUGIN_MANIFEST_BYTES + 1),
    });
    const result = await readFolder(root);
    expect(result.folder.plugins.map((p) => p.name)).toEqual(['at-limit']);
    expect(reasons(result)).toEqual([['over-limit/.aidlc-plugin/plugin.json', 'too-large']]);
    expect(result.folder.issues[0]?.reason).toBe('manifest-too-large');
  });

  it('reads only the first 16 KB of a stage file: a long body is fine, an unclosed frontmatter is too-large', async () => {
    writePlugin(root, 'prd-doc', {
      stages: {
        'operation/long-body.md': stageMd('prd-doc-long', 'x'.repeat(FRONTMATTER_HEAD_BYTES * 3)),
        'operation/unclosed.md': `---\nslug: prd-doc-unclosed\n${'y: z\n'.repeat(FRONTMATTER_HEAD_BYTES / 4)}---\n`,
      },
    });
    const result = await readFolder(root);
    expect(result.folder.plugins[0]?.addedStages).toEqual([
      { slug: 'prd-doc-long', phase: 'operation' },
    ]);
    expect(reasons(result)).toEqual([['prd-doc/stages/operation/unclosed.md', 'too-large']]);
    expect(result.folder.issues[0]?.reason).toBe('contribution-invalid');
  });

  it('reads 200 manifests and stops at the 201st with one too-many-files issue on the root', async () => {
    for (let i = 0; i <= MAX_PLUGINS_PER_FOLDER; i += 1) {
      writePlugin(root, `p${String(i).padStart(3, '0')}`, { name: `p${i}` });
    }
    const result = await readFolder(root);
    expect(result.folder.plugins).toHaveLength(MAX_PLUGINS_PER_FOLDER);
    expect(result.folder.plugins.at(-1)?.folderName).toBe('p199');
    expect(reasons(result)).toEqual([['.', 'too-many-files']]);
    expect(result.folder.issues).toEqual([{ file: '.', reason: 'folder-unreadable' }]);
  });

  it('does not count folders without a manifest: 300 empty folders and 3 plugins give 3 plugins', async () => {
    for (let i = 0; i < 300; i += 1) mkdirSync(join(root, `a${String(i).padStart(3, '0')}`));
    for (const name of ['z1', 'z2', 'z3']) writePlugin(root, name);
    const result = await readFolder(root);
    expect(result.folder.plugins.map((p) => p.name)).toEqual(['z1', 'z2', 'z3']);
    expect(result.issues).toEqual([]);
  });

  it('looks at 1,000 candidates only; the 1,001st (by name) is not read', async () => {
    for (let i = 0; i < MAX_PLUGIN_CANDIDATES; i += 1)
      mkdirSync(join(root, `c${String(i).padStart(4, '0')}`));
    writePlugin(root, 'zz-last');
    writePlugin(root, 'c0000-first');
    const result = await readFolder(root);
    expect(result.folder.plugins.map((p) => p.name)).toEqual(['c0000-first']);
    expect(reasons(result)).toEqual([['.', 'too-many-files']]);
  });

  it('refuses a read longer than the limit even when stat says the file is small (NFR2.156)', async () => {
    writePlugin(root, 'grown');
    const fs = lyingStatFs('plugin.json', 100, MAX_PLUGIN_MANIFEST_BYTES + 1);
    // The double answers every read with limit + 1 bytes: the second check must refuse it.
    const result = await readFolder(root, { fsFor: () => fs });
    expect(result.folder.plugins).toEqual([]);
    expect(reasons(result)).toEqual([['grown/.aidlc-plugin/plugin.json', 'too-large']]);
  });

  it('reads 200 stage files of one plugin and adds one too-many-files issue for the rest', async () => {
    const stages: Record<string, string> = {};
    for (let i = 0; i <= MAX_FILES_PER_PLUGIN_KIND; i += 1) {
      stages[`operation/s${String(i).padStart(3, '0')}.md`] = stageMd(null);
    }
    writePlugin(root, 'big', { stages });
    const result = await readFolder(root);
    expect(result.folder.plugins[0]?.addedStages).toHaveLength(MAX_FILES_PER_PLUGIN_KIND);
    expect(result.folder.plugins[0]?.addedStages.at(-1)?.slug).toBe('s199');
    expect(reasons(result)).toEqual([['big/stages', 'too-many-files']]);
  });
});

describe('manifest and frontmatter (BR109)', () => {
  it('drops only the broken manifests, each with one issue and its contract reason (AC4.3.1)', async () => {
    writePlugin(root, 'bad-json', { manifest: '{ "name": "bad-json", ' });
    writePlugin(root, 'bad-shape', { manifest: '["not", "an", "object"]' });
    writePlugin(root, 'no-version', {
      manifest: JSON.stringify({ name: 'no-version', version: '' }),
    });
    writePlugin(root, 'good');
    const result = await readFolder(root);
    expect(result.folder.plugins.map((p) => p.name)).toEqual(['good']);
    expect(reasons(result)).toEqual([
      ['bad-json/.aidlc-plugin/plugin.json', 'invalid-json'],
      ['bad-shape/.aidlc-plugin/plugin.json', 'invalid-json'],
      ['no-version/.aidlc-plugin/plugin.json', 'unsupported-format'],
    ]);
    expect(result.folder.issues.map((i) => i.reason)).toEqual([
      'manifest-invalid-json',
      'manifest-invalid-json',
      'manifest-missing-field',
    ]);
  });

  it('copies only schema fields, strips control characters and is not polluted by __proto__', async () => {
    const raw =
      '{"name":"evil\\u0007name","version":"1.0.0\\u001b","__proto__":{"polluted":true},' +
      '"constructor":{"prototype":{"polluted":true}},"description":42,"author":"Demo",' +
      '"dependencies":{"core":"^1","__proto__":"x"},"aidlc":{"contributes":{"tools":"tools/","agents":"agents/","unknown":"x"}}}';
    const parsed = parseManifest(JSON.parse(raw));
    expect(parsed).toEqual({
      ok: true,
      core: {
        name: 'evilname',
        version: '1.0.0',
        description: null,
        authorName: null,
        dependencies: ['core', '__proto__'],
        contributionKeys: ['agents', 'tools'],
      },
    });
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
    expect(Object.getPrototypeOf(parsed.ok ? parsed.core : null)).toBe(Object.prototype);
    expect(parseManifest({ name: 'x', version: '1', dependencies: 'core' })).toMatchObject({
      core: { dependencies: [], contributionKeys: [] },
    });
    expect(parseManifest(null)).toEqual({ ok: false, reason: 'invalid-json' });
    expect(parseManifest({ name: '\u0001', version: '1' })).toEqual({
      ok: false,
      reason: 'unsupported-format',
    });
    expect(stripControl('a\u0000b\u001fc\u007fd<b>é')).toBe('abcd<b>é');
  });

  it('takes the stage slug from frontmatter, else the file name, in phase order (BR109.5)', async () => {
    writePlugin(root, 'prd-doc', {
      stages: {
        'operation/prd-doc-review.md': stageMd('"prd-doc-review"'),
        'operation/no-slug.md': stageMd(null),
        'inception/prd-doc-early.md': stageMd("'prd-doc-early'"),
        'custom/prd-doc-extra.md': stageMd('prd-doc-extra'),
        'operation/no-frontmatter.md': '# Just a body\n',
        'operation/block.md': '---\nslug: |\n  multi\n---\n',
        'operation/notes.txt': 'not markdown',
      },
    });
    const result = await readFolder(root);
    expect(result.folder.plugins[0]?.addedStages).toEqual([
      { slug: 'prd-doc-early', phase: 'inception' },
      { slug: 'no-frontmatter', phase: 'operation' },
      { slug: 'no-slug', phase: 'operation' },
      { slug: 'prd-doc-review', phase: 'operation' },
      { slug: 'prd-doc-extra', phase: 'custom' },
    ]);
    expect(reasons(result)).toEqual([['prd-doc/stages/operation/block.md', 'unreadable-file']]);
  });

  it('takes overlay targets from the target line only; one without a target is skipped (BR109.6)', async () => {
    writePlugin(root, 'design-handoff', {
      overlays: {
        'inception/refined-mockups.md': overlayMd('refined-mockups'),
        'inception/rough-mockups.md': overlayMd('rough-mockups'),
        'construction/code-generation.md': overlayMd('code-generation'),
        'construction/untargeted.md': overlayMd(null),
      },
      stages: {},
    });
    const [plugin] = (await readFolder(root)).folder.plugins;
    expect(plugin?.contributionKeys).toEqual(['stages', 'overlays']);
    expect(plugin?.overlayTargets).toEqual([
      { phase: 'inception', target: 'refined-mockups' },
      { phase: 'inception', target: 'rough-mockups' },
      { phase: 'construction', target: 'code-generation' },
    ]);
    const result = await readFolder(root);
    expect(result.folder.issues).toEqual([
      {
        file: 'design-handoff/contributions/construction/untargeted.md',
        reason: 'contribution-invalid',
      },
    ]);
    expect(frontmatterValue(['target: '], 'target')).toBe('invalid');
    expect(frontmatterValue(['other: x'], 'target')).toBeNull();
    expect(
      folderIssueOf({
        sourceId: 's',
        filePath: 'p/.aidlc-plugin/plugin.json',
        line: null,
        reason: 'unreadable-file',
      }),
    ).toEqual({ file: 'p/.aidlc-plugin/plugin.json', reason: 'manifest-invalid-json' });
  });
});

describe('edge errors (NFR2.151, NFR2.155, NFR6.151, NFR1.155)', () => {
  it('reads bytes that are not UTF-8 as invalid-json and a manifest linked outside as unsafe-path', async () => {
    writeFiles(root, { 'latin/.aidlc-plugin/.keep': '' });
    writeFileSync(
      join(root, 'latin', '.aidlc-plugin', 'plugin.json'),
      Buffer.from([0x7b, 0xff, 0xfe, 0x7d]),
    );
    writeFiles(tmp, { 'elsewhere/.aidlc-plugin/plugin.json': manifestJson('elsewhere', '1.0.0') });
    mkdirSync(join(root, 'linked'));
    symlinkSync(join(tmp, 'elsewhere', '.aidlc-plugin'), join(root, 'linked', '.aidlc-plugin'));
    writePlugin(root, 'prd-doc', { stages: {} });
    mkdirSync(join(root, 'prd-doc', 'stages'));
    symlinkSync(join(tmp, 'elsewhere'), join(root, 'prd-doc', 'stages', 'operation'));
    const result = await readFolder(root);
    expect(result.folder.plugins.map((p) => p.name)).toEqual(['prd-doc']);
    expect(reasons(result)).toEqual([
      ['latin/.aidlc-plugin/plugin.json', 'invalid-json'],
      ['linked/.aidlc-plugin/plugin.json', 'unsafe-path'],
      ['prd-doc/stages/operation', 'unsafe-path'],
    ]);
  });

  it('turns other fs errors of one entry or file into one unreadable-file issue and keeps the rest', async () => {
    writePlugin(root, 'denied-child');
    writePlugin(root, 'denied-manifest');
    writePlugin(root, 'good', { stages: { 'operation/x.md': stageMd('good-x') } });
    symlinkSync(join(root, 'good'), join(root, 'link-to-good'));
    const eacces = (p: string) => Object.assign(new Error(`EACCES: '${p}'`), { code: 'EACCES' });
    const base = countingFs();
    const fs = {
      ...base,
      lstat: async (p: string) => {
        if (p.endsWith('link-to-good')) throw eacces(p);
        return base.lstat(p);
      },
      realpath: async (p: string) => {
        if (p.endsWith('denied-child')) throw eacces(p);
        return base.realpath(p);
      },
      stat: async (p: string) => {
        if (p.includes('denied-manifest')) throw eacces(p);
        return base.stat(p);
      },
    };
    const result = await readFolder(root, { fsFor: () => fs });
    expect(result.folder.plugins.map((p) => p.name)).toEqual(['good']);
    expect(reasons(result)).toEqual([
      ['denied-child', 'unreadable-file'],
      ['denied-manifest/.aidlc-plugin/plugin.json', 'unreadable-file'],
      ['link-to-good', 'unreadable-file'],
    ]);
    expect(result.folder.issues.map((i) => i.reason)).toEqual([
      'folder-unreadable',
      'manifest-invalid-json',
      'folder-unreadable',
    ]);
    expect(JSON.stringify(result)).not.toContain('EACCES');
  });

  it('shares repeated short values and copies frontmatter values out of the file text', () => {
    const a = shared(['aidlc', 'product', 'agent'].join('-'));
    const b = shared(['aidlc', 'product', 'agent'].join('-'));
    expect(a).toBe('aidlc-product-agent');
    expect(b).toBe(a);
    const long = 'x'.repeat(MAX_SHARED_TEXT_LENGTH + 1);
    expect(shared(long)).toBe(long);
    expect(detach('prd-doc-generate-long-slug')).toBe('prd-doc-generate-long-slug');
    expect(MAX_SHARED_TEXTS).toBe(10_000);
  });
});

describe('cache and recovery (BR110.5, NFR1.153, NFR6.152, NFR6.154)', () => {
  it('parses nothing on the second read of unchanged files and re-adds each issue once', async () => {
    writePlugin(root, 'prd-doc', { stages: { 'operation/a.md': stageMd('prd-doc-a') } });
    writePlugin(root, 'broken', { manifest: '{' });
    const fs = countingFs();
    const source = pluginSource(root);
    const first = await readSources([source], { fsFor: () => fs });
    const opened = fs.opens.length;
    expect(opened).toBe(3);
    const second = await readSources([source], { fsFor: () => fs, state: first.state! });
    expect(fs.opens.length).toBe(opened);
    expect(second.results[0]).toEqual({
      ...first.results[0],
      durationMs: second.results[0]!.durationMs,
    });
    expect(second.fileStats?.reused).toBe(3);
    // A changed file is parsed again.
    writeFileSync(
      join(root, 'prd-doc', 'stages', 'operation', 'a.md'),
      stageMd('prd-doc-changed-a'),
    );
    const third = await readSources([source], { fsFor: () => fs, state: second.state! });
    expect(fs.opens.length).toBe(opened + 1);
    const folder =
      third.results[0]?.status === 'ok' && third.results[0].resultKind === 'plugin-folder'
        ? third.results[0].folder
        : null;
    expect(folder?.plugins[0]?.addedStages).toEqual([
      { slug: 'prd-doc-changed-a', phase: 'operation' },
    ]);
  });

  it('fails only its own source when the folder disappears, and is ok again when it comes back', async () => {
    writePlugin(root, 'prd-doc');
    const other = join(tmp, 'other');
    writePlugin(other, 'review-kit');
    const sources = [
      pluginSource(root),
      pluginSource(other, 'plugin-folder', 'plugin-bbbbbbbbbbbb'),
    ];
    renameSync(root, `${root}.moved`);
    const missing = await readSources(sources);
    expect(missing.results.map((r) => r.status)).toEqual(['failed', 'ok']);
    expect(missing.results[0]).toMatchObject({ failureReason: 'folder-missing' });
    renameSync(`${root}.moved`, root);
    const back = await readSources(sources);
    expect(back.results.map((r) => r.status)).toEqual(['ok', 'ok']);
    // A root that is a file is a missing folder too.
    rmSync(root, { recursive: true });
    writeFileSync(root, 'a file');
    expect(await readOne(pluginSource(root))).toMatchObject({
      status: 'failed',
      failureReason: 'folder-missing',
    });
  });

  it('turns a root that cannot be listed into read-error and a stalled fs into timeout, without logging paths', async () => {
    writePlugin(root, 'prd-doc');
    const logged: object[] = [];
    const logger = { error: (obj: object) => logged.push(obj) };
    const failed = await readOne(pluginSource(root), {
      fsFor: () => throwingReaddirFs(root),
      logger,
    });
    expect(failed).toMatchObject({ status: 'failed', failureReason: 'read-error', issues: [] });
    expect(JSON.stringify(logged)).not.toContain(tmp);
    const slow = await readOne(pluginSource(root), { fsFor: () => slowFs(200), timeoutMs: 100 });
    expect(slow).toMatchObject({ status: 'failed', failureReason: 'timeout' });
  });
});
