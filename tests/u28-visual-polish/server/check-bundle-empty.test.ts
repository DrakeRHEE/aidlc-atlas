// U28 empty-states chunk check (NFR10.281, NFR11.281, performance-design.md section 2):
// CHART_CHUNKS carries the empty-states entry with its 4 KB starting limit; a build whose chunk
// loads only through import() passes, a missing chunk, a statically reached chunk and an
// over-limit path each fail (the same pure checkChartChunks the verify step runs). The build
// configuration puts EmptyStates, the place table, the wordings and EmptyStateKit in that group,
// the visual-kit index re-exports no EmptyStateKit value (which would pin it to the entry), and
// the entry side reaches the chunk only through LazyEmptyState's import().
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CHART_CHUNKS,
  checkChartChunks,
  EMPTY_STATES_CHUNK,
  EMPTY_STATES_LIMIT_BYTES,
} from '../../../scripts/check-bundle.mjs';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';

const EMPTY = 'app-shell/empty-states/EmptyStates.tsx';
const read = (path: string): string =>
  readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');

/** Random-looking printable text (barely compresses), seeded. */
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
        dynamicImports: [EMPTY],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [EMPTY]: {
        file: 'assets/EmptyStates.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_empty-states.js', 'index.html'],
      },
      '_empty-states.js': {
        file: 'assets/empty-states.js',
        name: 'empty-states',
        imports: ['_runtime.js', 'index.html', EMPTY],
      },
    } as Record<string, Record<string, unknown>>,
    files: {
      'assets/index.js': 'app',
      'assets/runtime.js': 'runtime',
      'assets/EmptyStates.js': 'empty states',
      'assets/empty-states.js': 'empty-state kit',
    } as Record<string, string>,
  };
}

const run = (w: ReturnType<typeof world>) =>
  checkChartChunks(w.manifest as never, (file: string) => {
    const text = w.files[file];
    if (text === undefined) throw new Error(`no file ${file}`);
    return text;
  });
const emptyErrors = (w: ReturnType<typeof world>) =>
  run(w).errors.filter((e: string) => e.includes(EMPTY_STATES_CHUNK));

describe('U28 check:bundle empty-states chunk (NFR10.281)', () => {
  it('registers the empty-states chunk with a 4 KB limit and passes an import()-only build', () => {
    expect(EMPTY_STATES_CHUNK).toBe('empty-states');
    expect(EMPTY_STATES_LIMIT_BYTES).toBe(4_096);
    expect(CHART_CHUNKS).toContainEqual({
      name: EMPTY_STATES_CHUNK,
      limit: EMPTY_STATES_LIMIT_BYTES,
    });
    expect(emptyErrors(world())).toEqual([]);
    expect(run(world()).lines.some((l: string) => l.startsWith('empty-states path:'))).toBe(true);
  });

  it('fails when the chunk is missing, reached statically or over its limit', () => {
    const missing = world();
    delete missing.manifest['_empty-states.js'];
    expect(emptyErrors(missing)).toEqual(['expected one chunk named "empty-states", found 0']);
    const statically = world();
    (statically.manifest['index.html']!.imports as string[]).push('_empty-states.js');
    expect(emptyErrors(statically)).toContain(
      'an entry imports the empty-states chunk statically; it must load only through import()',
    );
    const big = world();
    big.files['assets/empty-states.js'] = noise(EMPTY_STATES_LIMIT_BYTES * 1.5, 13);
    expect(emptyErrors(big)).toEqual([
      expect.stringMatching(/^the empty-states path is \d+ bytes gzipped, over the limit 4096$/),
    ]);
  });

  it('configures the group, keeps EmptyStateKit out of the index values and loads it lazily', () => {
    const vite = read('vite.config.ts');
    for (const file of [
      '/src/web/app-shell/empty-states/EmptyStates.tsx',
      '/src/web/app-shell/empty-states/empty-state-places.ts',
      '/src/web/app-shell/empty-states/empty-state-messages.ts',
      '/src/web/app-shell/visual/EmptyStateKit.tsx',
    ]) {
      expect(vite, file).toContain(`'${file}'`);
    }
    expect(vite).toContain("name: 'empty-states'");
    const index = read('src/web/app-shell/visual/index.ts');
    expect(index).not.toMatch(
      /export \{[^}]*\bEmptyStateKit\b[^}]*\} from '\.\/EmptyStateKit\.tsx'/,
    );
    expect(index).toMatch(
      /export type \{[^}]*EmptyStateKitProps[^}]*\} from '\.\/EmptyStateKit\.tsx'/,
    );
    const lazy = read('src/web/app-shell/empty-states/LazyEmptyState.tsx');
    expect(lazy).toContain("import('./EmptyStates.tsx')");
    expect(lazy).not.toMatch(
      /^import [^;]*from '\.\/(EmptyStates\.tsx|empty-state-messages\.ts)'/m,
    );
    expect(lazy).not.toMatch(/^import \{[^}]*\} from '\.\/empty-state-places\.ts'/m);
    expect(lazy).not.toContain('dangerouslySetInnerHTML');
  });
});
