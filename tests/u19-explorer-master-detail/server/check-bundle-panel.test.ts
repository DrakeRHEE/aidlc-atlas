// U19 explorer-panel chunk check (NFR10.191, infrastructure cicd m2): CHART_CHUNKS carries the
// explorer-panel entry with its limit; a good build passes, a missing chunk, a statically
// reached chunk and an over-limit path each fail (the same pure checkChartChunks the verify
// step runs). The shared fixture lives in tests/u13-cost-report-charts (owner of the earlier
// chunks); this file checks the U19-specific entry.
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  CHART_CHUNKS,
  checkChartChunks,
  EXPLORER_PANEL_CHUNK,
  EXPLORER_PANEL_LIMIT_BYTES,
} from '../../../scripts/check-bundle.mjs';

const PANEL = 'u1-walking-skeleton/ExplorerDetailPanel.tsx';

function world() {
  return {
    manifest: {
      'index.html': {
        file: 'assets/index.js',
        isEntry: true,
        imports: ['_runtime.js'],
        dynamicImports: [PANEL],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [PANEL]: {
        file: 'assets/ExplorerDetailPanel.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_explorer-panel.js', 'index.html'],
      },
      '_explorer-panel.js': {
        file: 'assets/explorer-panel.js',
        name: 'explorer-panel',
        imports: ['_runtime.js', 'index.html', PANEL],
      },
      '_cost-charts.js': { file: 'assets/cost-charts.js', name: 'cost-charts' },
      '_report-charts.js': { file: 'assets/report-charts.js', name: 'report-charts' },
    } as Record<string, Record<string, unknown>>,
    files: {
      'assets/index.js': 'app',
      'assets/runtime.js': 'runtime',
      'assets/ExplorerDetailPanel.js': 'panel wrapper',
      'assets/explorer-panel.js': 'panel cards',
      'assets/cost-charts.js': 'x',
      'assets/report-charts.js': 'x',
    } as Record<string, string>,
  };
}

const run = (w: ReturnType<typeof world>) =>
  checkChartChunks(w.manifest as never, (file: string) => {
    const text = w.files[file];
    if (text === undefined) throw new Error(`no file ${file}`);
    return text;
  });

describe('U19 check:bundle explorer-panel chunk', () => {
  it('registers the explorer-panel chunk with a 30 KB limit in CHART_CHUNKS', () => {
    expect(EXPLORER_PANEL_LIMIT_BYTES).toBe(30_720);
    expect(CHART_CHUNKS).toContainEqual({
      name: EXPLORER_PANEL_CHUNK,
      limit: EXPLORER_PANEL_LIMIT_BYTES,
    });
  });

  it('passes a build whose panel chunk loads only through import()', () => {
    const result = run(world());
    // The cost/report chunks here are unreached stubs; only the panel lines matter.
    const panelErrors = result.errors.filter((e: string) => e.includes('explorer-panel'));
    expect(panelErrors).toEqual([]);
    expect(result.lines.some((l: string) => l.startsWith('explorer-panel path:'))).toBe(true);
  });

  it('fails when the chunk is missing or reached statically from the entry', () => {
    const missing = world();
    delete missing.manifest['_explorer-panel.js'];
    expect(run(missing).errors).toContain('expected one chunk named "explorer-panel", found 0');
    const statically = world();
    (statically.manifest['index.html']!.imports as string[]).push('_explorer-panel.js');
    expect(run(statically).errors).toContain(
      'an entry imports the explorer-panel chunk statically; it must load only through import()',
    );
    const unreached = world();
    unreached.manifest['index.html']!.dynamicImports = [];
    expect(run(unreached).errors).toContain(
      "the explorer-panel chunk is not loaded through an entry's import()",
    );
  });

  it('fails when the panel path is over its limit', () => {
    const over = world();
    // Random-looking printable text (seeded LCG) that barely compresses.
    let seed = 42;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 2 ** 32;
      return seed / 2 ** 32;
    };
    over.files['assets/explorer-panel.js'] = Array.from(
      { length: EXPLORER_PANEL_LIMIT_BYTES * 2 },
      () => String.fromCharCode(33 + Math.floor(random() * 90)),
    ).join('');
    const gzipped = gzipSync(Buffer.from(over.files['assets/explorer-panel.js'])).length;
    expect(gzipped).toBeGreaterThan(EXPLORER_PANEL_LIMIT_BYTES);
    expect(
      run(over).errors.some((e: string) =>
        /^the explorer-panel path is \d+ bytes gzipped, over the limit 30720$/.test(e),
      ),
    ).toBe(true);
  });
});
