// CI fix after U28 (NFR10.1, ENTRY_GZIP_LIMIT): the colour token table stays out of what
// index.html loads first. The pure checkEntryTexts the verify step runs fails a build whose entry
// load holds a Cloudscape token name and passes one where only a lazy chunk does; the sources
// keep the table in theme-values.ts, which no file under src/ imports and the visual-kit index
// does not re-export as a value (the C43 import-path rule); and, when a build exists, its real
// entry chunk holds no token name.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkEntryTexts,
  ENTRY_FORBIDDEN_TEXTS,
  staticReach,
} from '../../../scripts/check-bundle.mjs';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const MARKER = 'colorChartsPaletteCategorical';
const read = (path: string): string => readFileSync(join(APP_ROOT, path), 'utf8');

function world() {
  return {
    manifest: {
      'index.html': {
        file: 'assets/index.js',
        isEntry: true,
        imports: ['_runtime.js'],
        css: ['assets/index.css'],
        dynamicImports: ['theme-lazy.ts'],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      'theme-lazy.ts': { file: 'assets/lazy.js', isDynamicEntry: true, imports: ['_runtime.js'] },
    } as Record<string, Record<string, unknown>>,
    files: {
      'assets/index.js': 'const c = "var(--atlas-g-phase-ideation)";',
      'assets/runtime.js': 'runtime',
      'assets/index.css': ':root{--atlas-g-phase-ideation:#688ae8}',
      // A lazy chunk may hold the table: only the entry load is checked.
      'assets/lazy.js': `const t = { ${MARKER}1: ['#688ae8', '#486de8'] };`,
    } as Record<string, string>,
  };
}

const run = (w: ReturnType<typeof world>) =>
  checkEntryTexts(w.manifest as never, (file: string) => {
    const text = w.files[file];
    if (text === undefined) throw new Error(`no file ${file}`);
    return text;
  });

describe('check:bundle entry texts - colour token table out of the entry (NFR10.1)', () => {
  // U37 (NFR8.373): the list gained the spacing and type token table marker, so it holds two.
  // U33 (BR337.3, SC-8): and the two Bedrock client package names, so it holds four.
  it('registers the token-name marker and passes a build where only a lazy chunk holds it', () => {
    expect(ENTRY_FORBIDDEN_TEXTS.map((t) => t.text)).toEqual([
      MARKER,
      'atlas-token-table-v1',
      '@aws-sdk/client-bedrock-runtime',
      '@anthropic-ai/bedrock-sdk',
      // U43 (BR436.3): the glossary table marker joined the list (expected value only).
      'atlas-glossary-v1',
    ]);
    const result = run(world());
    expect(result.errors).toEqual([]);
    expect(result.lines).toEqual([
      'entry texts index.html: 3 files checked for 5 forbidden texts, 0 found',
    ]);
  });

  it('fails when the entry chunk, a static import or the entry CSS holds a token name', () => {
    const inEntry = world();
    inEntry.files['assets/index.js'] += `const t = { ${MARKER}5: ['#e07941', '#c55305'] };`;
    expect(run(inEntry).errors).toEqual([
      `index.html loads assets/index.js, which holds the colour token table (theme-values.ts) ("${MARKER}")`,
    ]);
    const statically = world();
    (statically.manifest['index.html']!.imports as string[]).push('theme-lazy.ts');
    expect(run(statically).errors).toEqual([
      `index.html loads assets/lazy.js, which holds the colour token table (theme-values.ts) ("${MARKER}")`,
    ]);
    const css = world();
    css.files['assets/index.css'] = `/* ${MARKER}1 */`;
    expect(run(css).errors).toHaveLength(1);
    expect(run(css).lines[0]).toMatch(/, 1 found$/);
  });

  it('fails a manifest without an entry chunk', () => {
    const none = world();
    delete none.manifest['index.html']!.isEntry;
    expect(run(none)).toEqual({ lines: [], errors: ['no entry chunk in the manifest'] });
  });

  it('keeps the table in theme-values.ts, imported only by the lazy export renderer, not re-exported', () => {
    const colors = read('src/web/app-shell/visual/colors.ts');
    expect(colors).not.toContain(MARKER);
    expect(colors).not.toMatch(/#[0-9a-f]{6}(?![0-9a-f])/i);
    expect(read('src/web/app-shell/visual/theme-values.ts')).toContain(`${MARKER}1:`);
    const index = read('src/web/app-shell/visual/index.ts');
    expect(index).not.toContain("from './theme-values.ts'");
    const exported = index.match(/export \{([^}]*)\} from '\.\/colors\.ts'/)?.[1] ?? '';
    for (const table of [
      'SEMANTIC_COLORS',
      'MODEL_AGENT_COLORS',
      'AGENT_COLORS',
      'ALL_THEME_VALUES',
    ]) {
      expect(exported, table).not.toMatch(new RegExp(`(^|[\\s,])${table}\\b`));
    }
    const sources = readdirSync(join(APP_ROOT, 'src'), { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && /\.(tsx?|mts|mjs)$/.test(e.name))
      .map((e) => relative(APP_ROOT, join(e.parentPath, e.name)).split('\\').join('/'));
    expect(sources.length).toBeGreaterThan(100);
    const importers = sources.filter((path) => /theme-values(\.ts)?['"]/.test(read(path)));
    // U37 (BR374.1, functional-spec.md section 4): the one importer is the picture export
    // renderer (its white page needs a real colour value); it is reached only through the
    // report screen's import() - the lazy export path, never the entry.
    expect(importers).toEqual(['src/web/u8-reports-analytics/export/render.ts']);
  });

  // The real build, when one exists (`npm run build`; CI's npm test runs before the build).
  const manifestPath = join(APP_ROOT, 'dist/web/.vite/manifest.json');
  it.skipIf(!existsSync(manifestPath))('finds no token name in the built entry load', () => {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const readBuilt = (file: string) => readFileSync(join(APP_ROOT, 'dist/web', file));
    expect(staticReach(manifest, 'index.html').size).toBeGreaterThan(0);
    const entryJs = readBuilt(manifest['index.html'].file).toString('utf8');
    // A build older than this fix fails here: rebuild with `npm run build`.
    expect(entryJs.includes(MARKER), `${MARKER} in the built entry chunk`).toBe(false);
    expect(checkEntryTexts(manifest, readBuilt).errors).toEqual([]);
  });
});
