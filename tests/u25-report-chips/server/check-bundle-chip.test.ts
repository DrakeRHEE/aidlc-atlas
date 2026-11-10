// U25 delta-chip chunk check (NFR10.251, performance-design.md section 4): CHART_CHUNKS carries
// the delta-chip entry with its 4 KB starting limit; a build whose chunk loads only through
// import() passes, a missing chunk, a statically reached chunk and an over-limit path each fail
// (the same pure checkChartChunks the verify step runs). The build configuration puts DeltaChip,
// delta-format and HeroDeltaChip in that group and the two new report files in report-charts,
// and the visual-kit index re-exports no DeltaChip value (which would pin it to the entry).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CHART_CHUNKS,
  checkChartChunks,
  DELTA_CHIP_CHUNK,
  DELTA_CHIP_LIMIT_BYTES,
} from '../../../scripts/check-bundle.mjs';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';

const CHIP = 'u8-reports-analytics/HeroDeltaChip.tsx';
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
        dynamicImports: [CHIP],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [CHIP]: {
        file: 'assets/HeroDeltaChip.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_delta-chip.js', 'index.html'],
      },
      '_delta-chip.js': {
        file: 'assets/delta-chip.js',
        name: 'delta-chip',
        imports: ['_runtime.js', 'index.html', CHIP],
      },
    } as Record<string, Record<string, unknown>>,
    files: {
      'assets/index.js': 'app',
      'assets/runtime.js': 'runtime',
      'assets/HeroDeltaChip.js': 'hero chip',
      'assets/delta-chip.js': 'delta chip',
    } as Record<string, string>,
  };
}

const run = (w: ReturnType<typeof world>) =>
  checkChartChunks(w.manifest as never, (file: string) => {
    const text = w.files[file];
    if (text === undefined) throw new Error(`no file ${file}`);
    return text;
  });
const chipErrors = (w: ReturnType<typeof world>) =>
  run(w).errors.filter((e: string) => e.includes(DELTA_CHIP_CHUNK));

describe('U25 check:bundle delta-chip chunk (NFR10.251)', () => {
  it('registers the delta-chip chunk with a 4 KB limit in CHART_CHUNKS', () => {
    expect(DELTA_CHIP_CHUNK).toBe('delta-chip');
    expect(DELTA_CHIP_LIMIT_BYTES).toBe(4_096);
    expect(CHART_CHUNKS).toContainEqual({ name: DELTA_CHIP_CHUNK, limit: DELTA_CHIP_LIMIT_BYTES });
  });

  it('passes a build whose chunk loads only through import()', () => {
    expect(chipErrors(world())).toEqual([]);
    expect(run(world()).lines.some((l: string) => l.startsWith('delta-chip path:'))).toBe(true);
  });

  it('fails when the chunk is missing, reached statically or over its limit', () => {
    const missing = world();
    delete missing.manifest['_delta-chip.js'];
    expect(chipErrors(missing)).toEqual(['expected one chunk named "delta-chip", found 0']);
    const statically = world();
    (statically.manifest['index.html']!.imports as string[]).push('_delta-chip.js');
    expect(chipErrors(statically)).toContain(
      'an entry imports the delta-chip chunk statically; it must load only through import()',
    );
    const big = world();
    big.files['assets/delta-chip.js'] = noise(DELTA_CHIP_LIMIT_BYTES * 1.5, 11);
    expect(chipErrors(big)).toEqual([
      expect.stringMatching(/^the delta-chip path is \d+ bytes gzipped, over the limit 4096$/),
    ]);
  });

  it('configures the groups and keeps DeltaChip out of the visual-kit index values', () => {
    const vite = read('vite.config.ts');
    for (const file of [
      '/src/web/app-shell/visual/DeltaChip.tsx',
      '/src/web/app-shell/visual/delta-format.ts',
      '/src/web/u8-reports-analytics/HeroDeltaChip.tsx',
      '/src/web/u8-reports-analytics/trend-view.ts',
      '/src/web/u8-reports-analytics/ChangeWords.tsx',
    ]) {
      expect(vite, file).toContain(`'${file}'`);
    }
    expect(vite).toContain("name: 'delta-chip'");
    const index = read('src/web/app-shell/visual/index.ts');
    expect(index).not.toMatch(/export \{[^}]*\bDeltaChip\b[^}]*\} from '\.\/DeltaChip\.tsx'/);
    expect(index).not.toMatch(/export \{[^}]*\bdeltaDisplay\b/);
    // The hero side loads the chip only through import() (no static import in HeroSlot).
    const slot = read('src/web/u8-reports-analytics/HeroSlot.tsx');
    expect(slot).toContain("import('./HeroDeltaChip.tsx')");
    expect(slot).not.toMatch(/^import [^;]*from '\.\/HeroDeltaChip\.tsx'/m);
  });
});
