// U24 value-insights chunk check (NFR10.241, nfr-design/security-design.md "묶음"): CHART_CHUNKS
// carries the value-insights entry with its 30 KB starting limit; a build whose chunk loads only
// through import() passes, a missing chunk, a statically reached chunk and an over-limit path
// each fail (the same pure checkChartChunks the verify step runs). The shared fixture of every
// chunk lives in tests/u13-cost-report-charts; this file checks the U24-specific entry.
import { describe, expect, it } from 'vitest';
import {
  CHART_CHUNKS,
  checkChartChunks,
  VALUE_INSIGHTS_CHUNK,
  VALUE_INSIGHTS_LIMIT_BYTES,
} from '../../../scripts/check-bundle.mjs';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';

const PART = 'u10-value-insights/SavingsCard.tsx';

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
        dynamicImports: [PART],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [PART]: {
        file: 'assets/SavingsCard.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_value-insights.js', 'index.html'],
      },
      '_value-insights.js': {
        file: 'assets/value-insights.js',
        name: 'value-insights',
        imports: ['_runtime.js', 'index.html', PART],
      },
    } as Record<string, Record<string, unknown>>,
    files: {
      'assets/index.js': 'app',
      'assets/runtime.js': 'runtime',
      'assets/SavingsCard.js': 'savings wrapper',
      'assets/value-insights.js': 'value cards',
    } as Record<string, string>,
  };
}

const run = (w: ReturnType<typeof world>) =>
  checkChartChunks(w.manifest as never, (file: string) => {
    const text = w.files[file];
    if (text === undefined) throw new Error(`no file ${file}`);
    return text;
  });
const valueErrors = (w: ReturnType<typeof world>) =>
  run(w).errors.filter((e: string) => e.includes(VALUE_INSIGHTS_CHUNK));

describe('U24 check:bundle value-insights chunk (NFR10.241)', () => {
  it('registers the value-insights chunk with a 30 KB limit in CHART_CHUNKS', () => {
    expect(VALUE_INSIGHTS_LIMIT_BYTES).toBe(30_720);
    expect(CHART_CHUNKS).toContainEqual({
      name: VALUE_INSIGHTS_CHUNK,
      limit: VALUE_INSIGHTS_LIMIT_BYTES,
    });
  });

  it('passes a build whose chunk loads only through import()', () => {
    // The other chunks are absent from this small world; only the value lines matter.
    expect(valueErrors(world())).toEqual([]);
    expect(run(world()).lines.some((l: string) => l.startsWith('value-insights path:'))).toBe(true);
  });

  it('fails when the chunk is missing, reached statically or over its limit', () => {
    const missing = world();
    delete missing.manifest['_value-insights.js'];
    expect(valueErrors(missing)).toEqual(['expected one chunk named "value-insights", found 0']);
    const statically = world();
    (statically.manifest['index.html']!.imports as string[]).push('_value-insights.js');
    expect(valueErrors(statically)).toContain(
      'an entry imports the value-insights chunk statically; it must load only through import()',
    );
    const big = world();
    big.files['assets/value-insights.js'] = noise(VALUE_INSIGHTS_LIMIT_BYTES * 1.5, 7);
    expect(valueErrors(big)).toEqual([
      expect.stringMatching(/^the value-insights path is \d+ bytes gzipped, over the limit 30720$/),
    ]);
  });
});
