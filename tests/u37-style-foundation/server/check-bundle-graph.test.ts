// U37 decision-graph chunk check (NFR8.372, performance-design.md section 1, security-design.md
// T3): CHART_CHUNKS carries the decision-graph entry with its 30 KB starting limit; a build whose
// chunk loads only through import() passes, while a missing chunk, a chunk the entry reaches
// statically, a chunk never loaded through import() and an over-limit path each fail (the same
// pure checkChartChunks the verify step runs). The build configuration puts the graph folder,
// except the lazy place, in that group; nothing outside the folder imports the graph statically.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CHART_CHUNKS,
  checkChartChunks,
  DECISION_GRAPH_CHUNK,
  DECISION_GRAPH_LIMIT_BYTES,
} from '../../../scripts/check-bundle.mjs';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';

const GRAPH = 'u4-decisions-time/graph/DecisionGraph.tsx';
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
        dynamicImports: [GRAPH],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [GRAPH]: {
        file: 'assets/DecisionGraph.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_decision-graph.js', 'index.html'],
      },
      '_decision-graph.js': {
        file: 'assets/decision-graph.js',
        name: 'decision-graph',
        imports: ['_runtime.js', 'index.html', GRAPH],
        css: ['assets/decision-graph.css'],
      },
    } as Record<string, Record<string, unknown>>,
    files: {
      'assets/index.js': 'app',
      'assets/runtime.js': 'runtime',
      'assets/DecisionGraph.js': 'decision graph',
      'assets/decision-graph.js': 'graph parts',
      'assets/decision-graph.css': 'graph css',
    } as Record<string, string>,
  };
}

const run = (w: ReturnType<typeof world>) =>
  checkChartChunks(w.manifest as never, (file: string) => {
    const text = w.files[file];
    if (text === undefined) throw new Error(`no file ${file}`);
    return text;
  });
const graphErrors = (w: ReturnType<typeof world>) =>
  run(w).errors.filter((e: string) => e.includes(DECISION_GRAPH_CHUNK));

describe('U37 check:bundle decision-graph chunk (NFR8.372)', () => {
  it('registers the decision-graph chunk with a 30 KB limit and passes an import()-only build', () => {
    expect(DECISION_GRAPH_CHUNK).toBe('decision-graph');
    expect(DECISION_GRAPH_LIMIT_BYTES).toBe(30_720);
    expect(CHART_CHUNKS).toContainEqual({
      name: DECISION_GRAPH_CHUNK,
      limit: DECISION_GRAPH_LIMIT_BYTES,
    });
    expect(graphErrors(world())).toEqual([]);
    const line = run(world()).lines.find((l: string) => l.startsWith('decision-graph path:'));
    // The path carries the chunk's CSS (graph.css) with its JS.
    expect(line).toMatch(/over 3 files .*assets\/decision-graph\.css/);
  });

  it('fails when the chunk is missing, reached statically, not loaded by import() or too big', () => {
    const missing = world();
    delete missing.manifest['_decision-graph.js'];
    expect(graphErrors(missing)).toEqual(['expected one chunk named "decision-graph", found 0']);
    const statically = world();
    (statically.manifest['index.html']!.imports as string[]).push('_decision-graph.js');
    expect(graphErrors(statically)).toContain(
      'an entry imports the decision-graph chunk statically; it must load only through import()',
    );
    const unreached = world();
    unreached.manifest['index.html']!.dynamicImports = [];
    expect(graphErrors(unreached)).toEqual([
      "the decision-graph chunk is not loaded through an entry's import()",
    ]);
    const big = world();
    big.files['assets/decision-graph.js'] = noise(DECISION_GRAPH_LIMIT_BYTES * 1.5, 37);
    expect(graphErrors(big)).toEqual([
      expect.stringMatching(/^the decision-graph path is \d+ bytes gzipped, over the limit 30720$/),
    ]);
  });

  it('configures the group without the lazy place and loads the graph only through import()', () => {
    const vite = read('vite.config.ts');
    expect(vite).toContain("name: 'decision-graph'");
    expect(vite).toContain("'/src/web/u4-decisions-time/graph/'");
    expect(vite).toContain("'/src/web/u4-decisions-time/graph/LazyDecisionGraph.tsx'");
    const place = read('src/web/u4-decisions-time/graph/LazyDecisionGraph.tsx');
    expect(place).toContain("import('./DecisionGraph.tsx')");
    expect(place).not.toMatch(/^import [^;]*from '\.\/(?!\.)[^']*'/m);
    // No module outside the graph folder imports a graph module statically (register.ts uses
    // the lazy place only).
    const outside: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(new URL(`../../../${dir}`, import.meta.url), {
        withFileTypes: true,
      })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !path.includes('/u4-decisions-time/graph/')) {
          const hits = read(path).match(
            /^import [^;]*from '[^']*\/graph\/(?!LazyDecisionGraph)[^']*'/gm,
          );
          if (hits) outside.push(`${path}: ${hits.join(' | ')}`);
        }
      }
    };
    walk('src/web');
    expect(outside).toEqual([]);
  });
});
