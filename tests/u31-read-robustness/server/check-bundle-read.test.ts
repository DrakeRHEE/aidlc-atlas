// U31 read-settings chunk check (NFR8.311, NFR8.313; performance-design.md section 4): CHART_CHUNKS
// carries the read-settings entry with its 4 KB limit; a build whose chunk loads only through
// import() passes, while a chunk the entry reaches statically or an over-limit path fails (the
// same pure checkChartChunks the verify step runs). The build configuration groups the folder
// without load.ts, and outside the folder only load.ts is imported.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CHART_CHUNKS,
  checkChartChunks,
  READ_SETTINGS_CHUNK,
  READ_SETTINGS_LIMIT_BYTES,
} from '../../../scripts/check-bundle.mjs';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';

const PART = 'u2-ingestion/read-settings/ReadSettings.tsx';
const read = (path: string): string =>
  readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');

function noise(length: number, seed: number): string {
  const random = makeRandom(seed);
  return Array.from({ length }, () => String.fromCharCode(33 + Math.floor(random() * 90))).join('');
}

function world() {
  return {
    manifest: {
      'index.html': {
        file: 'assets/index.js',
        isEntry: true,
        imports: ['_runtime.js'],
        dynamicImports: [PART],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [PART]: {
        file: 'assets/ReadSettings.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_read-settings.js', 'index.html'],
      },
      '_read-settings.js': {
        file: 'assets/read-settings.js',
        name: 'read-settings',
        imports: ['_runtime.js', 'index.html', PART],
      },
    } as Record<string, Record<string, unknown>>,
    files: {
      'assets/index.js': 'app',
      'assets/runtime.js': 'runtime',
      'assets/ReadSettings.js': 'read settings',
      'assets/read-settings.js': 'read settings parts',
    } as Record<string, string>,
  };
}

const own = (w: ReturnType<typeof world>) =>
  checkChartChunks(w.manifest as never, (file: string) => {
    const text = w.files[file];
    if (text === undefined) throw new Error(`no file ${file}`);
    return text;
  }).errors.filter((e: string) => e.includes(READ_SETTINGS_CHUNK));

describe('U31 check:bundle read-settings chunk (NFR8.311)', () => {
  it('registers the chunk with a 4 KB limit and passes an import()-only build', () => {
    expect(READ_SETTINGS_CHUNK).toBe('read-settings');
    expect(READ_SETTINGS_LIMIT_BYTES).toBe(4_096);
    expect(CHART_CHUNKS).toContainEqual({ name: 'read-settings', limit: 4_096 });
    expect(own(world())).toEqual([]);
  });

  it('fails when the entry reaches the chunk statically or its path is over the limit', () => {
    const statically = world();
    (statically.manifest['index.html']!.imports as string[]).push('_read-settings.js');
    expect(own(statically)).toContain(
      'an entry imports the read-settings chunk statically; it must load only through import()',
    );
    const big = world();
    big.files['assets/read-settings.js'] = noise(READ_SETTINGS_LIMIT_BYTES * 1.5, 31);
    expect(own(big)).toEqual([
      expect.stringMatching(/^the read-settings path is \d+ bytes gzipped, over the limit 4096$/),
    ]);
  });

  it('groups the folder without load.ts and loads the parts only through import()', () => {
    const vite = read('vite.config.ts');
    expect(vite).toContain("name: 'read-settings'");
    expect(vite).toContain("'/src/web/u2-ingestion/read-settings/'");
    const load = read('src/web/u2-ingestion/read-settings/load.ts');
    expect(load).toContain("import('./ReadSettings.tsx')");
    expect(load).toContain("import('./ReadingRows.tsx')");
    // Only type imports (erased in the build) name the parts statically.
    expect(load).not.toMatch(/^import (?!type )[^;]*from '\.\/Read[^']*'/m);
    const outside: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(new URL(`../../../${dir}`, import.meta.url), {
        withFileTypes: true,
      })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !path.includes('/read-settings/')) {
          for (const m of read(path).matchAll(/from '([^']*read-settings\/[^']*)'/g)) {
            if (!m[1]!.endsWith('/load.ts')) outside.push(`${path} -> ${m[1]}`);
          }
        }
      }
    };
    walk('src/web');
    expect(outside).toEqual([]);
  });
});
